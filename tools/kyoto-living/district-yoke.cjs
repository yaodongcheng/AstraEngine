// Trusted local scene, CPU simulation and static occupancy only.
const path=require('node:path'),assert=require('node:assert/strict')
const args=process.argv.slice(2),file=args.find(x=>!x.startsWith('--'))||path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r32/京之町.html')
const opts={yoke:true,craftRows:args.includes('--craftRows'),sliding:args.includes('--sliding'),rites:args.includes('--rites')}
const W=require('./district-map.cjs')(file,args.includes('--embedded'),opts),L=W.create()
const fps=Number(args.find(x=>x.startsWith('--hz='))?.slice(5)||12),dt=1/fps
const day=args.includes('--day'),freight=args.includes('--freight')
const seconds=+(args.find(x=>x.startsWith('--seconds='))?.slice(10)|| (day?360:freight?480:115))
const focus=args.find(s=>s.startsWith('--uid='))?.slice(6)||'R10020'
const total=()=>L.shops.reduce((s,b)=>s+b.stock+b.reserve+b.sales,0)+L.actors.filter(a=>a.carry).length
const start=total(),marks=[],all=[],issues=[],blocked=[],seen=new Set(),rows=new Map(),anchors=new Map(),previous=new Map()
const check=(v,...m)=>{if(!v&&issues.length<20)issues.push([round(L.clock),...m])}
const round=v=>Math.round(v*1000)/1000
const snap=()=>JSON.stringify(L.snapshot()),states={}
const actor=()=>L.byId.get(focus)
assert.equal(L.porters.length,11)
assert(!L.byId.get('R21030').yoke)
const report={...W.info,fps,seconds,day,focus,inventory:start,actors:L.actors.length,marks,issues}
if(args.includes('--sites')){
 // Independent close sampling of the runtime's first free position,
 // including nominal access paths. No actor is displaced in this pass.
 const shops=new Set(L.porters.flatMap(a=>a.roadBook?[...a.roadBook.sites.values()].map(t=>t.b):a.street))
 const places=[],width=Math.max(...L.porters.map(a=>a.width))
 function segment(x,y,p,q){
  const dx=q[0]-p[0],dy=q[1]-p[1]
  const t=Math.max(0,Math.min(1,((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy||1)))
  return Math.hypot(x-p[0]-dx*t,y-p[1]-dy*t)
 }
 for(const b of shops){
  const k=L.yokePlace(b)
  if(!k){check(false,'missing',b.id);continue}
  const c=Math.cos(k.angle),s=Math.sin(k.angle)
  let entry=Infinity,queue=Infinity,cover=Infinity,door=Infinity,free=true
  const nearby=L.shops.filter(q=>Math.hypot(q.front[0]-k.x,q.front[1]-k.y)<10)
  for(let i=0;i<=16;i++)for(let j=0;j<=34;j++){
   const u=-.24+.99*i/16,v=-1.34+2.21*j/34
   const x=k.x+width*(s*u+c*v),y=k.y+width*(-c*u+s*v)
   if(!W.free(x,y))free=false
   for(const n of nearby){
    const paths=n.approach||[n.front,n.door,n.counter]
    door=Math.min(door,Math.hypot(x-n.door[0],y-n.door[1]))
    for(let m=1;m<paths.length;m++)entry=Math.min(entry,segment(x,y,paths[m-1],paths[m]))
    for(const p of n.queuePoints)queue=Math.min(queue,segment(x,y,p,n.front))
    for(const [p,q] of n.cover)cover=Math.min(cover,segment(x,y,p,q))
   }
  }
  const route=L.route(k,b.queuePoints[0],false)
  const arrival=L.route({x:b.front[0],y:b.front[1]},[k.x,k.y],false)
  const row=[b.id,k.side,k.row,...[entry,queue,cover,door].map(round),free,route.length,arrival.length]
  places.push(row)
  check(free&&route.length&&arrival.length&&entry>.48&&queue>.48&&cover>.48&&door>1,'site',row)
 }
 const minimum=[3,4,5,6].map(i=>Math.min(...places.map(r=>r[i])))
 const origin={...L.byId.get('R10046'),x:-7.236740752269064,y:-205.63720623683133}
 const streetExit=L.route(origin,[69.72000000000003,-199.42],false)
 check(streetExit.length>0,'R10046 egress')
 console.log(JSON.stringify({...report,sites:shops.size,sampled:places.length,width,minimum,
  streetExit,places:args.includes('--all')?places:undefined}))
 assert.deepEqual(issues,[])
 process.exit(0)
}
const tick=(h=10.9,rain=false)=>{
 const a=L.trail=actor()
 L.tick(dt,[a.x,a.y,1.56],h,rain)
}
const idle=new Int32Array(new SharedArrayBuffer(4))
let maxDecisions=0,maxTravel=0,minDoor=Infinity,minQueue=Infinity
for(let frame=0;frame<seconds*fps;frame++){
 if(frame&&!(frame%(25*fps)))Atomics.wait(idle,0,0,110)
 const h=day?(5.25+frame/(15*fps))%24:10.9
 tick(h)
 maxDecisions=Math.max(maxDecisions,L.info.decisions)
 if(!(frame%fps))check(total()===start,'stock')
 for(const f of L.failures)if(!seen.has(f)){seen.add(f);blocked.push(f)}
 for(const a of L.porters){
  const k=a.yoke,b=L.byId.get(k.site)?.biz
  const at=rows.get(a.uid)||{lower:0,raise:0,parked:0,give:0,take:0,carry:0,loaded:0}
  rows.set(a.uid,at)
  const old=previous.get(a.uid)
  if(old)maxTravel=Math.max(maxTravel,Math.hypot(a.x-old.x,a.y-old.y))
  check(W.free(a.x,a.y),'feet',a.uid,a.x,a.y)
  check(k.loaded===(k.phase==='parked'?false:!!a.carry),'ownership',a.uid,k.phase)
  if(k.phase!=='parked')check((a.cargo||null)===k.item,'item',a.uid,k.item,a.cargo)
  if(a.exchange||a.transaction||a.destination)check(k.phase==='parked'&&(!a.destination||a.destination.id===k.site),'unattended',a.uid,k,a.action)
  if(k.phase==='lower'||k.phase==='raise'){
   check(!a.path.length&&!a.transaction&&!a.exchange&&!a.inside&&!a.speed&&!a.strength&&
     Math.hypot(a.x-k.x,a.y-k.y)<.015&&Math.abs(a.angle-k.angle)<.015,'not settled',a.uid,k,a.inside?.id,a.action)
   if(!day&&a.uid===focus&&k.elapsed>.8)states[k.phase]??=snap()
  }
  if(!day&&a.uid===focus&&a.exchange)states[a.exchange.committed?'after':'before']??=snap()
  if(b&&k.phase!=='carry'&&!anchors.has(b.id+':'+k.side+':'+k.row)){
   anchors.set(b.id+':'+k.side+':'+k.row,k)
   const c=Math.cos(k.angle),s=Math.sin(k.angle)
   for(let u=-.24;u<=.75;u+=.065)for(let v=-1.34;v<=.87;v+=.065){
    const x=k.x+a.width*(s*u+c*v),y=k.y+a.width*(-c*u+s*v)
    check(W.free(x,y),'rack',a.uid,b.id,x,y)
    minDoor=Math.min(minDoor,Math.hypot(x-b.door[0],y-b.door[1]))
    for(const p of b.queuePoints)minQueue=Math.min(minQueue,Math.hypot(x-p[0],y-p[1]))
   }
  }
  const committed=!!a.exchange?.committed
  if(old?.phase!==k.phase){
   at[k.phase]++
   if(k.phase==='raise'&&k.loaded)at.loaded++
  }
  if(committed&&!old?.committed){
   if(a.exchange.kind==='送货')at.give++
   if(a.exchange.kind==='取货')at.take++
  }
  const key=[k.phase,k.site,a.action,a.transaction,a.exchange?.committed,a.cargo].join('/')
  if(key!==old?.key){
   const row=[round(L.clock),a.uid,key,round(a.x),round(a.y)]
   if(a.uid===focus)marks.push(row)
   if(a.exchange||k.phase==='lower'||k.phase==='raise')all.push(row)
  }
  previous.set(a.uid,{x:a.x,y:a.y,key,phase:k.phase,committed})
 }
}
Object.assign(report,{maxDecisions,maxTravel:round(maxTravel),anchors:anchors.size,minDoor:round(minDoor),minQueue:round(minQueue),
 drops:L.info.yokeDrops,lifts:L.info.yokeLifts,waits:L.info.yokeWaits,blocked:L.info.blocked,noRoute:L.info.noRoute,failures:blocked.slice(0,4),
 stats:Object.fromEntries(rows),total:total()})
if(args.includes('--all'))report.all=all
check(maxDecisions<=6&&total()===start,'budget or stock')
const end=JSON.parse(snap())
L.restore(end)
check(total()===start,'restore')
if(!day&&focus==='R10020'){
 for(const name of ['lower','before','after','raise']){
  if(!states[name]){check(false,'missing',name);continue}
  L.restore(JSON.parse(states[name]))
  const a=actor(),x=a.exchanges||0,phase=a.yoke.phase
  tick()
  check(a.yoke.phase===phase,'restore phase',name)
  for(let n=0;n<fps*4;n++)tick()
  check(total()===start&&((a.exchanges||0)-x===(name==='before'?1:0)),'duplicate',name,x,a.exchanges)
  const bad=JSON.parse(states[name])
  bad.actors.find(row=>row.uid===focus).yoke.x+=6
  assert.throws(()=>L.restore(bad),/卸担/)
  L.restore(JSON.parse(states[name]))
  const person=actor(),cargo=person.cargo
  L.fire=[person.x+1,person.y]
  tick()
  check(person.cargo===cargo&&!person.yoke.goal&&!person.exchange&&total()===start,'fire',name)
  L.restore(JSON.parse(states[name]))
  tick(10.9,true)
  check(!actor().yoke.goal&&!actor().exchange&&total()===start,'rain',name)
 }
 assert.throws(()=>L.restore({...end,yoke:false}),/卸担/)
 report.restored=Object.keys(states)
}
console.log(JSON.stringify(report))
assert.deepEqual(issues,[])
