// Reproduce the R21 simulation against the actual shop placements in a local
// candidate. Visual, terrain and GPU validation remain the Chrome run's job.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const crypto=require('node:crypto')
const nav=require('../../src/navigation.js')
const embedded=process.argv.includes('--embedded')
const file=process.argv.slice(2).find(s=>!s.startsWith('--'))||path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/q2/京之町.html')
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const raw=fs.readFileSync(file,'utf8').replaceAll('\r','')
const i=raw.indexOf('function marketLife(lots,nav,free,ground,stamp,water,world={}){')
const end=' return sim\n}',j=raw.indexOf(end,i)
if(embedded)assert(i>=0&&j>i,'missing embedded district')
const body=raw.slice(i,j+end.length)
const marketLife=embedded?new Function('return '+body)():require('./district.js').marketLife
const {lots,free,network}=require('./district-fixture.cjs')(file)
const fresh=(legacy872=false,wells=true)=>{
 const L=marketLife(lots,nav,free,()=>0,()=>false,()=>0,{...network,legacy872,wells:wells?network.wells:[]})
 L.reset()
 return L
}
const L=fresh(),old=fresh(true)
const count=(L,b)=>L.actors.filter(a=>a.rank&&Math.hypot(a.x-b.x,a.y-b.y)<65).length
const zones=L.zones.filter(z=>z.id<40000)
const report={
  source:file,sha256:hash(file),embedded,simulation:embedded?crypto.createHash('sha256').update(body).digest('hex'):hash(path.join(__dirname,'district.js')),
  scope:'Node placement + blockKy. No terrain/vegetation/temple/water/GPU.',
  layouts:[old,L].map(l=>({zones:l.zones.length,lots:lots.length,signs:l.signs.length,
   people:l.actors.length,ranks:[0,1,2].map(k=>l.actors.filter(a=>a.rank===k).length)})),
  representatives:zones.map(z=>({shop:z.label,uid:'R'+z.id,role:L.byId.get('R'+z.id)?.role,
    before65:count(old,z.s),after65:count(L,z.s),road:z.s.access.center})),
  routes:L.routes.map(r=>({label:r.label,points:r.points})),sequence:[],issues:[]
}
report.counterClearance=[1,8,28,56,60].map(set=>{
 let closest=Infinity,bad=0,samples=0
 for(const b of L.shops.filter(b=>b.set===set))for(let j=0;j<56;j++)for(const p of [b.door,b.counter]){
  const x=b.turnIn[0]+(p[0]-b.turnIn[0])*j/55,y=b.turnIn[1]+(p[1]-b.turnIn[1])*j/55
  if(!free(x,y))bad++
  samples++
  for(const q of b.stations)closest=Math.min(closest,Math.hypot(x-q[0],y-q[1]))
 }
 return {set,closest,bad,samples}
})
const extent=L=>L.actors.reduce((n,a)=>n+(a.carry?1:0),0)+L.shops.reduce((n,b)=>n+b.stock+b.reserve+b.sales,0)
const base=[-19,-198,1.61]
// Continuous weather clock. Compare --embedded to the copy in a finished candidate.
function continuousDay(){
 const l=fresh()
 const fps=24,pace=4,dt=1/fps,secondsPerHour=60/pace
 const hours=[],previous=new Map(),events=[]
 const witnesses=[l.eight[0].owner,l.eight[6].owner,l.byId.get('R10000'),l.byId.get('R22001'),l.byId.get('R30700')]
 const invalid=new Set(),slept=new Set()
 const total=extent(l)
 let peakOffscreen=0,midnight=0,dawn=0
 for(let frame=0;frame<=24*secondsPerHour*fps;frame++){
  const hour=(10+frame/(secondsPerHour*fps))%24
  l.tick(dt,base,hour,false)
  peakOffscreen=Math.max(peakOffscreen,l.info.offTicks)
  for(const a of witnesses){
   const phase=a.restWeight>.03?a.resting?a.sleep>.5?'入睡':a.restWeight>.96?'就座':'坐下':'起身':a.state
   if(previous.get(a.uid)!==phase){
    previous.set(a.uid,phase)
    events.push([+hour.toFixed(3),a.uid,phase,Math.round(Math.hypot(a.x-a.home[0],a.y-a.home[1]))])
   }
  }
  if(frame%fps===0)for(const a of l.actors){
   if(a.sleep>.5)slept.add(a.uid)
   if(a.restWeight>.03&&(a.cart||a.speed>.08||a.path.length||Math.hypot(a.x-a.home[0],a.y-a.home[1])>.27||
      a.work>.01||a.greet>.01||a.handoff>.01))invalid.add(a.uid)
  }
  if(frame%(fps*secondsPerHour))continue
  const row={hour,open:l.info.open,
   home:l.actors.filter(a=>Math.hypot(a.x-a.home[0],a.y-a.home[1])<.25).length,
   ownersSeated:l.owners.filter(a=>a.restWeight>.95).length,
   residentsSeated:l.actors.filter(a=>a.rank&&a.restWeight>.95).length,
   asleep:l.actors.filter(a=>a.sleep>.5).length,
   sales:l.info.sales,deliveries:l.info.deliveries,noRoute:l.info.noRoute,blocked:l.info.blocked}
  hours.push(row)
  if(hour===2)midnight=row.asleep
  if(hour===10)dawn=row.asleep
 }
 const issues=[]
 if(midnight<1200||dawn>0)issues.push('night and morning rest')
 if(invalid.size)issues.push('resting while walking or away from home')
 if(total!==extent(l))issues.push('stock conservation')
 if(l.info.noRoute>0)issues.push('route retries')
 console.log(JSON.stringify({source:file,sha256:report.sha256,simulation:report.simulation,embedded,
  scope:report.scope,fps,pace,people:l.actors.length,peakOffscreen,slept:slept.size,
  awakeThroughout:l.actors.filter(a=>!slept.has(a.uid)).map(a=>[a.uid,a.role,a.action]),
  invalid:[...invalid],hours,events,issues,failures:l.failures},null,2))
 return issues.length?1:0
}
if(process.argv.includes('--day')){
 process.exitCode=continuousDay()
 return
}
const initial=extent(L)
const check=(expr,title)=>{if(!expr)report.issues.push(title)}
assert.equal(old.actors.length,872)
assert.equal(L.shops.length,758)
assert.equal(L.byId.size,L.actors.length)
check(new Set(L.actors.map(a=>a.name)).size===L.actors.length,'names')
check(report.counterClearance.every(v=>v.closest>.57&&!v.bad),'cashier clearance')
assert.equal(zones.length,9)
assert.equal(L.owners.length,new Set(L.shops.map(b=>b.owner?.uid)).size)
for(const {uid,before65,after65} of report.representatives){
 check(before65===0&&after65>0,uid+' coverage')
}
const fps=24,dt=1/fps
function run(title,l,secs,h,rain,eye=base){
 const blocked=l.info.blocked,failed=l.info.noRoute
 let maxQueue=0,invalid=new Set(),maxDecisions=0,peakShelter=0
 for(let n=0;n<Math.round(secs*fps);n++){
  l.tick(dt,typeof eye==='function'?eye(l):eye,h,rain)
  maxDecisions=Math.max(maxDecisions,l.info.decisions)
  peakShelter=Math.max(peakShelter,l.info.sheltered)
  if(n%fps)continue
  for(const a of l.actors)if(!free(a.x,a.y)||!Number.isFinite(a.x+a.y+a.angle+a.distance))invalid.add(a.uid)
  for(const b of l.shops)maxQueue=Math.max(maxQueue,b.queue.length)
 }
 const sample=l.actors.filter(a=>a.rank&&!a.cart)
 const home=sample.filter(a=>Math.hypot(a.x-a.home[0],a.y-a.home[1])<.25)
 const summary={title,secs,h,rain,maxQueue,maxDecisions,peakShelter,
  ownersOpen:l.info.open,arrivals:l.info.arrivals,blocked:l.info.blocked-blocked,noRoute:l.info.noRoute-failed,
  home:home.length,eligible:sample.length,homeByRank:[0,1,2].map(k=>l.actors.filter(a=>a.rank===k&&Math.hypot(a.x-a.home[0],a.y-a.home[1])<.25).length),
  sales:l.info.sales,deliveries:l.info.deliveries,crossings:l.info.crossings,cartPasses:l.info.cartPasses,invalid:[...invalid],failures:l.failures?.slice()}
 report.sequence.push(summary)
 check(!invalid.size&&maxQueue<=4&&maxDecisions<=6,title+' limits')
 if(l===L)check(extent(l)===initial,title+' inventory')
}
run('day',L,225,11,false)
for(const row of report.representatives){
 const a=L.byId.get(row.uid)
 Object.assign(row,{exchanges:a.exchanges||0,metres:Math.floor(a.distance),visited:a.biz.sales})
 check(a.distance>3&&a.exchanges>=1,row.uid+' trade')
}
report.travelers=L.actors.filter(a=>a.trip).map(a=>({uid:a.uid,metres:a.distance|0,stops:a.stops,exchanges:a.exchanges||0}))
check(report.travelers.some(a=>a.uid.startsWith('R22')&&a.stops>0&&a.exchanges>0),'bridge purchase')
const ledger=L.info.sales
const state=JSON.parse(JSON.stringify(L.snapshot()))
const restoreKey=()=>JSON.stringify([L.actors.map(a=>[a.uid,a.x,a.y,a.state,a.carry,a.transaction,a.destination?.id,a.inside?.id,a.stops,a.exchanges]),L.shops.map(b=>[b.id,b.sales,b.reserve,b.stock,b.queue])])
const key=restoreKey()
L.restore(state)
assert.equal(key,restoreKey());check(L.info.sales===ledger,'restored sales counter')
report.restore={bytes:Buffer.byteLength(JSON.stringify(state)),positionsQueueAndSales:true,counter:L.info.sales===ledger}
run('rain',L,80,11,true)
run('afterHours',L,350,23,false)
report.away=L.actors.filter(a=>!a.cart&&Math.hypot(a.x-a.home[0],a.y-a.home[1])>.25).map(a=>[a.uid,a.action,a.zone?.label||a.biz.type,Math.round(Math.hypot(a.x-a.home[0],a.y-a.home[1]))])
report.savedClosures=report.away.filter(([,action])=>action==='收摊').length
report.actualMissingHome=report.away.filter(([,action])=>action!=='收摊').length
run('reopen',L,55,10,false)
report.jump=[]
for(const hz of [30,60]){
 const l=fresh()
 for(const [secs,h] of [[2.35,10.9],[3.42,17.5],[6.29,21],[3.41,5.5],[3.38,10.9]]){
  for(let j=0;j<secs*hz;j++)l.tick(1/hz,[-7,-190,1.61],h,false)
 }
 report.jump.push({hz,planned:l.info.planned,noRoute:l.info.noRoute,failures:l.failures})
}
report.names=L.actors.filter(a=>a.id>=10000&&a.id<10020).map(a=>[a.uid,a.name,a.age,a.role])
report.alarm=[]
for(const wells of [true,false]){
 const l=fresh(false,wells)
 const events=[]
 l.fire=l.eight[0].at(2.71,7.2)
 l.douse=(a,x,y)=>{
   events.push({time:l.clock.toFixed(2),uid:a.uid,well:l.wells[a.well]?.well,range:Math.hypot(x-a.x,y-a.y)})
   l.fire=null
 }
 run(wells?'alarm':'noWell',l,68,11,false)
 report.alarm.push({wells,filled:l.info.filled,evacuated:l.info.evacuated,events})
 check(wells?events.length===1&&events[0].range<5.5:events.length===0&&l.info.noWater>0,'well resource '+wells)
}
if(typeof L.trade==='function'){
 const t=fresh()
 const [rice,guild,wrong]=t.eight
 const clock=(p,secs,h=10.9)=>{for(let i=0;i<Math.round(secs*30);i++)t.tick(1/30,p,h,false)}
 const greet=b=>{
  const p=[...b.at(b.entry,3.8),1.61]
  clock(p,.34)
  assert.equal(t.closest,b.owner)
  t.talk=b.owner;b.owner.visits++
  return p
 }
 const log=[]
 const act=(kind,p)=>{
  const a=t.talk,q=t.offer()
  const started=t.trade(kind)
  assert(started.ok,kind+' '+started.reason)
  assert(!t.trade(kind).ok)
  clock(p,.6)
  assert.equal(a.activity,'交接')
  const mid={type:a.transferType,item:a.transferItem,reach:+a.handoff.toFixed(3)}
  clock(p,1.1)
  const end=t.offer()
  assert(t.basket.last.ok)
  log.push({kind,uid:a.uid,mid,receipt:t.basket.last.reason,primary:[q.item,q.available,end.available],trust:end.trust})
 }
 const before=extent(t)
 const p=greet(rice)
 act('buy',p);act('take',p)
 const holding=JSON.parse(JSON.stringify(t.snapshot()))
 assert.equal(extent(t)+1,before)
 t.restore(holding)
 greet(wrong);assert(!t.trade('deliver').ok)
 const q=greet(guild)
 act('deliver',q)
 assert.equal(extent(t),before)
 assert(!t.basket.parcel&&guild.lots.白米===1)
 greet(rice)
 assert.match(t.offer().line,/已经送到/)
 const first=t.offer()
 const canceled=t.trade('buy')
 assert(canceled.ok);clock(p,.25);clock(base,1.45)
 assert(!t.basket.last.ok)
 assert.equal(t.offer(rice.owner).available,first.available)
 const list=t.contacts?.(rice.owner)||[]
 report.interaction={items:[...new Set(t.shops.map(b=>b.item))],routes:t.shops.filter(s=>s.partner).length,
  bag:t.basket.items,log,revisit:first.line,visits:first.visits,cancel:t.basket.last.reason,links:list,conserved:extent(t)===before}
 check(!list.length||list.some(o=>o.uid===guild.id&&o.item==='白米'),'merchant relation')
}
console.log(JSON.stringify(report,null,2))
if(report.issues.length)process.exitCode=1
