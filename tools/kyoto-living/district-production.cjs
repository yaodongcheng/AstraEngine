// CPU-only audit of a trusted local page. Match the actual collision and
// market simulation, not the triangles, lighting or mesh deformation.
const assert=require('node:assert/strict'),path=require('node:path')
const map=require('./district-map.cjs')
const args=process.argv.slice(2),cycle=args.includes('--cycle'),day=cycle||args.includes('--day'),tea=args.includes('--tea')
const embedded=args.includes('--embedded'),all=args.includes('--all')
const file=args.find(s=>!s.startsWith('--'))||path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r23/京之町.html')
const W=map(file,embedded,{craftRows:true,workingStores:!embedded,sliding:args.includes('--sliding'),rites:args.includes('--rites')}),L=W.create()
const fps=day?10:12,seconds=tea?315:cycle?360:day?390:150
const extra=L.shops.filter(b=>b.production),sites=extra.map(b=>b.id),scope=new Set(sites)
const total=()=>L.shops.reduce((s,b)=>s+b.stock+b.reserve+b.sales,0)+L.actors.filter(a=>a.carry).length
const inventory=total(),seen=new Set(),jobs=new Set(),nights=new Set(),served=new Set(),inspected=new Set(),pairs=new Set()
const issues=[],failures=[],events=[],calls={},templates={},rows=[]
const first=L.byId.get('R22002'),destination=L.byId.get('K465792-276475').biz
const eye=[-53.3,-207.9,1.58],fmt=n=>Math.round(n*1000)/1000
if(args.includes('--alley')){
 const a=L.byId.get('R10064'),from=[23.267198566355276,-210.84921716398813]
 assert.equal(a.biz.id,'K396031-281455')
 assert(W.free(...from))
 Object.assign(a,{x:from[0],y:from[1],inside:null,arriveShop:null,state:'out',first:true})
 L.observer=true
 for(let i=0;i<1300&&!a.resting;i++)L.tick(.1,eye,20.2,false)
 console.log(JSON.stringify({uid:a.uid,shop:a.biz.id,from,home:a.home,clock:L.clock,
  atHome:a.resting,distance:Math.hypot(a.x-a.home[0],a.y-a.home[1]),firstError:L.failures.find(f=>f.uid===a.uid)}))
 assert(a.resting)
 assert(!L.failures.some(f=>f.uid===a.uid))
 process.exit(0)
}
if(args.includes('--counter')){
 // Pose recorded from the first failed R27 day, at a real till in the
 // resident's own rice shop. No inventory or transaction is injected.
 const a=L.byId.get('R45722'),b=a.biz,k=b.exchangeDesk
 assert.equal(b.id,'K415910-164094')
 assert.deepEqual(k.guest,[156.54144848338458,-1359.8556068984271])
 const [x,y]=k.guest
 Object.assign(a,{x,y,inside:b,arriveShop:b,state:'out',action:'采购',first:true})
 L.observer=true
 for(let i=0;i<510&&!a.resting;i++)L.tick(.1,eye,18.54,false)
 console.log(JSON.stringify({uid:a.uid,shop:b.id,from:k.guest,home:a.home,clock:L.clock,
  atHome:a.resting,distance:Math.hypot(a.x-a.home[0],a.y-a.home[1]),firstError:L.failures.find(f=>f.uid===a.uid)}))
 assert(a.resting)
 assert(!L.failures.some(f=>f.uid===a.uid))
 process.exit(0)
}
const paper=()=>JSON.parse(JSON.stringify(L.snapshot()))
const check=(ok,...data)=>{if(!ok&&issues.length<25)issues.push(data)}
const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
let routes=0,maxErr=0,minReach=Infinity,maxReach=0,maxFacing=0,save
assert.equal(L.owners.length,758)
assert.equal(extra.length,W.lots.workbenches.size)
assert(extra.length>150)
for(const a of L.actors)check(W.free(a.x,a.y)&&W.free(...a.home),'start/bed',a.uid)
for(const b of extra){
 const {worksite:w,exchangeDesk:k}=b
 if(!w||!k||!b.link){check(false,'fit',b.id);continue}
 const reach=d(w.spot,w.top)
 maxReach=Math.max(maxReach,reach);minReach=Math.min(minReach,reach)
 const key=b.set+'/'+b.type
 templates[key]=(templates[key]||0)+1
 rows.push([b.id,b.owner.name,b.type,b.set,b.production.model,...w.spot.map(fmt),fmt(w.yaw),fmt(reach)])
 check(b.production.kind===w.kind&&reach<.58&&reach>.38,'station',b.id,reach)
 check(d(k.host,k.guest)<1.31&&d(k.host,k.guest)>1.2&&Math.abs(k.anchor[2]-b.floorZ-.799*b.s)<.001,'counter',b.id)
 const chains=[b.approach,[b.home,b.stations[1],w.spot,k.host,b.stations[2],b.home],
  [b.desk,w.spot,b.home],...b.queuePoints.map(p=>[p,b.front])]
 for(const points of chains){
  for(const group of [points,points.slice().reverse()]){
   for(let i=1;i<group.length;i++){
    const [x,y]=group[i-1],p=group[i]
    if(d([x,y],p)<.02)continue
    const route=L.route({x,y},p,false)
    routes++
    check(route.length&&d(route.at(-1),p)<.001,'route',b.id,[x,y],p)
   }
  }
 }
}
const idle=new Int32Array(new SharedArrayBuffer(4))
const hourly=[],doorEvents=[],slept=new Set(),unsafe=new Set(),prevDoor=new Map()
const residents={},blockedBy=[]
if(cycle){
 let blocks=0
 Object.defineProperty(L.info,'blocked',{enumerable:true,get:()=>blocks,set:v=>{
  if(v>blocks){
   const a=L.actors.find(m=>m.stuck>2.4&&!m.path.length&&m.wait===.4)
   if(a)blockedBy.push([fmt(L.clock),a.uid,a.action,fmt(a.x),fmt(a.y)])
  }
  blocks=v
 }})
}
let maxDecisions=0
L.observer=!tea
if(tea)L.trail=first
let prev=''
for(let n=0;n<fps*seconds;n++){
 const h=day?(5.25+n/(15*fps))%24:10.9
 L.tick(1/fps,tea?[first.x-2,first.y,1.72]:eye,h,false)
 if(cycle){
  maxDecisions=Math.max(maxDecisions,L.info.decisions)
  for(const b of L.shutters||[]){
   const s=b.shutter
   if(s.phase!==prevDoor.get(b.id)){
    doorEvents.push([fmt(L.clock),fmt(h),b.id,s.phase,s.opening,s.closing,s.safety])
    prevDoor.set(b.id,s.phase)
   }
  }
  if(n<fps*42)for(const uid of ['R21024','R21010']){
   const a=L.byId.get(uid),b=a.biz
   if(!b.shutter)continue
   const u=((a.x-b.x)*b.c-(a.y-b.y)*b.v)/b.s,v=(-(a.x-b.x)*b.v-(a.y-b.y)*b.c)/b.s
   const row=residents[uid]??={home:b.id,minOutside:100}
   if(b.shutter.open<.999&&a.arriveShop===b)row.minOutside=Math.min(row.minOutside,fmt(v))
   if(Math.abs(u-b.entry)<1&&v<7.2){
    row.approach??=fmt(L.clock)
    if(v<4.57&&v>4.18){
     row.cross??=fmt(L.clock)
     check(b.shutter.open===1,'early crossing',uid,v,b.shutter.open)
    }
   }
   if(a.inside===b)row.inside??=fmt(L.clock)
   if(b.shutter.opening)row.opened??=fmt(L.clock)
   row.last=a.action
  }
  if(!(n%fps)){
   let count=0
   for(const a of L.actors){
    if(a.sleep>.5){slept.add(a.uid);count++}
    if(!W.free(a.x,a.y))unsafe.add(a.uid)
   }
   if(!(n%(fps*15)))hourly.push([fmt(h),L.info.open,count,L.info.sales,L.info.deliveries,L.info.blocked,L.info.noRoute])
  }
 }
 if(n&&!(n%(fps*25)))Atomics.wait(idle,0,0,110)
 if(n%fps===0)assert.equal(total(),inventory)
 if(tea){
  const summary=[first.action,destination.holdUid,destination.reserve,destination.sales,first.cargo,first.haul?.to].join('/')
  if(summary!==prev){prev=summary;events.push([fmt(L.clock),fmt(first.x),fmt(first.y),summary])}
 }
 for(const f of L.failures)if(!seen.has(f)){
  seen.add(f);failures.push(f)
  check(!scope.has(f.uid)&&!scope.has(f.shop),'no route',f)
 }
 for(const b of extra){
  const a=b.owner
  if(a.resting)nights.add(a.uid)
  if(a.station||a.inspection){
   const w=a.station||a.inspection
   const target=a.station?b.worksite.spot:b.exchangeDesk.host
   const pos=a.station?w.top:w.anchor,err=d([a.x,a.y],target)
   const diff=Math.atan2(pos[1]-a.y,pos[0]-a.x)-a.angle
   const swing=Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))
   maxErr=Math.max(maxErr,err);maxFacing=Math.max(maxFacing,swing)
   check(!a.exchange&&!a.standingFor&&!a.path.length&&a.speed<.041&&err<.086&&swing<.046,'pose',a.uid,err,swing)
   if(a.inspection){
    inspected.add(b.id);check(w.item===b.showItem(),'receipt',b.id)
   }else{
    if(!jobs.has(b.id))calls[b.id]=fmt(L.clock)
    jobs.add(b.id)
   }
  }
  if(a.exchange&&a.exchange.committed&&!pairs.has(a.exchange.id)){
   const peer=L.byId.get(a.exchange.peer)
   check(peer.exchange?.id===a.exchange.id&&!a.station&&!a.inspection&&peer.inside===b,'pair',a.uid)
   pairs.add(a.exchange.id);served.add(b.id)
  }
 }
 if(!day&&n===fps*26)save=paper()
}
const report={...W.info,seconds,fps,day,tea,people:L.actors.length,owners:L.owners.length,inventory,total:total(),
 extra:extra.length,allSites:L.shops.filter(b=>b.worksite).length,desks:L.shops.filter(b=>b.exchangeDesk).length,
 templates,routes,startWork:jobs.size,rested:nights.size,checked:inspected.size,delivered:pairs.size,served:served.size,
 maxErr:fmt(maxErr),minReach:fmt(minReach),maxReach:fmt(maxReach),maxFacing:fmt(maxFacing),blocked:L.info.blocked,
 noRoute:L.info.noRoute,failures,missed:sites.filter(id=>!jobs.has(id)),noRest:day?sites.filter(id=>!nights.has(id)):[],
 first:Object.fromEntries(['K226769-318305','K394682-278908','K402678-281493'].map(id=>[id,calls[id]])),events,issues}
if(tea)check(events.some(row=>row[3].includes('/茶叶/')),'no tea pickup')
if(cycle){
 const info=['sales','deliveries','deskDeals','directDeals','crossings','marketEntries','marketExits','freightPickup','freightDelivered','homeVisits','strolls','lodgings','watchCalls','inspections','chants','salutes']
 Object.assign(report,{cycle,hourly,maxDecisions,doorEvents,residents,blockedBy,unsafe:[...unsafe],slept:slept.size,stats:Object.fromEntries(info.map(k=>[k,L.info[k]]))})
 check(maxDecisions<=6,'decision budget',maxDecisions)
 check(!unsafe.size,'static overlap',[...unsafe])
 for(const b of L.shutters||[])check(b.shutter.opening>0&&b.shutter.closing>0,'door cycle',b.id)
 const save=paper()
 const clock=L.clock
 L.restore(save)
 check(L.clock===clock&&L.actors.length===save.actors.length&&total()===inventory,'restore')
 for(let n=0;n<fps*3;n++)L.tick(1/fps,eye,5.25+n/(15*fps),false)
 report.resumed=fmt(L.clock)
 check(total()===inventory,'inventory after restore')
}
if(day)check(nights.size===sites.length,'overnight')
if(save){
 const held=save.actors.filter(a=>a.haul?.held)
 L.restore(save);L.observer=true
 for(const a of held)check(L.byId.get(a.haul.held).biz.holdUid===a.uid,'reservation',a.uid)
 report.claims=held.length
 for(let n=0;n<fps*3;n++)L.tick(1/fps,eye,10.9,false)
 const candidate=extra.find(b=>b.owner.station&&b.type.endsWith('米铺'))
 assert(candidate)
 const a=candidate.owner
 L.observer=false
 const front=[...candidate.at(candidate.entry,3.8),1.62]
 L.tick(1/fps,front,10.9,false)
 check(L.closest===a&&!a.assignment&&!a.station,'contact',candidate.id)
 L.observer=true
 L.fire=candidate.front
 L.tick(1/fps,front,10.9,false)
 check(a.state==='alarm'&&!a.station&&!a.assignment,'fire',candidate.id)
 report.interrupted=a.uid
 assert.throws(()=>L.restore({...save,craftRows:0}),/布局/)
}
check(inventory===report.total,'stock')
check(jobs.size===extra.length,'working',jobs.size)
console.log(JSON.stringify(all?{...report,rows,calls,servedAt:[...served],acceptedAt:[...inspected]}:report))
assert.equal(issues.length,0)
