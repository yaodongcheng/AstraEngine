// CPU district replay, using the same live state for both implementations.
// The first location is the existing H fire. The others inject sim.fire for
// scheduling diagnostics only. There is no renderer, VFX, dousing or heat model.
const os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict')
const args=process.argv.slice(2),has=k=>args.includes('--'+k),val=(k,d)=>args.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3)??d
const file=args.find(s=>!s.startsWith('--'))||path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r44/京之町.html')
const world={bedDepth:true,craftRows:true,showers:true,parasols:true,yoke:true,rites:true,sliding:true,shift:true,bundle:true}
const hz=+val('hz',12),warm=+val('warm',8),seconds=+val('seconds',18),hour=+val('hour',10.9),rain=has('rain')
const nap=has('gentle')&&new Int32Array(new SharedArrayBuffer(4))
if(nap)os.setPriority(0,has('moderate')?os.constants.priority.PRIORITY_BELOW_NORMAL:os.constants.priority.PRIORITY_LOW)
const throttle=i=>{if(nap&&i%6===5)Atomics.wait(nap,0,0,+val('delay',24))}
const init=W=>{
 const L=W.create()
 if(has('beds'))L.restingRoom=require('./berth.js').sleepingRooms(L,W.free,()=>0)
 return L
}
const ids=val('trace','').split(',').filter(Boolean),warmHz=+val('warmHz',hz),resume=+val('resume',0)
const load=embedded=>require('./district-map.cjs')(file,embedded,world)
const old=load(true),next=has('pair')||has('current')?load(false):null
const scenarios=val('sites','rice,silk,doors').split(',')
const round=x=>Math.round(x*1000)/1000,dist=(a,p)=>Math.hypot(a.x-p[0],a.y-p[1])
const quantile=(list,k)=>list.length?list.sort((a,b)=>a-b)[Math.floor(k*(list.length-1))]:null
const inRoom=(a,b)=>{
 if(!b)return false
 const u=((a.x-b.x)*b.c-(a.y-b.y)*b.v)/b.s,v=((b.x-a.x)*b.v+(b.y-a.y)*b.c)/b.s
 return Math.abs(u)<4.5&&v> -4.65&&v<5.12
}
function point(L,key){
 const b=key==='rice'?L.eight[0]:key==='silk'?L.byId.get('K303224-267116').biz:key==='doors'?L.byId.get('K418402-281552').biz:L.byId.get(key).biz
 const p=key==='silk'?b.at(2,-3.17):b.at(2.71,7.2)
 const eye=has('far')?[p[0]+340,p[1],1.61]:[p[0]-6.9,p[1]-6.4,1.61]
 return {p,eye,shop:b.id}
}
function run(W,snapshot,key){
 const L=init(W);L.restore(snapshot)
 const history=[],trace=ids.map(id=>L.byId.get(id)).filter(Boolean)
 const samples=has('silent')?null:has('reference')&&key==='rice'?require(path.resolve(path.dirname(file),hour>=18?'night/report.json':'day/report.json')).drill:null
 let stepMax=0,unsafeCells=0,stalls=0
 const previous=new Map(),frozen=new Map()
 const {p,eye,shop}=point(L,key)
 const records=L.actors.filter(a=>dist(a,p)<24).map(a=>{
  const b=[a.inside,a.arriveShop,!a.rank&&a.biz].find(b=>inRoom(a,b))
  return {uid:a.uid,role:a.role,room:b?.id,gap:round(dist(a,p)),start:[a.x,a.y],state:a.activity,waiting:0,sitting:0,locked:0,cap:0,other:0,near:round(dist(a,p))}
 }).sort((a,b)=>a.gap-b.gap)
 const all=records.map(r=>({r,a:L.byId.get(r.uid),b:L.byId.get(r.room)?.biz}))
 for(const {a} of all)previous.set(a,[a.x,a.y])
 const cold=L.info.noRoute,blocked=L.info.blocked
 let peak=0,routeHot=0,sprays=[],cost=[],routeCost=[],picks=0,slow=0,yields=0
 const rescue=new Map(),peaks=[]
 let alarmMax=0,queueMax=0,cutoff=null,closest=null,contacts=0
 L.douse=(a,x,y)=>sprays.push([round(L.clock-snapshot.clock),a.uid,round(dist(a,p))])
 if(!has('silent'))L.fire=p
 let threadTotal=0
 for(let i=0;i<seconds*hz;i++){
  throttle(i)
  const t=round((i+1)/hz)
  const began=process.threadCpuUsage?.()
  L.tick(1/hz,eye,i===0||!has('jump')?hour:16.5,rain)
  const usage=began?process.threadCpuUsage(began):null,cpu=usage?(usage.user+usage.system)/1000:0
  threadTotal+=cpu
  cost.push(L.info.aiMs);routeCost.push(L.info.routeMs)
  if(L.info.aiMs>7)peaks.push({t,cpu,ms:round(L.info.aiMs),route:round(L.info.routeMs),avoid:round(L.info.avoidMs),fleeing:L.info.fleeing,turns:L.info.priority})
  if(L.info.aiMs>=5)slow++
  picks+=L.info.priority||0
  for(const a of L.actors)if(a.rescue){
   if(!rescue.has(a.uid))rescue.set(a.uid,{uid:a.uid,well:a.well})
   const q=rescue.get(a.uid)
   if(a.action==='取水')q.start??=t
   if(a.bucket)q.filled??=t
   if(a.action==='救火')q.back??=t
   q.last=a.activity
  }
  peak=Math.max(peak,L.info.decisions)
  alarmMax=Math.max(alarmMax,L.info.alarmWait||0)
  queueMax=Math.max(queueMax,L.info.alarmQueue||0)
  if(has('release')&&!cutoff&&sprays.length){L.fire=null;cutoff=round(t)}
  if(!cutoff)for(let j=0;j<all.length;j++)for(let k=j+1;k<all.length;k++){
   const a=all[j].a,b=all[k].a,d=Math.hypot(a.x-b.x,a.y-b.y)
   if(d<.34)contacts++
   if(!closest||d<closest.d)closest={d:round(d),t,a:a.uid,b:b.uid}
  }
  if(trace.length&&(i===0||i===hz||i===hz*2||i===hz*3||i===hz*4||i===hz*6||i===hz*9||i===hz*14||i+1>=seconds*hz)){
   history.push({t,actors:trace.map(a=>{
    let closest=null,gap=2
    for(const q of L.actors)if(q!==a&&Math.abs(a.x-q.x)<2&&Math.abs(a.y-q.y)<2){
     const d=Math.hypot(a.x-q.x,a.y-q.y)
     if(d<gap){closest=q.uid;gap=d}
    }
    return [a.uid,[round(a.x),round(a.y)],a.activity,round(a.speed),round(a.stuck),a.path.slice(0,3).map(v=>v.map(round)),closest,round(gap)]
   })})
  }
  if(L.info.routeMs>=1.65)routeHot++
  for(const {r,a,b} of all){
   const d=round(dist(a,p))
   if(previous.has(a)){
    const moved=dist(a,previous.get(a))
    stepMax=Math.max(stepMax,moved)
    if(moved>0&&!W.free(a.x,a.y))unsafeCells++
    if(moved<.0001&&a.path.length&&a.action==='避火'&&!a.displaced){
     const n=(frozen.get(a)||0)+1
     stalls=Math.max(stalls,n)
     frozen.set(a,n)
    }else frozen.delete(a)
   }
   previous.set(a,[a.x,a.y])
   r.near=Math.min(d,r.near)
   if(a.rescue){r.rescue=true;continue}
   if(cutoff){if(a.state!=='alarm'&&!a.displaced)r.returned??=t;continue}
   if(a.state==='alarm')r.alarm??=t
   if(a.activity==='让路')yields++
   if(a.action==='避火'||a.displaced)r.plan??=t
   if(dist(a,r.start)>.15)r.moved??=t
   if(b&&!inRoom(a,b))r.out??=t
   if(dist(a,p)>=24)r.safe??=t
   if(a.displaced)r.displaced??=t
   if(!r.plan){
    if(a.restPhase)r.sitting++
    else if(a.yoke?.goal||a.parasol?.busy||a.pack&&a.pack.phase!=='worn')r.locked++
    else if(a.wait>0)r.waiting++
    else if(L.info.decisions>=6)r.cap++
    else r.other++
   }
   r.end=d;r.last=a.activity
  }
 }
 const people=records.filter(r=>!r.rescue),indoors=people.filter(r=>r.room),close=people.filter(r=>r.gap<10)
 function describe(group){
  const waits=group.map(r=>r.plan??seconds)
  return {n:group.length,outMax:Math.max(0,...group.map(r=>r.out||0)),safeMax:Math.max(0,...group.map(r=>r.safe||0)),
   safe:group.filter(r=>r.safe).length,planP50:quantile([...waits],.5),planP95:quantile([...waits],.95),planMax:waits.length?Math.max(...waits):null,
   unplanned:group.filter(r=>!r.plan).length,late2:group.filter(r=>!(r.plan<=2)).length,notMoved4:group.filter(r=>!(r.moved<=4)).length,
   indoors:group.filter(r=>r.room&&!r.out).length,near:group.filter(r=>r.end<10).length}
 }
 assert(peak<=6)
 if(has('check')&&!has('silent')&&seconds>4){
  assert.equal(people.filter(r=>!(r.moved<=4)).length,0,'missing displacement')
  assert.equal(people.filter(r=>!(r.plan<=2)).length,0,'late emergency decision')
  assert.equal(L.info.noRoute,cold,'could not route')
  if(has('release')&&key==='rice')assert(sprays.length,'no water reached the stall')
 }
 let compared
 if(samples){
  const before=samples.people.filter(q=>!q.rescue)
  const pairs=before.map(q=>[q,people.find(v=>v.uid===q.uid)])
  compared={browser:before.length,browserStuck:before.filter(q=>q.room&&!q.exit).map(q=>q.uid),
   missing:pairs.filter(([,r])=>!r).map(([q])=>q.uid),extra:people.filter(r=>!before.some(q=>q.uid===r.uid)).map(r=>r.uid),
   sameRoom:pairs.filter(([q,r])=>q.room&&q.room===r?.room).length,
   closeStart:pairs.filter(([q,r])=>r&&Math.hypot(q.start[0]-r.start[0],q.start[1]-r.start[1])<.1).length}
 }
 const ms={threadAvg:round(threadTotal/cost.length),peaks:peaks.sort((a,b)=>b.ms-a.ms).slice(0,3),p50:round(quantile(cost,.5)),p95:round(quantile(cost,.95)),max:round(Math.max(...cost)),route95:round(quantile(routeCost,.95)),slow}
 return {key,shop,p,ms,compared,unsafeCells,stalls:round(stalls/hz),stepMax:round(stepMax),history,unsafe:people.filter(r=>!r.safe).map(r=>r.uid),alarmMax:round(alarmMax),queueMax,cutoff,stillFleeing:cutoff&&people.filter(r=>!r.returned).length,closest,contacts,yields,picks,rescue:[...rescue.values()],all:describe(people),close:describe(close),indoors:describe(indoors),blocked:L.info.blocked-blocked,
  noRoute:L.info.noRoute-cold,peak,routeHot,sprays,failures:L.failures.filter(v=>v.time>=snapshot.clock),records}
}
const reports=[]
for(const key of scenarios){
 const L=init(old),{eye}=point(L,key)
 for(let i=0;i<warm*warmHz;i++){throttle(i);L.tick(1/warmHz,has('beds')?[-19,-198,1.61]:eye,hour,rain)}
 if(resume){
  L.fire=point(L,key).p
  for(let i=0;i<resume*hz;i++){throttle(i);L.tick(1/hz,eye,hour,rain)}
 }
 const save=JSON.parse(JSON.stringify(L.snapshot()))
 if(has('direct')&&next){
  const x=run(next,save,key),y=run(next,save,key)
  reports.push({version:'first',...x},{version:'second',...y})
  continue
 }
 if(!has('current'))reports.push({version:'archive',...run(old,save,key)})
 if(next)reports.push({version:'current',...run(next,save,key)})
}
// Unlike --check (a latency smoke test), require actual egress and
// keep the complete failing rows. Both versions in a pair are checked.
const issues=[]
if(has('require-egress'))for(const q of reports){
 const issue=msg=>issues.push(q.version+' '+q.key+' '+msg)
 if(q.peak>6||q.unsafeCells||q.noRoute)issue('budget / blocked cell / route failure')
 if(has('silent')){
  if(q.picks||q.queueMax||q.sprays.length||q.rescue.length||q.records.some(r=>r.alarm))issue('alarm in quiet control')
  continue
 }
 if(!q.all.n||!q.indoors.n)issue('missing occupants')
 if(q.all.indoors||q.unsafe.length)issue('failed to exit or reach 24 m')
 if(q.all.late2||q.all.notMoved4)issue('delayed plan or movement')
 if(q.contacts)issue('person spacing below .34 m')
 if(q.stepMax>2.86/hz+.001)issue('step exceeded running speed')
 if(q.key==='rice'&&!q.sprays.length)issue('no first water call')
}
if(issues.length)process.exitCode=1
console.log(JSON.stringify({archive:old.info.simulation,source:next?.info.simulation,scenarios,hz,hour,warm,seconds,rain,warmHz,resume,beds:has('beds'),silent:has('silent'),issues,reports}))
