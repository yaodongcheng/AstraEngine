// CPU weather replay. Only the rain flag changes. depthAt comes from the
// trusted page's own painted ground, not from synthetic circles or masks.
const path=require('node:path'),assert=require('node:assert/strict')
const args=process.argv.slice(2),file=args.find(x=>!x.startsWith('--'))||
 path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r34/京之町.html')
const opts={bedDepth:true,showers:!args.includes('--baseline'),yoke:args.includes('--yoke'),craftRows:args.includes('--craftRows'),
 sliding:args.includes('--sliding'),rites:args.includes('--rites')}
const W=require('./district-map.cjs')(file,args.includes('--embedded'),opts),L=W.create()
const fps=Number(args.find(x=>x.startsWith('--hz='))?.slice(5)||12),dt=1/fps,dry=args.includes('--dry')
const bridge=args.includes('--bridge'),eye=bridge?[527,-198,1.6]:[-10,-198,1.56]
const focus=args.find(s=>s.startsWith('--uid='))?.slice(6)
const seconds=Number(args.find(s=>s.startsWith('--seconds='))?.slice(10)||135)
const start=Number(args.find(s=>s.startsWith('--start='))?.slice(8)||22),end=Number(args.find(s=>s.startsWith('--end='))?.slice(6)||79)
const round=x=>Math.round(x*1000)/1000
const stock=()=>L.shops.reduce((s,b)=>s+b.stock+b.reserve+b.sales,0)+L.actors.filter(a=>a.carry).length
const initial=stock(),issues=[],errors=new Set(),series=[],samples=[],steps=[],chat=[],changes=[],dryJobs=new Map(),regained=new Set()
const roster=new Set(),crossing=new Set(),bypasses=new Set(),under=new Set(),talked=new Set(),stages=new Map()
const check=(v,...msg)=>{if(!v&&issues.length<14)issues.push([round(L.clock),...msg])}
const report={...W.info,fps,seconds,start,end,dry,bridge,eye,focus,initial,issues}
if(args.includes('--waypoints')){
 // Two genuine approach segments and the raised Shijo bridge. Integrate
 // with a finer spacing than route planning uses, including the old route.
 const cases=[[[29.7788,-199.68],[29.7788,-192.5964]],
  [[-11.3197107623,-200.275230601],[-6.4176,-203.0136]],[[502,-198.7],[523,-198.7]]]
 const probes=[]
 for(const [from,to] of cases)for(const rain of [false,true]){
  const [x,y]=from
  const path=L.route({x,y},to,rain)
  assert.deepEqual(path.at(-1),to)
  let dist=0,weight=0,mm=0,raised=0,p=from
  for(const q of path){
   const d=Math.hypot(p[0]-q[0],p[1]-q[1]),n=Math.ceil(d/.025)
   dist+=d
   for(let i=0;i<n;i++){
    const t=(i+.5)/n,u=p[0]+(q[0]-p[0])*t,v=p[1]+(q[1]-p[1])*t
    const h=W.depthAt(u,v)
    check(W.free(u,v),'obstructed',u,v)
    if(W.deck(u,v)>0)raised+=d/n
    else{weight+=h*d/n;mm=Math.max(mm,h*1000)}
   }
   p=q
  }
  probes.push({rain,from,to,path,meters:round(dist),depthMmMeters:round(weight*1000),maxMm:round(mm),raised:round(raised)})
 }
 console.log(JSON.stringify({...report,probes}))
 assert.deepEqual(issues,[])
 process.exit(0)
}
const idle=new Int32Array(new SharedArrayBuffer(4))
const pair=['R10001','R10003']
let distance=0,exposure=0,deep=0,over=0,passed=0,decision=0,cp,paused=0,occupancy=0,talkSave
const crossingRows={}
const last=new Map()
L.observer=true
if(focus)L.trail=L.byId.get(focus)
for(let i=0;i<seconds*fps;i++){
 if(i&&!(i%(fps*25)))Atomics.wait(idle,0,0,125)
 const t=i/fps,rain=!dry&&t>=start&&t<end
 if(t===start)for(const a of L.actors)if(a.rank&&a.destination&&!a.transaction&&!a.inside)dryJobs.set(a.uid,a.destination.id)
 const pos=focus?[L.trail.x,L.trail.y,1.56]:eye
 L.tick(dt,pos,10.9,rain)
 if(t===55)cp=JSON.stringify(L.snapshot())
 decision=Math.max(decision,L.info.decisions)
 for(const failure of L.failures)errors.add(failure)
 if(i%fps===0){
  check(stock()===initial,'stock')
  const all=L.shops.flatMap(b=>b.queue),roof=L.shops.flatMap(b=>b.shelter.filter(Boolean))
  check(all.length===new Set(all).size&&roof.length===new Set(roof).size,'duplicate')
  if(!(t%10)||[21,22,78,79,134].includes(t))series.push([t,L.info.sheltered,roof.length,all.length,L.info.waiting,L.info.crossings,L.info.blocked,L.info.noRoute])
  if(t>=end)for(const [id,shop] of dryJobs)if(L.byId.get(id)?.destination?.id===shop)regained.add(id)
 }
 for(const a of L.near){
  if(!a.rank)continue
  const prev=last.get(a.uid)
  if((pair.includes(a.uid)||focus===a.uid)&&stages.get(a.uid)!==a.activity){
   stages.set(a.uid,a.activity)
   changes.push([round(t),a.uid,a.activity,round(a.x),round(a.y),a.shelter?.id])
  }
  if(t>=start&&t<end&&Math.abs(a.x-eye[0])<55&&Math.abs(a.y-eye[1])<14){
   const span=W.deck(a.x,a.y)>0
   roster.add(a.uid)
   if(span){
    crossing.add(a.uid)
    occupancy+=dt
    const row=crossingRows[a.uid]??={start:round(t),x:round(a.x),stops:0}
    row.end=round(t);row.endX=round(a.x)
    if(a.speed<.08){paused+=dt;row.stops++}
   }
   if(a.underCover)under.add(a.uid)
   if(a.activity==='交谈'&&a.shelter&&!talked.has(a.uid)){
    talked.add(a.uid)
    if(pair.includes(a.uid))talkSave??=JSON.stringify(L.snapshot())
    chat.push([round(t),a.uid,a.partner,a.shelter.id,round(a.x),round(a.y)])
   }
   if(a.detour&&!bypasses.has(a.detour)&&samples.length<20){
    bypasses.add(a.detour);samples.push([round(t),a.uid,a.detour])
   }
   if(prev?.i===i-1&&a.speed>.08&&!a.inside){
    const d=Math.hypot(a.x-prev.x,a.y-prev.y)
    const wet=W.depthAt((a.x+prev.x)/2,(a.y+prev.y)/2)
    if(span){passed+=d;over+=wet*d}
    else{
     distance+=d;exposure+=d*wet
     if(wet>.015)deep+=d
    }
   }
  }
  last.set(a.uid,{x:a.x,y:a.y,i})
 }
}
const stats=['crossings','blocked','noRoute','sales','deliveries','eaveTalks','waterTurns','rainReturns','rainOrders','rainReleased','bridgeContinuations']
Object.assign(report,{decision,roster:roster.size,under:under.size,crossing:crossing.size,initialJobs:dryJobs.size,
 regained:regained.size,roadMeters:round(distance),meanMm:round(exposure*1000/distance),over15m:round(deep),over15fraction:round(deep/distance),
 deckMeters:round(passed),underDeckMm:round(over*1000/passed),stats:Object.fromEntries(stats.map(k=>[k,L.info[k]])),series,chat,
 changes,samples,crossingRows,occupancy:round(occupancy),paused:round(paused),stock:stock(),failures:[...errors].slice(0,4)})
if(cp){
 const save=JSON.parse(cp)
 L.restore(save);L.observer=true
 check(stock()===initial,'restore')
 for(let i=0;i<fps*3;i++)L.tick(dt,eye,10.9,!dry)
 check(stock()===initial,'resume')
 report.restored=round(L.clock)
}
if(talkSave&&args.includes('--restore')){
 const saved=JSON.parse(talkSave)
 L.restore(saved);L.observer=true
 const who=()=>pair.map(id=>L.byId.get(id))
 for(let n=0;n<fps;n++)L.tick(dt,eye,10.9,true)
 const [a,b]=who(),m=L.social(a)
 check(a.partner===b.uid&&b.partner===a.uid&&a.activity==='交谈'&&b.activity==='交谈'&&m?.phase==='交谈','restored pair')
 report.dialogue=m?.dialogue
 const bad=JSON.parse(talkSave)
 const order=bad.actors.find(q=>q.rainOrder)
 if(order){order.rainOrder='missing';assert.throws(()=>L.restore(bad),/雨中行程/)}
 L.fire=[a.x,a.y+1];L.tick(dt,eye,10.9,true)
 check(!a.shelter&&!b.shelter&&a.chatUntil<=L.clock&&b.chatUntil<=L.clock,'interrupted pair')
 check(stock()===initial,'stock after alarm')
}
console.log(JSON.stringify(report))
assert.deepEqual(issues,[])
