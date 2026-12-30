// CPU reachability audit for trusted local R21 pages. See district-map.cjs.
const map=require('./district-map.cjs')
const args=process.argv.slice(2)
const has=k=>args.includes('--'+k)
const world=map(args.find(s=>!s.startsWith('--')),has('embedded'))
const report={...world.info,summary:{},scenarios:[],issues:[]}
const {free}=world
const check=(ok,message)=>{if(!ok)report.issues.push(message)}
const sky=[-19,-198,1.61]
const round=n=>+n.toFixed(4)
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
function segment(p,q){
 const n=Math.max(1,Math.ceil(distance(p,q)/.032))
 for(let k=0;k<=n;k++){
  const t=k/n
  if(!free(p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])))return false
 }
 return true
}
const connected=path=>path.length>1&&path.every((p,i)=>!i||segment(path[i-1],p))
const total=l=>l.shops.reduce((n,s)=>n+s.stock+s.reserve+s.sales,0)+l.actors.filter(a=>a.carry).length+(l.basket?.parcel?1:0)
function audit(){
 const l=world.create(),shops=l.shops,rows=[]
 const accessible=new Set()
 for(const a of l.actors)if(a.rank&&!a.cart&&!a.trip&&!a.bridge)for(const s of a.street)accessible.add(s.id)
 for(const a of l.actors)if(a.trip){accessible.add(a.trip.from.id);accessible.add(a.trip.to.id)}
 const detours=new Map((l.errands||[]).map(s=>[s.shop,s]))
 const testPath=(p,path)=>{
  const route=l.route({x:p[0],y:p[1]},path.at(-1),false,path.slice(0,-1))
  return !!route.length&&distance(route.at(-1),path.at(-1))<.1&&connected([p,...route])
 }
 for(const b of shops){
  const directions=l.approach?l.approach(b):b.access?[b.access.center,b.front,b.door,b.turnIn,b.counter]:[]
  const path=directions.length>0&&connected(directions)
  const [start,...after]=directions
  const customer=[b.front,b.door,b.turnIn,b.counter]
  const greeting=b.at(b.entry,3.8),eye=[...greeting,1.61]
  const trace=b.set===28?[b.home,b.at(-2.65,2.06),b.desk]:[b.home,b.desk]
  const waiting=b.queuePoints||Array.from({length:4},(_,i)=>b.at(b.entry+(i?.9:0),i?8.78+i*.96:8.55))
  const contact=b.stations.every(p=>segment(p,greeting)&&distance(p,greeting)<3.24)
  const returnTrip=path&&testPath(b.counter,directions.slice(0,-1).reverse())
  const spur=detours.get(b.id)
  l.tick(1/60,eye,10.9,false)
  const row={id:b.id,name:b.type,set:b.set,named:!!b.n,front:b.front.map(round),source:b.source,
   checks:{
    door:connected(customer),work:b.stations.every(p=>segment(p,b.desk)),backRoom:connected(trace),
    sight:contact,closest:l.closest===b.owner,queue:waiting.length===4&&waiting.every(p=>segment(b.front,p)),
    rain:b.cover.length>0&&b.cover.every(([p,q])=>segment(p,q)),street:path,
    inward:path&&testPath(start,after),outward:returnTrip,
    detour:!spur||connected([...spur.path,b.front])},
   streetType:b.access?'frontal':b.link?.turn?'corner':b.link?'straight':'unconfigured',
   passenger:accessible.has(b.id)?'base':spur?.uid||null,
   path:directions.map(p=>p.map(round)),queue:waiting.map(p=>p.map(round)),roofCount:b.cover.length}
  rows.push(row)
 }
 const keys=Object.keys(rows[0].checks)
 function summary(rows){
  const good=Object.fromEntries(keys.map(k=>[k,rows.filter(v=>v.checks[k]).length]))
  const count=f=>rows.filter(f).length
  return {count:rows.length,...good,frontal:count(r=>r.streetType==='frontal'),
   straight:count(r=>r.streetType==='straight'),corner:count(r=>r.streetType==='corner'),
   assigned:count(r=>!!r.passenger),extra:count(r=>r.passenger&&r.passenger!=='base')}
 }
 report.summary={all:summary(rows),unnamed:summary(rows.filter(r=>!r.named)),
  byTemplate:Object.fromEntries([1,8,28,56,60].map(set=>[set,summary(rows.filter(r=>r.set===set))])),
  initiallyBlocked:l.actors.filter(a=>!free(a.x,a.y)).map(a=>a.uid),
  lodgingBlocked:l.actors.filter(a=>!free(...a.home)).map(a=>a.uid),
  unassigned:rows.filter(r=>!r.passenger).map(r=>r.id)}
 for(const k of keys)check(report.summary.all[k]===rows.length,'shop '+k)
 check(!report.summary.initiallyBlocked.length&&!report.summary.lodgingBlocked.length,'invalid home or spawn')
 if(!has('brief'))report.shops=rows
}
function simulate(kind){
 const l=world.create(),fps=kind==='distant'?16:20,dt=1/fps
 if(kind==='rush')l.reset(200)
 const stock=total(l),drivers=()=>l.actors.filter(a=>a.vehicle||a.cart)
 let sampled=0,worst=0,pairSeconds=0,shelter=0,queue=0,walkers=0,invalid=new Set(),asleep=new Set()
 const samples=[],parkEvents=[],cars=new Map()
 let initialPairs=0
 function inspect(h,rain){
  const parked=drivers().filter(a=>a.parked)
  for(const a of drivers()){
   const signature=JSON.stringify(a.parked||null)
   if(cars.has(a.uid)&&cars.get(a.uid)!==signature){
    parkEvents.push([Math.round(l.clock),a.uid,a.parked?'park':'collect',round(a.cartDistance??a.distance)])
    if(a.parked&&cars.get(a.uid)!=='null')invalid.add(a.uid+' parking drift')
   }
   cars.set(a.uid,signature)
  }
  let home=0,stationary=0,moving=0
  for(const a of l.actors){
   if(!free(a.x,a.y)||!Number.isFinite(a.x+a.y+a.angle))invalid.add(a.uid)
   if(distance([a.x,a.y],a.home)<.25)home++
   if(a.restWeight>.95)stationary++
   if(a.speed>.15)moving++
   if(a.sleep>.52)asleep.add(a.uid)
   if(a.restWeight>.03&&(a.cart||a.speed>.08||a.path.length||distance([a.x,a.y],a.home)>.28))invalid.add(a.uid+' seated travel')
  }
  if(kind==='rush'){
   let overlaps=0
   for(let i=0;i<l.near.length;i++){
    const a=l.near[i]
    for(let j=0;j<i;j++){
     const b=l.near[j]
     if((a.rank||b.rank)&&Math.hypot(a.x-b.x,a.y-b.y)<.38)overlaps++
    }
   }
   if(!sampled)initialPairs=overlaps
   sampled++;pairSeconds+=overlaps;worst=Math.max(worst,overlaps)
  }
  for(const b of l.shops)queue=Math.max(queue,b.queue.length)
  shelter=Math.max(shelter,l.info.sheltered)
  walkers=Math.max(walkers,moving)
  return {h:round(h),elapsed:Math.round(l.clock),rain,home,stationary,moving,parked:parked.length,
   sheltered:l.info.sheltered,visiting:l.actors.filter(a=>a.errand!=null).length,exchanges:l.info.errandVisits||0,
   blocked:l.info.blocked,noRoute:l.info.noRoute,sales:l.info.sales,deliveries:l.info.deliveries}
 }
 function run(seconds,hour,rain=false){
  for(let i=0;i<seconds*fps;i++){
   const h=typeof hour==='function'?hour(i/fps):hour
   l.tick(dt,sky,h,rain)
   if(kind==='rush'&&i===0)inspect(h,rain)
   if((i+1)%fps===0){
    const s=inspect(h,rain)
    if(!((i+1)%(fps*(kind==='day'?15:60)))||i===seconds*fps-1)samples.push(s)
   }
  }
 }
 if(kind==='day'){
  run(360,t=>(10+t/15)%24)
  check(asleep.size===l.actors.length,'overnight sleepers')
  run(40,10.01)
  check(drivers().length===2&&drivers().every(a=>a.cart&&!a.parked),'cart pickup')
 }else if(kind==='storm'){
  run(185,11);run(120,11,true)
  check(shelter>500,'storm cover')
  const save=JSON.parse(JSON.stringify(l.snapshot()))
  l.restore(save)
  run(75,11)
  check(drivers().every(a=>a.cart&&!a.parked),'collect after rain')
  run(350,23)
  check(!l.actors.some(a=>a.rank&&distance([a.x,a.y],a.home)>.25),'storm lodging')
 }else if(kind==='distant'){
  run(750,10.9)
  const actor=l.byId.get('R43375'),shop=l.byId.get('K409477-405029')
  const event=l.contacts?.(shop).find(t=>t.uid===actor.uid)
  report.north={role:actor.role,actor:actor.uid,target:shop.uid,metres:actor.errands?.[0]?.metres,sales:shop.biz.sales,event}
  check(!!event,'northern delivery')
 }else run(120,11)
 const row={kind,fps,people:l.actors.length,rainModel:'dry depth sampler; schedule/eaves only',
  queue,shelter,walkingPeak:walkers,asleep:asleep.size,invalid:[...invalid],stock:[stock,total(l)],
  noRoute:l.info.noRoute,blocked:l.info.blocked,replans:l.info.replans,failures:l.failures,
  extraVisits:l.info.errandVisits||0,returned:l.info.errandsBack||0,
  parked:l.info.parkings,retrieved:l.info.retrieved,earlyReturns:l.info.earlyReturns,
  parkEvents,samples}
 if(kind==='rush')Object.assign(row,{initialPairs,sampled,meanPairsUnder38cm:round(pairSeconds/sampled),worstPairsUnder38cm:worst})
 if(kind==='day')row.withoutSleep=l.actors.filter(a=>!asleep.has(a.uid)).map(a=>a.uid)
 report.scenarios.push(row)
 check(!invalid.size&&queue<=4&&total(l)===stock,kind+' invariant')
 if(kind!=='rush')check(l.info.noRoute===0,kind+' navigation')
}
audit()
for(const kind of ['day','storm','rush','distant'])if(has(kind)||has('all')&&(kind!=='distant'||!has('embedded')))simulate(kind)
const save=args.find(v=>v.startsWith('--save='))
if(save){
 const entry=save.slice(7)
 if(!/^[a-z0-9-]{2,48}$/.test(entry))throw Error('invalid local evidence key')
 const fs=require('node:fs'),p=require('node:path')
 const dir=p.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/district-cpu-v1')
 fs.mkdirSync(dir,{recursive:true})
 const target=p.join(dir,entry+'.json')
 report.utc=new Date().toISOString()
 report.inputs=Object.fromEntries(['district-audit.cjs','district-map.cjs'].map(file=>[file,
   require('node:crypto').createHash('sha256').update(fs.readFileSync(p.join(__dirname,file))).digest('hex')]))
 fs.writeFileSync(target,JSON.stringify(report),{flag:'wx'})
 console.log(target)
 console.log(JSON.stringify({...report.summary.all,issues:report.issues,simulation:report.simulation}))
}else console.log(JSON.stringify(report,null,has('brief')?2:0))
if(report.issues.length)process.exitCode=1
