// Night patrol schedule and alert replay. Uses local candidate simulation,
// not the browser renderer or any light or sound output.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const args=process.argv.slice(2)
const world=require('./district-map.cjs')(args.find(v=>!v.startsWith('--'))||path.join(root,'r8deskb/京之町.html'),args.includes('--embedded'))
const l=world.create()
const report={...world.info,scope:'CPU 20 Hz. No light, gesture, audio, geometry or GPU acceptance.',fixed:[],issues:[]}
const eye=[-5.09,-202.7,1.65],round=x=>Math.round(x*100)/100
const check=(ok,note)=>{if(!ok)report.issues.push(note)}
const guards=()=>l.actors.filter(a=>a.watchDuty)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const id=k=>l.byId.get('R'+k)
const info=()=>({patrolling:l.info.patrolling,lamps:l.info.lanterns,starts:l.info.watchStarts,changes:l.info.shiftChanges,
 calls:l.info.watchCalls,inspections:l.info.inspections,alerts:l.info.watchAlerts,blocked:l.info.blocked,noRoute:l.info.noRoute})
const validity=()=>{
 for(const a of l.actors)if(a.lantern&&(a.carry||a.cart||a.exchange||a.rescue||a.restWeight||a.inside))check(false,['competing props',a.uid])
}
function resume(){
 const state=()=>guards().map(a=>[a.uid,a.watchMate,a.lantern,a.postSeq,a.postStep,a.x,a.y,a.watchCalls,a.watchVisits,a.reliefEnd,a.watchAim])
 const before=state()
 const save=JSON.parse(JSON.stringify(l.snapshot()));l.restore(save)
 assert.deepEqual(before,state())
}
function fixed(h,rain,focus,seconds){
 l.reset();l.observer=true
 let previous,changes=[],gap=0,peers=[],checkpoints=[]
 for(let k=0;k<20*seconds;k++){
  l.tick(.05,eye,h,rain)
  const a=id(focus),p=id(a.watchMate.slice(1))
  if(a.activity!==previous){
   previous=a.activity
   changes.push([round(l.clock),a.activity,a.postName,round(a.x),round(a.y),a.lantern])
  }
  if(k===20*34)resume()
  if(k%20===0){
   validity()
   if(a.speed>.3&&p.speed>.3&&a.postSeq&&a.postSeq===p.postSeq&&a.activity===p.activity)peers.push(dist(a,p))
   if(k%200===0)checkpoints.push([round(l.clock),l.info.patrolling,l.info.lanterns])
  }
  if(a.state==='patrol'&&!a.inside&&!a.lantern)gap++
 }
 check(!l.info.noRoute,['fixed noRoute',h,l.failures])
 check(!gap,['dark watch',h,gap])
 check(l.info.watchCalls>0,['no call',h])
 peers.sort((a,b)=>a-b)
 report.fixed.push({h,rain,focus,changes,checkpoints,pairedWalkSeconds:peers.length,medianSeparation:round(peers[Math.floor(peers.length/2)]),...info()})
}
function day(){
 l.reset();l.observer=true
 const total=l.actors.length,asleep=new Set(),back=new Set(),hours=[],turnover=[]
 const before=new Set()
 let visits=0,failures=[]
 for(let k=0;k<=7200;k++){
  const h=(10.9+k/300)%24
  l.tick(.05,eye,h,false)
  if(k===3930){failures.push(...l.failures);resume()}
  if(visits!==l.info.shiftChanges){
   visits=l.info.shiftChanges;turnover.push({h:round(h),pair:guards().filter(a=>a.action==='换更').map(a=>[a.uid,round(a.x),round(a.y)])})
  }
  if(k%10)continue
  for(const a of l.actors){
   if(a.state==='patrol')before.add(a.uid)
   if(a.sleep>.9)asleep.add(a.uid)
   if(a.inside===a.biz&&a.resting&&before.has(a.uid))back.add(a.uid)
  }
  if(k%300===0){validity();hours.push({h:round(h),...info()})}
 }
 failures.push(...l.failures)
 const record=guards().map(a=>({uid:a.uid,name:a.name,post:a.watchDuty.label,late:a.watchDuty.late,visits:a.watchVisits,calls:a.watchCalls,
  sleep:asleep.has(a.uid),returned:back.has(a.uid)}))
 report.day={...info(),total,slept:asleep.size,activeGuards:before.size,homeAfterShift:back.size,turnover,record,hours,failures}
 check(!l.info.noRoute,['day noRoute',l.info.noRoute]);check(asleep.size===total,['sleep',l.actors.filter(a=>!asleep.has(a.uid)).map(a=>a.uid)])
 check(l.info.shiftChanges===2,['changes',l.info.shiftChanges])
 check(guards().length===back.size,['return',record.filter(a=>!a.returned)])
}
function fire(){
 l.reset();l.observer=true
 for(let k=0;k<390;k++)l.tick(.05,eye,21.5,false)
 const a=id(10048)
 l.fire=[a.x+50,a.y]
 for(let k=0;k<30;k++)l.tick(.05,eye,21.5,false)
 const alarm=a.activity
 check(alarm==='查看异状',['missed warning',alarm])
 l.fire=l.eight[0].front
 for(let k=0;k<50;k++)l.tick(.05,eye,21.5,false)
 const danger=[a.activity,a.state,a.lantern]
 check(!a.lantern&&['alarm','rescue'].includes(a.state),['unsafe',danger])
 l.fire=null
 for(let k=0;k<130;k++)l.tick(.05,eye,21.5,false)
 report.fire={alarm,danger,after:[a.activity,a.state,a.lantern],...info()}
 check(a.lantern&&a.state==='patrol',['no resumption',a.state])
}
if(!args.includes('--fixedOnly'))day()
if(!args.includes('--dayOnly')){fixed(21.5,false,10048,118);fixed(2.5,true,10058,120);fire()}
l.reset(200)
check(!guards().length&&!l.watches.length,'legacy pressure changed')
l.reset(null,'life',false)
check(!guards().length&&!l.watches.length&&l.actors.length===1364,'prior population changed')
const key=args.find(v=>v.startsWith('--save='))?.slice(7)
if(key){
 assert.match(key,/^[a-z0-9-]+$/)
 const dir=path.join(root,'district-cpu-v4')
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(path.join(dir,key+'.json'),JSON.stringify(report,null,2),{flag:'wx'})
}
console.log(JSON.stringify({...report,day:report.day&&{...report.day,record:undefined,hours:undefined},
 fixed:report.fixed.map(v=>({...v,changes:undefined,checkpoints:undefined}))}))
assert.equal(report.issues.length,0)
