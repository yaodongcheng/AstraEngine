// Trusted local city pages only. Keep the candidate simulation, on-foot
// movement and gate collision code. The eye is steered by heading, never
// placed directly at the next counter. No GPU, height mesh or browser.
const assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path'),fs=require('node:fs')
const args=process.argv.slice(2),has=k=>args.includes('--'+k)
const val=(k,d)=>args.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3)??d
const file=args.find(s=>!s.startsWith('--'))||path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r54/京之町.html')
const nap=has('full-speed')?null:new Int32Array(new SharedArrayBuffer(4))
if(nap)os.setPriority(0,os.constants.priority.PRIORITY_BELOW_NORMAL)
const hz=+val('hz',15),hour=+val('hour',10.9),dt=1/hz,rain=has('rain')
assert(dt<=.08&&dt>0,'use the browser time step cap, e.g. 15 Hz')
const {hypot,min,max,cos,sin}=Math,round=x=>Math.round(x*1000)/1000
const source=fs.readFileSync(file,'utf8').replaceAll('\r','')
const digest=s=>require('node:crypto').createHash('sha256').update(s).digest('hex')
const extract=(head,tail)=>{
 const i=source.indexOf(head),j=source.indexOf(tail,i)
 assert(i>=0&&j>i,'missing archived code: '+head)
 return source.slice(i,j)
}
const W=require('./district-map.cjs')(file,true,{bedDepth:true,craftRows:true,showers:true,parasols:true,shift:true,bundle:true,yoke:true,rites:true,sliding:true})
const L=W.create()
const embedded=head=>Function('return '+extract('function '+head,'\n}\n')+'\n}')()
const bill=embedded('walkingBill(src,dest){')
const gate=embedded('shutterClear(shops,x,y){')
const install=has('embedded-book')?embedded('merchantErrands(sim,walkingBill){'):require('./errand-book.js').merchantErrands
const c=install(L,bill)
const route=val('route','reverse')
const linger=+val('linger',0)
assert(Number.isFinite(linger)&&linger>=0&&linger<900)
const first=route==='fan'||route==='reverse'?4:7
assert(['greens','fan','both','reverse'].includes(route))
const issuer=L.eight[first],eye=[...issuer.at(issuer.entry,issuer.set===56?5.42:8.75),1.61]
const report={...W.info,hz,hour,rain,route,linger,guided:has('guided'),reloads:0,reservedSeconds:{},embeddedBook:has('embedded-book'),book:digest(install.toString()),journeys:[],events:[],issues:[],waypoints:0,steps:0,probes:0,obstacles:0,metres:0,wait:0}
const keys=new Set(['KeyW'])
if(has('run'))keys.add('ShiftLeft')
const m=extract('function move(dt){','}else if(tour){')+'}}'
const canStep=(x,y)=>{
 report.probes++
 const ok=W.free(x,y)
 if(!ok)report.obstacles++
 return ok
}
const walk=Function('eye','keys','free','shutterClear','life','sin','cos','min','max','hypot','clamp',
 'const air=false,release=()=>{};return function(yaw,dt){'+m+';move(dt)}')(
 eye,keys,canStep,gate,L,sin,cos,min,max,hypot,(x,lo,hi)=>max(lo,min(hi,x)))
const good=(b,item)=>(b.lots[item]||0)+(b.item===item?b.reserve:0)
const total=()=>L.shops.reduce((n,b)=>n+b.reserve+b.stock+b.sales,0)+L.actors.filter(a=>a.carry).length+(L.basket.parcel?.qty||0)
const initial=total()
const event=(what,b,fields={})=>report.events.push({t:round(L.clock),what,shop:b?.type,name:b?.owner?.name,...fields})
// Independent static audit of the full route to each counter. The
// guided replay below can stop earlier when the host has already noticed
// the player. Dynamic shutters are checked by the original move() code.
report.geometry=[]
for(const [from,to] of [[4,5],[5,6],[6,4],[7,0],[0,1],[1,7],[4,7]]){
 const a=L.eight[from],b=L.eight[to],points=[a.at(a.entry,3.8),...bill(a,b).points,b.at(b.entry,3.8)]
 let n=0,blocked=0,m=0
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1],[u,v]=points[i],d=hypot(u-x,v-y)
  if(!d)continue
  m+=d
  for(let s=0;s<d+.04;s+=.04){
   const t=min(1,s/d)
   if(!W.free(x+(u-x)*t,y+(v-y)*t))blocked++
   n++
  }
 }
 report.geometry.push({from:a.type,to:b.type,n,blocked,metres:round(m)})
}
const speed=has('run')?4.8:2.4
function tick(step=dt){
 if(nap&&report.steps%5===4)Atomics.wait(nap,0,0,20)
 L.tick(step,eye,hour,rain);report.steps++
 if(c.reserved){
  for(const b of L.eight)if(c.reserved(b)){
   report.reservedSeconds[b.type]=(report.reservedSeconds[b.type]||0)+step
   assert.equal(good(b,b.item),1)
  }
 }
 assert(L.info.decisions<=6)
}
function approach(p,uid){
 let stopped=0
 report.waypoints++
 for(let i=0;i<hz*300;i++){
  const x=eye[0],y=eye[1],dx=p[0]-x,dy=p[1]-y,d=hypot(dx,dy)
  if(d<.0001||uid&&L.closest?.uid===uid)return
  const step=min(dt,d/speed)
  walk(Math.atan2(dy,dx),step);tick(step)
  const moved=hypot(eye[0]-x,eye[1]-y)
  report.metres+=moved
  stopped=moved<.00001?stopped+step:0
  if(stopped>2)break
 }
 throw Error('stalled at '+eye.slice(0,2).map(round)+' heading to '+p.map(round))
}
function cross(from,to){
 L.talk=null
 const a=L.eight[from],b=L.eight[to],r=bill(a,b)
 const start=report.metres,t=L.clock
 const goal=c.guide(eye,0)
 if(goal)assert.equal(goal.targetUid,b.id)
 if(has('guided')&&goal){
  for(let turns=0;turns<22&&L.closest!==b.owner;turns++){
   const g=c.guide(eye,0)
   assert.equal(g.targetUid,b.id)
   approach(g.next,b.id)
   if(g.arrived&&L.closest!==b.owner)for(let i=0;i<hz&&L.closest!==b.owner;i++)tick()
  }
  assert.equal(L.closest?.uid,b.id,'unreachable guided stop at '+eye.slice(0,2).map(round)+' for '+b.type)
 }else{
  for(const p of r.points)approach(p)
  approach(b.at(b.entry,3.8))
 }
 const row={from:a.type,to:b.type,metres:round(report.metres-start),seconds:round(L.clock-t),stages:r.points.length}
 if(goal)row.guide=round(goal.distance)
 report.journeys.push(row)
}
function greet(n){
 const b=L.eight[n],s=L.clock
 for(let i=0;i<15*hz;i++){
  tick()
  if(L.closest===b.owner){
   if(L.talk!==b.owner){L.talk=b.owner;b.owner.visits++;b.owner.replyTime=0}
   if(L.offer().ok){
    const q=c.status()
    event('ready',b,{phase:q.phase,available:L.offer().available,line:L.offer().line,at:eye.slice(0,2).map(round)})
    report.wait+=L.clock-s
    return b
   }
  }
 }
 throw Error('no available host '+b.id+' '+L.offer(b.owner).reason)
}
function ask(b,stage){
 const q=c.status()
 assert.equal(q.phase,stage)
 assert.equal(q.targetUid,b.id)
 assert.equal(q.ok,true,q.reason)
 const trust=b.memory.trust
 const r=c.act()
 assert(r.ok,r.reason);event(stage,b,{result:r.reason})
 assert.equal(c.act().ok,false)
 assert.equal(b.memory.trust,stage==='report'?min(99,trust+1):trust)
}
function interrupt(b,kind,mode){
 const parcel=JSON.parse(JSON.stringify(L.basket.parcel)),count=L.info.playerDeliveries,list=c.list()
 const job=L.trade(kind)
 assert(job.ok,job.reason)
 for(let i=0;i<hz*.5;i++)tick()
 assert.equal(L.basket.pending?.kind,kind)
 assert.equal(c.status().canRelease,false);assert(!c.release().ok)
 if(mode==='leave'){
  L.talk=null;tick()
  assert.equal(L.basket.last.ok,false)
 }else{
  L.restore(JSON.parse(JSON.stringify(L.snapshot())));report.reloads++
 }
 assert.equal(L.basket.pending,null)
 assert.equal(L.info.playerDeliveries,count)
 assert.deepEqual(L.basket.parcel,parcel);assert.deepEqual(c.list(),list)
 assert.equal(total(),initial)
 event('cancelled',b,{mode,kind,phase:c.status().phase,carried:parcel?.item||null})
 greet(L.eight.indexOf(b))
}
function trade(b,kind){
 if(has('interrupt')){
  interrupt(b,kind,'leave')
  interrupt(b,kind,'restore')
 }
 const q=c.status(),beforeDelivery=L.info.playerDeliveries
 assert.equal(q.phase,kind)
 assert.equal(q.targetUid,b.id)
 const r=L.trade(kind)
 assert(r.ok,r.reason);assert(!L.trade(kind).ok)
 const item=r.item,qty=good(b,item)
 for(let i=0;i<hz*3&&L.basket.pending;i++)tick()
 const j=L.basket.last
 assert(j.ok,j.reason);assert.equal(j.item,item)
 const next=good(b,item)
 assert.equal(next,qty+(kind==='deliver'?1:-1),'supply delta')
 assert.equal(total(),initial,'stock + sold goods + parcels + freight')
 assert.equal(L.info.playerDeliveries,beforeDelivery+(kind==='deliver'?1:0))
 assert.equal(c.status().done,q.done+(kind==='deliver'?1:0))
 event(kind,b,{item,qty,next,target:r.target,phase:c.status().phase,carried:L.basket.parcel?.item||null,done:c.status().done})
 if(has('reload')){
  const list=c.list(),parcel=L.basket.parcel,save=JSON.parse(JSON.stringify(L.snapshot()))
  L.restore(save);report.reloads++
  assert.deepEqual(c.list(),list);assert.deepEqual(L.basket.parcel,parcel)
 }
}
function book(id,stops){
 const n=stops[0]
 let b=greet(n)
 assert.equal(c.status().id,id)
 ask(b,'offer')
 if(linger){
  const inventory=()=>stops.slice(0,-1).map(i=>{
   const s=L.eight[i]
   return {item:s.item,qty:good(s,s.item),hold:c.reserved?.(s),sales:s.sales}
  })
  const before=inventory()
  L.talk=null
  // Explicitly walk out to let other customers through.
  approach(b.turnIn);approach(b.door);approach(b.front);approach(b.link.center)
  for(let i=0;i<linger*hz;i++)tick()
  const after=inventory()
  event('wait',b,{before,after})
  if(has('reload')){L.restore(JSON.parse(JSON.stringify(L.snapshot())));report.reloads++}
  approach(b.front);approach(b.door);approach(b.turnIn);approach(b.at(b.entry,3.8))
  b=greet(n)
 }
 for(let i=0;i<stops.length-1;i++){
  if(i)b=greet(stops[i])
  trade(b,'take')
  cross(stops[i],stops[i+1]);b=greet(stops[i+1])
  trade(b,'deliver')
 }
 if(stops.at(-1)!==n)cross(stops.at(-1),n)
 b=greet(n);ask(b,'report')
 assert.equal(c.status().phase,'done')
 const before=c.list(),snapshot=JSON.parse(JSON.stringify(L.snapshot()))
 L.restore(snapshot);report.reloads++
 assert.deepEqual(c.list(),before)
 assert(!L.basket.pending&&!L.basket.parcel)
}
try{
 assert.equal(L.actors.length,1705)
 assert.equal(c.list().length,2)
 assert(report.geometry.every(r=>!r.blocked),'blocked static road')
 approach(issuer.at(issuer.entry,3.8))
 if(route==='reverse'){book('fan',[4,5,6,4]);cross(4,7)}
 if(route!=='fan')book('greens',[7,0,1])
 if(route==='both')cross(7,4)
 if(route==='fan'||route==='both')book('fan',[4,5,6,4])
 assert.equal(total(),initial)
 assert.equal(L.info.playerDeliveries,route==='fan'?3:route==='greens'?2:5)
}catch(e){report.issues.push(e.stack);process.exitCode=1}
Object.assign(report,{interruptions:report.events.filter(e=>e.what==='cancelled').length,list:c.list(),metres:round(report.metres),wait:round(report.wait),sales:L.info.playerBuys,
 delivered:L.info.playerDeliveries,goods:[initial,total()],seconds:round(L.clock),blocked:L.info.blocked,noRoute:L.info.noRoute})
for(const k of Object.keys(report.reservedSeconds))report.reservedSeconds[k]=round(report.reservedSeconds[k])
console.log(JSON.stringify(report))
