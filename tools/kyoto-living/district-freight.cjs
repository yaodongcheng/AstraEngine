// Replay a trusted, local R21 scene. No WebGL, screenshots or network access.
// CPU cost is spread between short blocks so this can run beside a GPU pass.
const assert=require('node:assert/strict'),path=require('node:path')
const map=require('./district-map.cjs'),{streetEncounter}=require('./passers.js')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const args=process.argv.slice(2),file=args.find(x=>!x.startsWith('--'))||path.join(root,'r17/京之町.html')
const craftRows=args.includes('--craftRows'),sliding=args.includes('--sliding')
const W=map(file,args.includes('--embedded'),{craftRows,sliding}),L=W.create()
assert.equal(L.actors.length,1705)
const idle=new Int32Array(new SharedArrayBuffer(4))
const day=args.includes('--day'),long=args.includes('--long'),wet=args.includes('--rain')
const fps=day||long?10:12,seconds=day?396:long?760:wet?150:170
const eye=[400,-198,1.55],round=x=>Math.round(x*100)/100
const crew=()=>L.actors.filter(a=>a.roadBook),subjects=crew()
const total=()=>L.shops.reduce((n,b)=>n+b.stock+b.reserve+b.sales,0)+L.actors.filter(a=>a.carry).length
const start=total(),trace=[],zones=[],faults=[],rested=new Set(),issues=[]
const report={...W.info,day,long,wet,eye,fps,seconds,people:L.actors.length,carriers:subjects.length,stock:start,trace,zones,issues}
assert.equal(subjects.length,27)
assert.equal(L.traffic().length,9)
const uid=id=>L.byId.get('R'+id)
if(args.includes('--demand')){
 // Paired fixtures only. Move remaining unissued units of the first
 // supplier to prior sales in a copy. Do not change any live inventory.
 const rows=[]
 const initial=JSON.stringify(L.snapshot())
 function run(h,drained=null){
  const state=JSON.parse(initial)
  state.h=h
  if(drained){
   const shop=state.shops.find(v=>v[0]===drained)
   assert.equal(shop[1],0)
   assert(shop[6]>0)
   shop[2]+=shop[6];shop[6]=0
  }
  L.restore(state)
  L.observer=true
  const bookings=new Map()
  for(let i=0;i<25*fps;i++){
   L.tick(1/fps,eye,h,false)
   for(const a of crew())if(a.haul?.to&&!bookings.has(a.uid))bookings.set(a.uid,a.haul.to)
  }
  assert.equal(total(),start)
  const plans=crew().map(a=>L.freight(a)?.phase)
  const row={h,drained,orders:bookings.size,firstShop:bookings.get('R22005'),incoming:plans.filter(p=>p==='入市').length,
   outgoing:plans.filter(p=>p==='离市').length,active:crew().filter(a=>a.speed>.1).length}
  rows.push(row)
  return row
 }
 const morning=run(9.8),usual=run(10.9),late=run(15.4)
 assert(usual.firstShop)
 const depleted=run(10.9,usual.firstShop)
 assert(depleted.firstShop&&depleted.firstShop!==usual.firstShop)
 assert(morning.incoming>late.incoming)
 console.log(JSON.stringify({...W.info,seconds:25,fps,start,rows}))
 process.exit(0)
}
const check=(ok,...problem)=>{if(!ok&&issues.length<30)issues.push(problem)}
const previous=new Map(),seen=new Set(),names=new Set(subjects.map(a=>a.uid)),cp=new Map()
// A temporary obstruction may reopen without a no-route error. Capture
// the actor at the instant the existing counter increments for diagnosis.
const blockedBy={}
let blocks=0
Object.defineProperty(L.info,'blocked',{enumerable:true,get:()=>blocks,set:v=>{
 if(v>blocks){
  const a=L.actors.find(m=>m.stuck>2.4&&!m.path.length&&m.wait===.4)
  if(a){
   const id=a.uid+'/'+a.action
   const p=blockedBy[id]??={count:0,first:round(L.clock),x:round(a.x),y:round(a.y)}
   p.count++
  }
 }
 blocks=v
}})
const stamp=key=>{if(!day&&!wet&&!long&&!cp.has(key))cp.set(key,JSON.stringify(L.snapshot()))}
L.observer=true
let maxStep=0,peak=0
for(let n=0;n<fps*seconds;n++){
 const h=day?(5.25+n/(15*fps))%24:10.9,rain=wet&&n>fps*15&&n<fps*97
 L.tick(1/fps,eye,h,rain)
 if(n%(fps*10)===0){
  assert.equal(total(),start)
  assert.equal(L.actors.length,1705)
  const rows=L.traffic()
  const sum=k=>rows.reduce((s,v)=>s+v[k],0)
  check(sum('inside')+sum('outside')+sum('crossing')===subjects.length,'road totals')
  check(sum('entries')===L.info.marketEntries&&sum('exits')===L.info.marketExits&&sum('delivered')===L.info.freightDelivered,'event totals')
  check(sum('moving')<=subjects.length,'moving')
  peak=Math.max(peak,sum('moving'))
  zones.push([round(L.clock),round(h),sum('open'),sum('available'),sum('atMarket'),sum('onApproach'),sum('crossing'),sum('moving'),sum('loaded'),sum('entries'),sum('exits'),sum('delivered')])
 }
 if(n&&!(n%(fps*25)))Atomics.wait(idle,0,0,95)
 for(const failure of L.failures)if(!seen.has(failure)){
  seen.add(failure);faults.push(failure)
  if(names.has(failure.uid))check(false,'route',failure)
 }
 for(const a of subjects){
  const s=L.freight(a),f=a.haul
  if(!s)continue
  const old=previous.get(a.uid)
  check(W.free(a.x,a.y),'static overlap',a.uid,a.x,a.y)
  check(!a.carry===!a.cargo,'parcel without owner',a.uid)
  if(a.resting)rested.add(a.uid)
  if(old){
   const d=Math.hypot(a.x-old.x,a.y-old.y)
   maxStep=Math.max(maxStep,d)
   check(d<.77,'jump',a.uid,d)
   if(d>.05)for(const t of [.25,.5,.75])check(W.free(a.x+t*(old.x-a.x),a.y+t*(old.y-a.y)),'edge',a.uid)
   if(f.entries!==old.entries||f.exits!==old.exits){
    check(f.entries+f.exits===old.entries+old.exits+1,'double passage',a.uid)
    check(a.roadBook.left>f.t||a.roadBook.right<f.t,'premature count',a.uid)
   }
   if(f.delivered!==old.delivered||f.picked!==old.picked){
    check(!!a.exchange&&a.exchange.committed,'missing transfer',a.uid)
    check(f.picked>old.picked?a.cargo===a.exchange?.item:!a.cargo&&old.cargo===a.exchange?.item,'wrong item',a.uid)
   }
  }
  if(!old||old.phase!==s.phase||old.to!==s.to.id||old.cargo!==a.cargo||old.entries!==s.entries||old.exits!==s.exits)
   trace.push([round(L.clock),a.id,s.phase,s.zone,s.to.type,s.item,round(a.x),round(a.y),s.entries,s.exits,s.delivered])
  if(a.id===22005&&s.zone==='四条桥'&&L.clock>7)stamp('bridge')
  if(a.id===21030&&a.exchange)stamp(a.exchange.committed?'after':'before')
  previous.set(a.uid,{phase:s.phase,to:s.to.id,cargo:a.cargo,x:a.x,y:a.y,entries:f.entries,exits:f.exits,picked:f.picked,delivered:f.delivered})
 }
}
assert.equal(total(),start)
Object.assign(report,{peak,rested:rested.size,maxStep:round(maxStep),roads:L.traffic(),blocked:L.info.blocked,noRoute:L.info.noRoute,
 failures:faults,blockedBy,entries:L.info.marketEntries,exits:L.info.marketExits,picked:L.info.freightPickup,delivered:L.info.freightDelivered})
if(day)check(rested.size===subjects.length,'no rest',subjects.filter(a=>!rested.has(a.uid)).map(a=>a.uid))
if(!day&&!long&&!wet){
 const load=key=>JSON.parse(cp.get(key))
 for(const key of ['before','after']){
  const save=load(key)
  L.restore(save)
  const a=uid(21030)
  assert.equal(a.exchange.committed,key==='after')
  for(let k=0;k<fps*3;k++)L.tick(1/fps,eye,10.9,false)
  assert.equal(a.haul.delivered,1)
  assert.equal(total(),start)
 }
 L.restore(load('bridge'))
 const walker=uid(22005)
 assert.equal(walker.haul.entries,0)
 const p=[walker.x+1.6,walker.y,1.56]
 L.observer=false
 L.tick(1/fps,p,10.9,false)
 const Q=streetEncounter(L,()=>true)
 assert(Q.begin(walker,p,Math.PI))
 report.message=L.chat.text
 check(L.chat.text.includes(L.freight(walker).to.owner.name),'merchant destination')
 Q.end();L.observer=true
 for(let k=0;k<fps*56;k++)L.tick(1/fps,[-2300,210,1.5],10.9,false)
 assert.equal(walker.haul.entries,1)
 const bad=load('bridge')
 bad.actors.find(r=>r.uid===walker.uid).haul.to='missing'
 assert.throws(()=>L.restore(bad),/商旅/)
 assert.equal(uid(22005),walker)
 const old=map(path.join(root,'r17/京之町.html'),true).create()
 old.tick(.05,eye,10.9,false)
 const save=JSON.parse(JSON.stringify(old.snapshot()))
 if(sliding||craftRows){
  assert.throws(()=>L.restore(save),/布局/)
  report.restored='R17 mismatched fixtures refused, defective route refused, off-screen bridge, both sides of handover'
 }else{
  L.restore(save)
  assert.deepEqual(L.actors.map(a=>[a.uid,a.x,a.y]),old.actors.map(a=>[a.uid,a.x,a.y]))
  for(let i=0;i<fps*4;i++)L.tick(1/fps,eye,10.9,false)
  assert.equal(total(),start)
  report.restored='R17 names/positions, defective route refused, off-screen bridge, both sides of handover'
 }
}
const compact={...report,trace:trace.filter(row=>[21030,22005].includes(row[1])).slice(0,22),
 zones:zones.filter((_,i)=>i%(long?12:day?5:4)===0),roads:report.roads.map(r=>[r.gate,r.entries,r.exits,r.delivered]),failures:faults.slice(0,3)}
console.log(JSON.stringify(args.includes('--all')?report:compact))
assert.equal(issues.length,0)
