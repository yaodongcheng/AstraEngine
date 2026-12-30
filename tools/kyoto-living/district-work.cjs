// Replay a trusted local layout. Tests scheduling, pose targets and receipts.
// The actual hand skin, props, occlusion and lighting are separate acceptance.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const args=process.argv.slice(2)
const W=require('./district-map.cjs')(args.find(s=>!s.startsWith('--'))||path.join(root,'r10/京之町.html'),args.includes('--embedded'))
const l=W.create(),rice=l.eight[0],eye=[...rice.at(-1.96,4.05),1.95]
const stores=l.shops.filter(b=>b.worksite)
const round=n=>Math.round(n*1000)/1000
const report={...W.info,scope:'Node 30 Hz. Authored station targets in local page layout and timing. No rendered or hand proof.',eye,
 stores:stores.map(s=>({id:s.id,name:s.type,worksite:s.worksite,table:s.exchangeDesk?.anchor})),jobs:[],checks:[],issues:[],contact:[]}
const check=(value,...problem)=>{if(!value)report.issues.push(problem)}
const first=new Map()
let previous=new Map(),state,high=0,far=0
l.observer=true
for(let i=0;i<30*100;i++){
 l.tick(1/30,eye,10.9,false)
 for(const b of stores){
  const a=b.owner,key=b.id
  const w=a.station||a.inspection
  if(a.work>.4&&a.assignmentTime>=0&&!first.has(key))first.set(key,[round(l.clock),a.activity])
  if(a.assignment&&a.path.length)check(!w&&a.work===0,'walking',a.uid)
  if(!w){previous.delete(key);continue}
  const p=a.inspection?w.anchor:w.top,goal=a.inspection?b.exchangeDesk.host:b.worksite.spot
  const v=Math.atan2(p[1]-a.y,p[0]-a.x)-a.angle
  const angle=Math.abs(Math.atan2(Math.sin(v),Math.cos(v))),error=Math.hypot(a.x-goal[0],a.y-goal[1])
  high=Math.max(high,angle);far=Math.max(far,error)
  check(error<.086&&angle<.046&&a.speed<.041&&a.state==='open'&&!a.exchange&&!a.standingFor&&a.greet<.12,'target',a.uid,round(l.clock))
  if(a.inspection){
   check(!a.station&&b.showItem()===w.item&&b.stock>0&&a.work===0,'receipt',a.uid,w.item)
   if(!state&&b===rice&&w.elapsed>1.3)state=JSON.parse(JSON.stringify(l.snapshot()))
  }
  if(previous.get(key)!==w){
   const row={time:round(l.clock),site:b.type,task:a.activity,owner:a.uid,spot:[a.x,a.y],top:p,angle:round(angle),error:round(error),seconds:w.duration,item:w.item}
   if(a.station)report.jobs.push(row);else report.checks.push(row)
   previous.set(key,w)
  }
 }
}
report.workStarts=Object.fromEntries(first)
report.sim={stationJobs:l.info.benchJobs,accepted:l.info.acceptanceChecks,completed:l.info.checkedLots,maxAngle:round(high),maxPosition:round(far),blocked:l.info.blocked,noRoute:l.info.noRoute}
check(stores.length===10&&first.size===10,'worksites',stores.length,first.size)
check(report.sim.noRoute===0,'route',l.failures)
for(const n of ['米铺','绢铺','铁匠铺','药铺','青物'])check(report.jobs.some(j=>j.site===n),'missing station',n)
for(const n of ['米铺','绢铺','铁匠铺','青物'])check(report.checks.some(j=>j.site===n),'missing receipt',n)
assert(state,'No rice receipt')
l.restore(state)
const same=rice.owner.inspection
check(same.item===rice.showItem()&&same.elapsed>1.3,'restore')
for(let i=0;i<140;i++)l.tick(1/30,eye,10.9,false)
check(!rice.owner.inspection&&rice.showItem()===same.item,'finish after restore')
for(const b of stores){
 l.restore(state);l.observer=false
 const e=[...b.at(b.entry,3.8),1.61]
 const previous=b.owner.exchange?.id
 let serviceFrames=0
 while(b.owner.exchange&&serviceFrames<55){
  check(b.owner.exchange.id===previous&&b.owner.greet<.1,'interrupted transfer',b.type)
  l.tick(1/30,e,10.9,false);serviceFrames++
 }
 for(let i=0;i<14;i++)l.tick(1/30,e,10.9,false)
 const a=b.owner
 report.contact.push([a.uid,a.name,a.greet,a.activity,serviceFrames])
 check(l.closest===a&&a.greet>.88&&!a.assignment&&!a.station&&!a.inspection&&!a.exchange,'greeting',b.type,a.activity)
}
l.restore(state);l.observer=true
for(let i=0;i<450;i++)l.tick(1/30,eye,23.8,false)
for(const b of stores)check(!b.owner.inspection&&!b.owner.station&&b.owner.resting,'closing',b.type,b.owner.activity)
for(let i=0;i<600;i++)l.tick(1/30,eye,10.9,false)
for(const b of stores)check(b.owner.open&&!b.owner.resting,'reopening',b.type)
report.reopened=l.info.open
console.log(JSON.stringify({...report,stores:undefined,jobs:undefined,contact:undefined,checks:report.checks.map(v=>[v.site,v.time,v.item]),issues:report.issues.slice(0,5)}))
const save=args.find(v=>v.startsWith('--save='))?.slice(7)
if(save){
 assert.match(save,/^[a-z0-9-]+$/)
 const dir=path.join(root,'district-cpu-v5')
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(path.join(dir,save+'.json'),JSON.stringify(report,null,2),{flag:'wx'})
}
assert.equal(report.issues.length,0)
