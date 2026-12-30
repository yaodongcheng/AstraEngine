// CPU-only replay for the existing district. No worker, shop, stock, road,
// clock schedule or position is added by the test. Trigger only UI inputs.
const path=require('node:path'),assert=require('node:assert/strict'),os=require('node:os')
const args=process.argv.slice(2),has=k=>args.includes('--'+k)
const arg=(k,d)=>args.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d
const file=args.find(x=>!x.startsWith('--'))||path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/京之町.html')
if(has('gentle'))os.setPriority(0,os.constants.priority.PRIORITY_LOW)
const world={bedDepth:true,yoke:true,craftRows:!has('bare'),sliding:true,rites:true,showers:true,parasols:!has('no-parasols'),shift:!has('baseline')}
const W=require('./district-map.cjs')(file,has('embedded'),world),L=W.create()
const uid=arg('uid','R30000'),fps=+arg('hz',12),hour=+arg('hour',has('day')?6:10.9)
const seconds=+arg('seconds',has('day')?360:100),round=n=>Math.round(n*1000)/1000
const alert=arg('alert',''),when=arg('when','轮休'),reload=arg('reload','')
const roster=L.shifts||[],trace=[],steps=[],issues=[],events=[],previous=new Map(),reloaded=[],commits=[]
const isStage=(s,c)=>s===c.phase||s==='工位'&&c.worker.station||s==='轮休'&&c.owner.activity==='轮休'
const spot=(m,p)=>Math.hypot(m.x-p[0],m.y-p[1])
const stock=()=>L.shops.reduce((s,b)=>s+b.stock+b.reserve+b.sales,0)+L.actors.filter(a=>a.carry).length
const initial=stock(),today=new Set(),stats=new Map(),customers=[]
let t=0,started=null,fire=null,endAlert=0,decisions=0,lastTransition='',nearest=null
function worker(){return L.byId.get(uid)}
function check(ok,...details){if(!ok&&issues.length<25)issues.push([round(t),...details])}
function facing(a,b){
 const yaw=Math.atan2(b.y-a.y,b.x-a.x)
 return Math.abs(Math.atan2(Math.sin(a.angle-yaw),Math.cos(a.angle-yaw)))
}
function describe(c){
 const {owner:o,worker:w,b,phase}=c
 return {id:c.uid,shop:b.id,type:b.type,employee:w.name,role:w.role,host:o.name,at:c.at,
  meet:c.meet.map(round),seat:c.seat.map(round),bench:c.spot.map(round),arrival:round(spot(w,c.meet)),phase}
}
const layout=roster.map(describe)
function inspect(c){
 const {owner:o,worker:w,b,phase}=c,prev=previous.get(w.uid)
 const st=stats.get(w.uid)||{id:w.uid,starts:0,worked:0,seated:0,wait:0,why:{},returned:0,refused:[]}
 stats.set(w.uid,st)
 const changed=phase!==(prev?.phase||'')
 if(changed){
  if(phase==='赴班')st.starts++
  if(!phase&&c.reason)st.refused.push(c.reason)
  if(!phase&&prev?.phase==='交还'&&!c.reason)st.returned++
  if(w.uid===uid||has('all'))steps.push([round(t),w.uid,phase||c.reason||'完成',c.task,c.count])
 }
 if(phase==='候班'){
  st.wait++
  const guest=L.byId.get(b.queue[0])
  const reason=o.standingFor||o.exchange||o.service>L.clock?'serving':guest&&(guest.transaction||spot(guest,b.front)<3.1)?'queue':
   o.pendingCheck?'receipt':o.assignment?'work':o.path.length||o.speed>.045||spot(o,c.spot)>.1?'position':'ready'
  st.why[reason]=(st.why[reason]||0)+1
 }
 if(o.activity==='轮休')st.seated++
 if(w.station)st.worked++
 if(c.count>(prev?.count||0)){
  const k=w.uid+'-'+c.day
  check(!today.has(k),w.uid,'same day committed twice',c.day)
  today.add(k)
  commits.push([round(t),c.day,w.uid,c.task])
  check(o.workSeq===(prev?.seq||0)+1,w.uid,'shared job order did not advance',prev?.seq,o.workSeq)
  check(prev?.working||w.station,w.uid,'credit without a workstation')
  check(b.stock+b.reserve===prev?.stock&&b.sales===prev?.sales,w.uid,'inventory changed on worker completion')
  check(L.contacts(o).some(a=>a.uid===w.uid&&a.kind==='替班'),w.uid,'proprietor did not remember relief')
 }
 if(phase&&w.uid===uid){
  const d=Math.hypot(w.x-o.x,w.y-o.y)
  if(!nearest||d<nearest.d)nearest={t:round(t),d:round(d),phase}
 }
 if(w.station){
  check(phase==='替班'&&!o.station&&!o.assignment&&!w.exchange&&!o.exchange&&!w.inspection&&!w.carry,w.uid,'workstation claimed twice')
  check(spot(w,c.spot)<.09&&spot(o,c.seat)<.14&&w.inside===b&&w.speed<.05&&w.station.kind===b.worksite.kind,w.uid,'false attendance')
  const yaw=b.worksite.yaw-w.angle
  check(Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))<.065,w.uid,'wrong direction at workbench')
 }
 if(o.activity==='轮休')check(!o.sleep&&o.restPhase===1&&spot(o,c.seat)<.14&&phase==='替班',w.uid,'invalid rest')
 if(phase==='交班'||phase==='交还'){
  check(spot(w,c.meet)<.15&&spot(o,c.spot)<.15&&w.partner===o.uid&&o.partner===w.uid,w.uid,'missed meeting')
  const q=L.social(o)
  check(q?.peer===w&&q?.dialogue?.length===2,w.uid,'no dialogue')
  if(c.until-L.clock<1.8)check(facing(o,w)<.1&&facing(w,o)<.1,w.uid,'not facing each other')
 }
 if(phase){
  check(W.free(w.x,w.y)&&W.free(o.x,o.y),w.uid,'occupied floor')
  check(!w.bond&&!w.journey&&!w.roadBook&&!w.watchDuty&&!w.exchange&&!w.destination&&!w.carry,w.uid,'conflicting assignment')
 }
 previous.set(w.uid,{phase,count:c.count,seq:o.workSeq,working:!!w.station,stock:b.stock+b.reserve,sales:b.sales})
 if(w.uid!==uid)return
 const label=[phase,o.activity,w.activity,w.station?.kind||'',c.reason].join('/')
 if(label!==lastTransition){
  lastTransition=label
  trace.push([round(t),phase,c.reason,o.activity,w.activity,round(o.x),round(o.y),round(w.x),round(w.y),
   w.station?.kind||null,round(o.restWeight),b.queue.length,w.inside?.id||null])
 }
}
function restore(c,label){
 const before=[c.phase,c.worker.x,c.worker.y,c.owner.workSeq??0,c.count,c.worker.station?.elapsed,c.owner.restPhase]
 const snapshot=JSON.parse(JSON.stringify(L.snapshot()))
 const row=snapshot.rotation.rows.find(s=>s.uid===uid),shop=row.shop
 row.shop='absent'
 assert.throws(()=>L.restore(snapshot),/替班/)
 assert.equal(worker(),c.worker)
 row.shop=shop
 L.restore(snapshot)
 const next=worker().shift
 assert.deepEqual([next.phase,next.worker.x,next.worker.y,next.owner.workSeq??0,next.count,next.worker.station?.elapsed,next.owner.restPhase],before)
 reloaded.push(label)
}
async function replay(){
 check(L.actors.length===1705,'population',L.actors.length)
 check(roster.length===(world.shift?(world.craftRows?14:1):0),'unexpected crew count',roster.length)
 if(has('layout')){console.log(JSON.stringify({...W.info,layout,issues}));return}
 if(has('matrix')){
  const target=L.snapshot()
  const baseline=require('./district-map.cjs')(file,has('embedded'),{...world,shift:false}).create()
  assert.throws(()=>baseline.restore(target),/替班/)
  const all=baseline.snapshot()
  L.restore(all)
  check(L.shifts.length===layout.length,'old records did not add roster')
  for(const n of [0,8,20,50,200,null]){
   L.reset(n,'life',false)
   check(!L.shifts.length&&!L.actors.some(a=>a.shift)&&L.actors.length===(n??1364),'legacy count or roster',n)
  }
  L.restore(target)
  check(!L.eight.some(b=>b.owner.shift),'featured owner recruited')
  console.log(JSON.stringify({...W.info,people:L.actors.length,teams:L.shifts.length,issues}));return
 }
 const b=worker().biz
 for(let i=0;i<Math.round(seconds*fps);i++){
  t=i/fps
  const w=worker(),c=w.shift,h=has('day')?(hour+t/15)%24:hour
  if(c&&alert&&started===null&&isStage(when,c)){
   started=t;endAlert=t+4.2
   if(alert==='fire')fire=[b.front[0],b.front[1]+1.16]
   events.push([round(t),'start',alert,c.phase])
  }
  const live=started!==null&&t<endAlert,visit=live&&alert==='visit'
  L.trail=visit?null:w
  L.fire=live?fire:null
  const eye=visit?[...b.at(b.entry,2.99),1.58]:[w.x,w.y,1.58]
  L.tick(1/fps,eye,h,live&&alert==='rain')
  const guest=L.byId.get(b.queue[0]),host=b.owner
  const changes=[guest?.uid,guest?.action,guest?.transaction,host.exchange?.id,b.sales,b.stock,b.reserve].join('/')
  if(customers.at(-1)?.key!==changes)customers.push({t:round(t),key:changes,stage:c?.phase,d:guest&&round(spot(guest,b.front)),queue:b.queue.length})
  decisions=Math.max(decisions,L.info.decisions)
  if(visit&&L.closest===b.owner&&!events.some(e=>e[1]==='greet'))events.push([round(t),'greet',b.owner.uid])
  for(const team of roster)inspect(team)
  if(live&&alert!=='visit')check(!c.phase&&!w.station,c.uid,'uninterrupted',alert)
  if(reload&&c)for(const name of reload.split(','))if(!reloaded.includes(name)&&isStage(name,c)){restore(c,name);break}
  if(has('gentle')&&!(i%2))await new Promise(r=>setTimeout(r,157))
 }
 if(world.shift){
  const c=worker().shift
  if(alert){
   check(started!==null,'no alert trigger',alert)
   if(alert==='visit')check(events.some(e=>e[1]==='greet'),'no greeting')
   check(c.missed>0,'missing interruption',alert)
  }
  if(reload)check(reloaded.length===reload.split(',').length,'missed restore',reload)
  if(has('complete')){
   check(c.count>=1,'unfinished task',c.phase,c.missed,c.reason)
   check(stats.get(uid).returned>0&&stats.get(uid).seated>0,'no full relief cycle')
  }
 }
 check(totalValid(),'conservation or decision budget',stock(),initial,decisions)
 const counts={starts:L.info.shiftStarts,tasks:L.info.shiftTasks,returns:L.info.shiftReturns,missed:L.info.shiftMissed,
  active:roster.filter(c=>c.phase).length,blocked:L.info.blocked,noRoute:L.info.noRoute,decisions}
 const rows=Array.from(stats.values())
 const report={...W.info,fps,hour,seconds,uid,alert,when,events,initial,counts,rows,steps,reloaded,nearest,trace,commits,customers,failures:L.failures,issues}
 console.log(JSON.stringify(report))
}
function totalValid(){return stock()===initial&&decisions<=6}
replay().then(()=>{if(issues.length)process.exitCode=1}).catch(e=>{console.error(e);process.exitCode=1})
