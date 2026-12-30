// Same-input counterfactual for the world-space head turn. CLI examples:
// node tools/kyoto-living/motion-focus.cjs --city --hz 20 [--street]
// node tools/kyoto-living/motion-focus.cjs r39/companions newer/companions --candidate newer --json
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const anim=require('@astra/engine/animation')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js')
const {archived,stats}=require('./motion-stride.cjs')
const ROOT=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const h=humanoid(),flat=()=>0
const {sin,cos,atan2,abs,max,PI}=Math
const deg=180/PI,wrap=x=>atan2(sin(x),cos(x)),round=x=>Math.round(x*1000)/1000
function city(version,hz,street=false){
 const model=require('./district-map.cjs')(path.join(ROOT,version,'京之町.html'),true,
  {craftRows:true,yoke:true,rites:true,sliding:true})
 const L=model.create(),a=L.trail=L.byId.get('R10003'),b=L.byId.get('R10001')
 assert(a&&b)
 const history=[],who=new Set([a.uid,b.uid])
 // Optional second population. No route editing or replaying the same
 // pair many times. Only unoccupied hands within 8 m of the trail.
 function passing(p){
  return p.rank&&Math.hypot(p.x-a.x,p.y-a.y)<=8&&!p.inside&&!p.carry&&!p.cart&&
   !p.purchaseItem&&!p.yoke&&!p.parasol&&!p.lantern&&!p.rescue&&!p.bedding&&!p.restWeight&&
   !p.station&&!p.inspection&&!p.exchange&&!p.shutter&&!p.handoff&&!p.rite&&!p.riteQueued&&
   !(p.work>.1)&&!p.transaction&&!/取水|提桶|救火|泼水|挑担|参拜/.test(p.activity)
 }
 for(let frame=0;frame<20*hz;frame++){
  L.tick(1/hz,[a.x,a.y,1.56],10.9,false)
  for(const actor of street?L.near.filter(passing):[a,b]){
   const peer=L.byId.get(actor.activity==='点头'?actor.nodTo:actor.partner||actor.relation)
   const {uid,x,y,speed,width,height,phase,angle,rank,age,look,eyeLead,greet,greetTime,speech,temper,work,stride}=actor
   who.add(uid)
   history.push({uid,frame,t:L.clock,tick:actor.lastTick,poseLOD:0,lod:0,action:actor.activity,
    x,y,z:0,speed,width,height,phase,angle,rank,age,look,eyeLead,greet,greetTime,speech,temper,work,stride,
    m:actor.strength,rate:actor.turnRate,partner:peer?.uid,chat:actor.partner,nodTo:actor.nodTo,
    toward:peer?atan2(peer.y-y,peer.x-x):null,cart:!!actor.cart,carry:!!actor.carry,tool:''})
  }
 }
 return {who:[...who],history,info:{city:version,hz,n:L.actors.length,street,sha:model.info.sha256,simulation:model.info.simulation,
  method:'Embedded district, 10:54, trail R10003, dry ground. No browser, face or GPU pass.'}}
}
function capture(input){
 const file=input.endsWith('.json')?input:path.resolve(ROOT,input,'report.json')
 const data=JSON.parse(fs.readFileSync(file,'utf8'))
 assert(data.friends?.history?.length,'Expected motion-friends.cjs capture')
 const {history,who,shots}=data.friends
 const matched=new Set(data.walk.frames.map(f=>f.uid+'/'+f.frame))
 const pairs=history.filter(f=>matched.has(f.uid+'/'+f.frame))
 return {history,who,captured:true,info:{file,query:data.query,errors:data.errors,shots:shots.map(s=>[s.name,round(s.time)]),
  walkRows:data.walk.frames.length,linked:pairs.length,
  method:'Observed matrices and both counterfactual rigs on the recorded schedule. Replay uses level ground.'}}
}
function actorRun(factory,enabled){
 const rig=factory(anim,h),actors=new Map(),peers=new Map()
 rig.enableStride?.(true);rig.enableFocus?.(enabled);rig.linkActors(peers)
 return row=>{
  const {uid,x,y,t}=row
  let a=actors.get(uid)
  if(!a){a={uid,id:+uid.slice(1)};actors.set(uid,a)}
  Object.assign(a,{x,y,z:0,rank:row.rank,angle:row.angle,width:row.width,height:row.height,phase:row.phase,
   activity:row.action,turnRate:row.rate,lastTick:row.tick,age:row.age,temper:row.temper,look:row.look,
   eyeLead:row.eyeLead,greet:row.greet,greetTime:row.greetTime,speech:row.speech,nod:row.nod,tilt:row.tilt,
   strength:row.m,work:row.work,speed:row.speed,stride:row.stride,partner:row.chat,relation:row.partner,nodTo:row.nodTo,
   lod:row.lod,poseLOD:row.poseLOD,cart:row.cart,carry:row.carry,handTool:row.tool})
  if(row.partner)peers.set(row.partner,{x:x+cos(row.toward),y:y+sin(row.toward)})
  const correctedEye=rig.focusEye?.(a,t)
  if(!row.poseLOD)rig.contacts(a,flat)
  else a.contactL=a.contactR=a.slope=0
  const m=rig.sample(a,t)
  const rot=name=>{
   const j=h.index[name]*16
   return [a.angle+atan2(-m[j+4],m[j+5]),atan2(m[j+6],Math.hypot(m[j+4],m[j+5]))]
  }
  return {m,row:{...row,chest:rot('spine_03'),neck:rot('neck_01'),head:rot('head'),correctedEye}}
 }
}
const firstTurn=rows=>rows.find(r=>r.action!=='交谈'&&abs(r.rate)>1.4)
function eyeSteps(rows){
 // Only measured expression output. A closed eye, missing sample or LOD
 // fade can otherwise look like a fast gaze change. Units are [-1,1].
 const start=firstTurn(rows)
 if(!start)return null
 const steps=[],opening=[]
 const valid=f=>f?.visible&&f.gain>.8&&f.blink<.12&&Number.isFinite(f.lookX)
 for(const [i,r] of rows.entries()){
  const f=rows[i-1]
  if(r.t<start.t||r.t>=start.t+.75||!valid(f)||!valid(r)||r.frame-f.frame!==1||r.t-f.t>.145)continue
  const change=abs(r.lookX-f.lookX)
  steps.push(change)
  if(r.t<start.t+.1)opening.push(change)
 }
 return {opening:stats(opening),departure:stats(steps)}
}
function describe(rows){
 const start=firstTurn(rows)
 const launch=start?.t,sign=Math.sign(start?.rate||1)
 const raw={},peaks={},add=(k,v,r)=>{
  assert(Number.isFinite(v),k+' nonfinite')
  ;(raw[k]??=[]).push(v)
  if(!peaks[k]||v>peaks[k].v)peaks[k]={v,t:r.t,frame:r.frame}
 }
 let prev,rate=null,cut=0,active=0,visiblePairs=0
 for(const f of rows){
  const dt=f.t-prev?.t
  if(f.correctedEye!=null)active++
  const head=f.head[0],chest=f.chest[0]
  if(f.action==='交谈'&&f.toward!=null)add('chatAimDeg',abs(wrap(head-f.toward))*deg,f)
  add('headChestDeg',abs(wrap(head-chest))*deg,f)
  if(prev&&dt>0&&dt<=.145){
   const turn=wrap(head-prev.head[0])*deg,root=wrap(f.angle-prev.angle)*deg
   const velocity=turn/dt
   add('dtMs',dt*1000,f)
   add('rootDegSec',abs(root/dt),f)
   add('chestDegSec',abs(wrap(chest-prev.chest[0]))*deg/dt,f)
   add('headDegSec',abs(velocity),f)
   add('stepDeg',abs(turn),f)
   if(prev.visible&&f.visible&&!prev.poseLOD&&!f.poseLOD){
    visiblePairs++
    add('visibleDegSec',abs(velocity),f)
   }
   if(rate!=null){
    add('rateChangeDegSec',abs(velocity-rate),f)
    add('reversalDegSec',velocity*rate<0?Math.min(abs(velocity),abs(rate)):0,f)
   }
   if(start&&f.t>=launch&&f.t<launch+.75){
    add('departStepDeg',abs(turn),f)
    add('departDegSec',abs(velocity),f)
    add('backlashDeg',max(0,-turn*sign),f)
    add('backlashDegSec',max(0,-velocity*sign),f)
   }
   if(start&&f.t>=launch+.75)add('walkDegSec',abs(velocity),f)
   rate=velocity
  }else{if(prev)cut++;rate=null}
  prev=f
 }
 const out={frames:rows.length,visiblePairs,active,cut,launch:launch&&round(launch)}
 for(const [k,v] of Object.entries(raw))out[k]={...stats(v),at:round(peaks[k].t),frame:peaks[k].frame}
 return out
}
function streetSummary(rows){
 const last=new Map(),raw={},peaks={}
 function push(key,value,row){
  ;(raw[key]??=[]).push(value)
  if(!peaks[key]||value>peaks[key].value)peaks[key]={uid:row.uid,t:round(row.t),action:row.action,value}
 }
 for(const r of rows){
  const f=last.get(r.uid)
  last.set(r.uid,r)
  if(!f||r.frame!==f.frame+1||r.t<=f.t||r.t-f.t>.145)continue
  const dt=r.t-f.t,angular=abs(wrap(r.head[0]-f.head[0]))*deg/dt
  push('headDegSec',angular,r)
  if(abs(r.rate)>1.4)push('turnDegSec',angular,r)
  if(r.speed>.7&&abs(r.rate)<.2)push('steadyHeadRootDeg',abs(wrap(r.angle-r.head[0]))*deg,r)
  if(f.action==='点头'&&r.action===f.action)push('nodDegSec',angular,r)
  if(r.action==='交谈'&&r.toward!=null)push('chatAimDeg',abs(wrap(r.head[0]-r.toward))*deg,r)
  push('chestDegSec',abs(wrap(r.chest[0]-f.chest[0]))*deg/dt,r)
 }
 return Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,{...stats(v),uid:peaks[k].uid,at:peaks[k].t,act:peaks[k].action}]))
}
function cost(source,factory){
 const modes=[actorRun(factory,false),actorRun(factory,true)],runs=[[],[]],paired=[]
 for(let i=0;i<12;i++){
  for(const k of i%2?[1,0]:[0,1]){
   const sample=modes[k],start=performance.now()
   for(const row of source.history)sample(row)
   if(i>=3)runs[k].push((performance.now()-start)*1000/source.history.length)
  }
  if(i>=3)paired.push(runs[1].at(-1)-runs[0].at(-1))
 }
 return {unit:'microseconds per CPU replay including row copy, ground contacts and measurement',
  n:source.history.length,warm:3,before:stats(runs[0]),after:stats(runs[1]),paired:stats(paired)}
}
function compare(source,original,candidate=livingRig){
 const before=actorRun(candidate,false),after=actorRun(candidate,true)
 const archive=original&&actorRun(original,false)
 const lower=h.names.filter(name=>/^(root|pelvis|thigh_|calf_|foot_|ball_|ik_foot_)/.test(name))
 const offsets=lower.map(name=>h.index[name]*16)
 assert(offsets.every(Number.isInteger))
 const control=[],focus=[],replayError=[]
 const aimed=source.info.query?.includes('focusPose')
 for(const r of source.history){
  const old=before(r),next=after(r)
  if(archive){
   const sample=archive(r)
   assert(Buffer.from(sample.m.buffer).equals(Buffer.from(old.m.buffer)),r.uid+' legacy palette changed at '+r.t)
  }
  for(const k of offsets)for(let j=k;j<k+16;j++)assert.equal(old.m[j],next.m[j],r.uid+' leg changed at '+r.t)
  control.push(old.row);focus.push(next.row)
  if(source.captured)replayError.push(abs(wrap((aimed?next:old).row.head[0]-r.head[0]))*deg)
 }
 const actors={}
 for(const uid of source.who){
  const pick=rows=>rows.filter(f=>f.uid===uid)
  const rows=pick(source.history),base=pick(control),changed=pick(focus)
  actors[uid]={
   seen:rows.filter(f=>f.visible&&f.poseLOD===0).length,
   face:rows.filter(f=>f.gain>0).length,
   observed:source.captured?describe(rows):undefined,
   eyeSteps:source.captured?eyeSteps(rows):undefined,
   before:describe(base),after:describe(changed),
   feed:source.captured?stats(rows.filter(f=>f.gain>0&&Number.isFinite(f.lookX)).map(f=>abs(f.lookX))):undefined}
  assert.equal(actors[uid].before.frames,actors[uid].after.frames)
 }
 const street=source.info.street?{n:source.who.length,before:streetSummary(control),after:streetSummary(focus)}:undefined
 return {info:source.info,actors,street,lowerJoints:lower.length,lowerIdentical:source.history.length,originalIdentical:archive?source.history.length:undefined,
  replayErrorDeg:stats(replayError)}
}
module.exports={city,capture,actorRun,describe,compare}
if(require.main===module){
 os.setPriority(0,19)
 const argv=process.argv.slice(2)
 const option=(k,d)=>argv.includes(k)?argv.splice(argv.indexOf(k),2)[1]:d
 const version=option('--version','r39'),hz=+option('--hz',20)
 const tag=option('--candidate',''),candidate=tag?archived(tag):livingRig
 assert(candidate(anim,h).enableFocus,'Candidate lacks enableFocus')
 assert(Number.isFinite(hz)&&hz>=8&&hz<=120)
 const walk=argv.includes('--city')
 const inputs=walk?[city(version,hz,argv.includes('--street'))]:argv.filter(s=>!s.startsWith('--')).map(capture)
 assert(inputs.length,'Supply --city or one or more companions reports')
 const results=inputs.map(s=>argv.includes('--cost')?{info:s.info,cost:cost(s,candidate)}:compare(s,walk?archived(version):null,candidate))
 if(argv.includes('--json'))console.log(JSON.stringify(results,null,2))
 else for(const r of results){
  console.log(r.info)
  if(r.cost){console.log(r.cost);continue}
  console.log('identical leg / archive palettes',r.lowerIdentical,r.originalIdentical,'replay error deg',r.replayErrorDeg)
  if(r.street){
   console.log('within 8 m',r.street.n)
   for(const [k,v] of Object.entries(r.street.before)){
    const after=r.street.after[k]
    console.log(k,v.n,v.p95,v.max,v.uid,v.at,v.act,'=>',after.p95,after.max,after.uid,after.at,after.act)
   }
  }
  for(const [uid,actor] of Object.entries(r.actors)){
   if(r.street&&!['R10001','R10003'].includes(uid))continue
   console.log(uid,'visible/total',actor.seen,actor.before.frames,'updated',actor.after.active,'launch',actor.before.launch,'gaps',actor.before.cut)
   if(actor.eyeSteps)console.log('measured gaze delta 100/750 ms',actor.eyeSteps.opening?.max,actor.eyeSteps.departure?.max)
   const summary=metric=>metric?[metric.p95,metric.max,metric.at].join('/'):'-'
   for(const k of ['chatAimDeg','stepDeg','departStepDeg','departDegSec','backlashDeg','walkDegSec','headDegSec','visibleDegSec','rateChangeDegSec','reversalDegSec','chestDegSec','headChestDeg']){
    console.log(k,...[actor.observed,actor.before,actor.after].map(row=>summary(row?.[k])))
   }
  }
 }
}
