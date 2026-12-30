// Trusted local R21 HTML + unchanged r3 Chrome crossing trace. No DOM or GPU.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const args=process.argv.slice(2)
const world=require('./district-map.cjs')(args.find(v=>!v.startsWith('--'))||path.join(root,'r3/京之町.html'),args.includes('--embedded'))
const traceFile=path.join(root,'r3/cross/1920-all-cross.json')
const trace=JSON.parse(fs.readFileSync(traceFile,'utf8')),F=trace.frames
const round=n=>Math.round(n*1000)/1000
const summary=values=>{
 const v=[...values].sort((a,b)=>a-b)
 return {min:round(v[0]),mean:round(v.reduce((s,x)=>s+x,0)/v.length),p95:round(v[Math.floor(.95*v.length)]),max:round(v.at(-1))}
}
const report={...world.info,trace:{traceFile,sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(traceFile)).digest('hex'),frames:F.length,
 seconds:round(F.reduce((s,f)=>s+f.dt,0)/1000),lastVisible:round(F.filter(f=>f.visible).at(-1).dist),lastLocal:round(F.filter(f=>f.local).at(-1).dist),end:round(F.at(-1).dist)},
 scope:'Node. 2D collision only. Camera cone means a person within 62m and 36 degrees to either side of yaw, no wall, elevation or rendering test. Local is within 132 m, including those behind. No GPU acceptance.'}
function crossing(l,rain){
 const bins=new Map(),metrics=[],tail=[],empty={local:0,cone:0,close:0},gaps={...empty},seen=new Set()
 for(let k=0;k<220;k++)l.tick(1/60,trace.eye,10.9,rain)
 let last=0
 for(const f of F){
  l.tick(f.dt/1000,[f.x,f.y,f.z],10.9,rain)
  metrics.push(l.info.aiMs)
  if(f.dist<700)continue
  const key=Math.floor(f.dist/40)*40
  if(!bins.has(key))bins.set(key,[])
  const row={local:l.near.length,cone:0,close:0}
  for(const a of l.near){
   const dx=a.x-f.x,dy=a.y-f.y,d=Math.hypot(dx,dy)
   if(d<20)row.close++
   if(d<62&&dx*Math.cos(f.yaw)+dy*Math.sin(f.yaw)>d*.809017){
    row.cone++;seen.add(a.uid)
   }
  }
  for(const key in gaps){
   empty[key]=row[key]?0:empty[key]+Math.min(.2,f.dist-last)
   gaps[key]=Math.max(gaps[key],empty[key])
  }
  last=f.dist
  bins.get(key).push(row)
  tail.push(row)
 }
 const counts=rows=>Object.fromEntries(Object.keys(gaps).map(k=>[k,summary(rows.map(v=>v[k]))]))
 return {rain,total:l.actors.length,ai:summary(metrics),noRoute:l.info.noRoute,blocked:l.info.blocked,siteVisits:l.info.siteVisits,returnVisits:l.info.returnVisits,
  tail:counts(tail),gapMetres:Object.fromEntries(Object.entries(gaps).map(([k,v])=>[k,round(v)])),seen:[...seen],byDistance:[...bins].map(([m,rows])=>[m,counts(rows)]),failures:l.failures.slice()}
}
function routes(l){
 const rows=[]
 for(const [name,raw] of world.network.paths.slice(0,20)){
  const p=raw.map(([x,y])=>[x-211,260-y])
  let length=0,empty=0,maxGap=0,firstGap=0,n=0,near=0
  for(let i=1;i<p.length;i++){
   const [x,y]=p[i-1],dx=p[i][0]-x,dy=p[i][1]-y,d=Math.hypot(dx,dy)
   for(let j=0;j<d;j+=8){
    n++;const u=x+dx*j/d,v=y+dy*j/d
    if(l.actors.some(a=>a.rank&&!a.inside&&!a.resting&&(a.x-u)**2+(a.y-v)**2<65**2)){near++;empty=0}
    else{
     empty+=Math.min(8,d-j)
     if(empty>maxGap){maxGap=empty;firstGap=length+j+Math.min(8,d-j)-empty}
    }
   }
   length+=d
  }
  rows.push({name,m:round(length),outdoors65m:round(near/n),gap:round(maxGap),from:round(firstGap)})
 }
 return rows
}
function contracts(){
 const flags=world.network
 const sim=world.create(),people=sim.actors.length
 assert.equal(sim.unlinked.length,0)
 assert.equal(new Set(sim.actors.map(a=>a.uid)).size,people)
 assert.equal(sim.owners.length,758)
 assert.equal(people,1364+sim.departures.length)
 const same=sim.actors.slice(0,1364).map(a=>[a.uid,a.name,a.home,a.x,a.y])
 for(const a of sim.actors.filter(a=>a.journey)){
  assert.ok(world.free(...a.home)&&world.free(a.x,a.y),a.uid)
  assert.ok(!sim.actors.some(o=>o!==a&&o.biz===a.biz&&Math.hypot(a.home[0]-o.home[0],a.home[1]-o.home[1])<.55),a.uid)
 }
 const pressure=[]
 for(const n of [0,1,8,20,30,50,78,100,150,200]){
  sim.reset(n)
  assert.equal(sim.actors.length,n)
  assert.equal(sim.actors.filter(a=>a.journey).length,0)
  pressure.push(n)
 }
 flags.legacy872=true
 const first=world.create()
 delete flags.legacy872
 flags.legacy1364=true
 const prior=world.create()
 delete flags.legacy1364
 assert.equal(prior.actors.length,1364)
 assert.deepEqual(same,prior.actors.map(a=>[a.uid,a.name,a.home,a.x,a.y]))
 const old=prior.snapshot()
 delete old.travel
 sim.restore(JSON.parse(JSON.stringify(old)))
 assert.equal(sim.actors.length,1364)
 sim.reset()
 assert.equal(sim.actors.length,people)
 const a=sim.byId.get('R60003'),eye=[a.x+1.9,a.y,1.61]
 sim.tick(.02,eye,10.9,false)
 const {streetEncounter}=require('./passers.js')
 const meet=streetEncounter(sim,()=>true)
 assert.ok(meet.begin(a,eye,Math.PI))
 const dialogue=sim.chat.text
 sim.tick(.02,eye,10.9,false)
 assert.equal(a.activity,'应答')
 assert.equal(meet.ask('road'),a.biz)
 meet.end()
 const visits=[]
 for(let k=0;k<1300;k++){
  sim.tick(1/30,[899,-121,1.61],10.9,false)
  for(const p of sim.near)if(p.activity==='参拜'&&!visits.some(v=>v.uid===p.uid))
    visits.push({uid:p.uid,name:p.name,time:round(sim.clock),seconds:round(p.wait),position:[p.x,p.y],site:p.journey.site})
 }
 assert.ok(visits.some(v=>v.uid===a.uid))
 assert.ok(a.homeward)
 const good=JSON.parse(JSON.stringify(sim.snapshot()))
 const bad=structuredClone(good);bad.actors.find(o=>o.uid===a.uid).stage=-1
 assert.throws(()=>sim.restore(bad))
 sim.restore(good)
 assert.equal(sim.byId.get(a.uid).siteVisits,a.siteVisits)
 return {people,travel:sim.departures.length,journeys:sim.journeys.length,visits,dialogue,legacy:prior.actors.length,first:first.actors.length,pressure}
}
if(args.includes('--contracts'))console.log(report.contracts=contracts())

const l=world.create()
if(!args.includes('--dayOnly')&&!args.includes('--contracts')){
 l.reset(null,'life',false)
 report.previousRoutes=routes(l)
 if(!args.includes('--skipPrior'))report.previous=crossing(l,false)
 l.reset()
 report.startRoutes=routes(l)
 report.current=crossing(l,false)
 report.endRoutes=routes(l)
 if(args.includes('--rain')){l.reset();report.wet=crossing(l,true)}
}
if(args.includes('--day')||args.includes('--dayOnly')){
 l.reset()
 const day=[],all=new Set(),sites=new Set(),camps=[],failures=[]
 const hz=20
 for(let tick=0;tick<=360*hz;tick++){
  const hour=(10.9+tick/(hz*15))%24
  l.tick(1/hz,[899,-145,1.61],hour,false)
  if(tick===Math.round(15*(24-10.9)*hz)){
   failures.push(...l.failures)
   const save=JSON.parse(JSON.stringify(l.snapshot()))
   const old=JSON.stringify(save.actors.filter(a=>+a.uid.slice(1)>=60000&&a.uid.startsWith('R')).map(a=>[a.uid,a.stage,a.homeward,a.camp,a.x,a.y,a.restPhase]))
   l.restore(save)
   assert.equal(old,JSON.stringify(l.actors.filter(a=>a.journey).map(a=>[a.uid,a.stage,a.homeward,a.camp,a.x,a.y,a.restPhase])))
   report.resumed=round(hour)
  }
  if(tick%hz)continue
  const travellers=l.actors.filter(a=>a.journey)
  for(const a of l.actors)if(a.sleep>.9)all.add(a.uid)
  for(const a of travellers)if(a.siteVisits)sites.add(a.journey.site)
  if(hour>=2.99&&hour<3.06){
   for(const a of travellers)if(a.camp&&!a.lodging)camps.push([a.uid,a.x,a.y])
   report.awakeAtThree=l.actors.filter(a=>a.sleep<.9).slice(0,18).map(a=>[a.uid,a.state,a.activity,a.action,a.x,a.y,a.camp])
  }
  if(tick%(15*hz)===0)day.push({h:round(hour),asleep:l.actors.filter(a=>a.sleep>.9).length,
   outdoorSleep:travellers.filter(a=>a.camp&&!a.lodging&&a.sleep>.9).length,atLodging:travellers.filter(a=>a.inside).length,
   active:travellers.filter(a=>a.speed>.2).length,noRoute:l.info.noRoute,siteVisits:l.info.siteVisits,returns:l.info.returnVisits})
 }
 report.day={hz,all:all.size,asleepNever:l.actors.filter(a=>!all.has(a.uid)).map(a=>a.uid),sites:[...sites],camps:camps.length,
  contactsAtCamp:camps.filter(([uid,x,y],i)=>camps.some(([name,u,v],k)=>i>k&&Math.hypot(x-u,y-v)<.6)),lodgings:l.info.lodgings,failures:failures.concat(l.failures),noRoute:l.info.noRoute,blocked:l.info.blocked,hours:day}
 console.log('day',JSON.stringify({...report.day,hours:undefined}),JSON.stringify(report.awakeAtThree))
}
const save=args.find(v=>v.startsWith('--save='))?.slice(7)
if(save){
 assert.match(save,/^[a-z0-9-]+$/)
 const dir=path.join(root,'district-cpu-v2')
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(path.join(dir,save+'.json'),JSON.stringify(report,null,2),{flag:'wx'})
}
for(const key of ['previous','current','wet']){
 const row=report[key]
 if(row)console.log(key,JSON.stringify({...row,byDistance:undefined,seen:row.seen.length}))
}
for(const i in report.startRoutes)console.log(i,report.startRoutes[i].name,...['previousRoutes','startRoutes','endRoutes'].map(k=>[report[k][i].outdoors65m,report[k][i].gap]))
