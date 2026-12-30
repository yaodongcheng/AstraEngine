// Run both controls over one r2 sample stream, never over independent AI runs.
// Site selection, routes, actors, and prop assignments come from the r2 page.
// Terrain, visibility and camera occlusion are deliberately left to the browser.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const anim=require('@astra/engine/animation'),nav=require('@astra/engine/navigation')
const {humanoid}=require('../kyoto-actor/humanoid.js'),{livingRig}=require('./motion.js')
const h=humanoid(),ground=()=>0
const file=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r2/京之町.html')
const text=fs.readFileSync(file,'utf8').replaceAll('\r','')
function archived(name){
 const a=text.indexOf('function '+name+'('),b=text.indexOf('\n}\n',a)
 assert(a>0&&b>a)
 return new Function('return '+text.slice(a,b+2))()
}
const baseline=archived('livingRig'),ward=archived('wardrobe')(h)
const {lots,free,network}=require('./district-fixture.cjs')(file)
const sim=archived('marketLife')(lots,nav,free,ground,()=>false,ground,network)
const samples=[],ids=new Map(),eye=[-19,-198,1.61],seconds=24,hz=30,frames=seconds*hz
const revised=[],phases=new Map()
const fields='id uid age temper role sex angle x y z speed phase strength width height activity look turnRate work greet greetTime speech bucketTime handoff carry cart restWeight restStyle sleep lastTick'.split(' ')
sim.reset(200,'life')
for(let f=0;f<frames;f++){
 sim.tick(1/hz,eye,10.9,false)
 for(const actor of sim.near){
  const {id,age,role,turnRate,phase}=actor
  const stride=1.235*(1+((id*43%37)/36-.5)*.11-(age>54?.05:0)-(role==='脚夫'?.03:0))
  const factor=actor.cart?1:1-.42*Math.min(1,Math.max(0,(Math.abs(turnRate)-1.12)/2.63))
  const prior=phases.get(actor.uid)
  const next=prior?prior.next+(phase-prior.phase)*1.235/(stride*factor):phase
  phases.set(actor.uid,{phase,next})
  if(Math.hypot(actor.x-eye[0],actor.y-eye[1])>15)continue
  const row={f,t:sim.clock,lod:0,handTool:ward.dress(actor).tool}
  for(const field of fields)row[field]=actor[field]
  row.z=0
  samples.push(row);ids.set(row.uid,row)
  revised.push({...row,phase:next,stride})
 }
}
const mm=x=>Math.round(x*1e6)/1e3,delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function stats(arr){
 const vals=arr.slice().sort((a,b)=>a-b)
 if(!vals.length)return {count:0}
 return {count:vals.length,p50:mm(vals[Math.floor(vals.length*.5)]),p95:mm(vals[Math.ceil(vals.length*.95)-1]),max:mm(vals.at(-1))}
}
function marker(pose,key,p){
 const i=h.index[key]*16
 return [0,1,2].map(j=>pose[i+j]*p[0]+pose[i+4+j]*p[1]+pose[i+8+j]*p[2]+pose[i+12+j])
}
function point(pose,a,s){
 const [x,y,z]=marker(pose,s>0?'foot_r':'foot_l',[s*.103,.105,0])
 const c=Math.cos(a.angle),d=Math.sin(a.angle)
 return [a.x+a.width*(d*x+c*y),a.y+a.width*(-c*x+d*y),a.z+a.height*z]
}
function stream(factory,rows=samples){
 const rig=factory(anim,h),all=new Map()
 rig.bindTools(ward.parts)
 return observer=>{
  for(const row of rows){
   let actor=all.get(row.uid)
   if(!actor){actor={};all.set(row.uid,actor)}
   Object.assign(actor,row)
   rig.contacts(actor,ground)
   const pose=rig.sample(actor,row.t)
   if(observer)observer(actor,pose)
  }
 }
}
function measure(factory,rows){
 const last=new Map(),stance=[],drift=[],swivel=[],stops=[],bounces=[],walk=[],worst=[],grips=[]
 let moving=0,stationary=0
 stream(factory,rows)((a,p)=>{
  if(a.carry&&['crate','sack','bolt'].includes(a.handTool))for(const s of [-1,1]){
   const hand=marker(p,s<0?'hand_l':'hand_r',[s*.264,.069,.739])
   const load=marker(p,'ik_hand_gun',[s*.236,.37,1.02])
   grips.push(Math.hypot(...hand.map((x,i)=>x-load[i])))
  }
  const feet=[point(p,a,-1),point(p,a,1)]
  const prev=last.get(a.uid),side=Math.floor(2*a.phase),support=1-side%2
  const fresh=!prev||a.f!==prev.f+1
  const q=a.phase-side*.5,turn=Math.abs(a.turnRate||0)
  let span=fresh?null:prev.span
  if(!span||span.pass!==side){
   span={uid:a.uid,pass:side,q0:q,p:feet[support],turn:0,d:0,n:0,v:99}
   stance.push(span)
  }
  span.q=q;span.n++;span.turn=Math.max(span.turn,turn)
  span.v=Math.min(span.v,a.speed)
  span.d=Math.max(span.d,delta(span.p,feet[support]))
  if(!fresh){
   const speed=Math.max(a.speed,prev.speed)
   const step=feet.map((foot,k)=>delta(foot,prev.feet[k]))
   const slip=Math.min(...step)
   if(speed>.15)moving++;else stationary++
   if(turn>1.4&&speed<.22)swivel.push(slip)
   if(speed<.3&&a.strength>.01&&a.strength<.55&&a.speed<=prev.speed)stops.push(slip)
   if(turn>.6||speed>.1||a.strength>.01)drift.push(slip)
   if(slip>.04)worst.push({uid:a.uid,f:a.f,speed:a.speed,turn,slipMm:mm(slip),action:a.activity})
   if(a.speed>.9&&!a.handTool&&!a.cart&&turn<.15)walk.push(slip)
   bounces.push(Math.max(...step))
  }
  last.set(a.uid,{feet,span,f:a.f,speed:a.speed})
 })
 const full=stance.filter(b=>b.n>=5&&b.q0<=.08&&b.q>=.42)
 const travel=list=>stats(list.map(b=>b.d))
 return {moving,stationary,stanceMm:travel(full),steadyMm:travel(full.filter(b=>b.turn<.2&&b.v>.7)),
  movingTurnMm:travel(full.filter(b=>b.turn>1.4&&b.v>.22)),
  turningMm:travel(full.filter(b=>b.turn>1.4)),partialMm:travel(stance.filter(b=>b.n<5||b.q0>.08||b.q<.42)),
  minimumStepMm:{active:stats(drift),straight:stats(walk),stop:stats(stops),pivot:stats(swivel)},
  gripSamples:grips.length,worstGripMm:grips.length?1e3*Math.max(...grips):null,
  fasterStepMm:stats(bounces),over40:worst.length,worst:worst.sort((a,b)=>b.slipMm-a.slipMm).slice(0,6)}
}
// Force the same gait phase and pace to isolate repeated silhouettes from
// differences due to time offsets. Both versions use the same resident IDs.
function arms(factory){
 const rig=factory(anim,h),ranges=[],gaps=[],asym=[]
 const crowd=[]
 for(const row of ids.values()){
  if(row.handTool||row.cart)continue
  const palms=[[],[]],track=[]
  for(let i=0;i<48;i++){
   const a={id:row.id,role:row.role,temper:row.temper,age:row.age,activity:'出行',phase:i/48,speed:1.24,strength:1}
   const p=rig.sample(a,i/48)
   for(const [k,s] of [-1,1].entries()){
    const [x,y,z]=marker(p,s<0?'hand_l':'hand_r',[s*.264,.069,.739])
    palms[k].push(y);track.push(x,y,z)
   }
  }
  const [l,r]=palms.map(ys=>Math.max(...ys)-Math.min(...ys))
  ranges.push(l,r);asym.push(Math.abs(l-r))
  for(const other of crowd)gaps.push(Math.sqrt(track.reduce((a,x,j)=>a+(x-other[j])**2,0)/96))
  crowd.push(track)
 }
 return {actors:crowd.length,forwardRangeMm:stats(ranges),leftRightDifferenceMm:stats(asym),
  samePhasePairRmsMm:stats(gaps),similarPairsUnder25mm:gaps.filter(v=>v<.025).length}
}
function changedPresets(){
 const old=baseline(anim,h),rig=livingRig(anim,h),different=[]
 const added=rig.presets.filter(name=>!old.presets.includes(name))
 assert(old.presets.every(name=>rig.presets.includes(name)),'r2 preset removed')
 old.bindTools(ward.parts);rig.bindTools(ward.parts)
 for(const motion of old.presets){
  let max=0
  for(let i=0;i<32;i++){
   const a={motion,id:i+40},s=old.sample(a,i/8),p=rig.sample(a,i/8)
   for(let j=0;j<p.length;j++)max=Math.max(max,Math.abs(p[j]-s[j]))
  }
  if(max)different.push(motion)
 }
 return {count:old.presets.length,samplesPerPreset:32,different,added}
}
function timing(){
 const run=[stream(baseline),stream(livingRig,revised)],times=[[],[]]
 for(let i=0;i<10;i++)for(const j of i%2?[1,0]:[0,1]){
  const t=performance.now()
  run[j]()
  if(i>=3)times[j].push(performance.now()-t)
 }
 return times.map(list=>{
  const ms=list.sort((a,b)=>a-b)[3]
  return {medianMsPerFrame:+(ms/frames).toFixed(4),usPerSample:+(1e3*ms/samples.length).toFixed(3)}
 })
}
if(require.main===module){
 const result={source:'r2 / 200 people, same trajectories on flat ground, skin marker at ±103,105,0 mm. Minimum step = smaller of the two foot displacements per frame, including transfers. Separate same-phase arm comparison.',eye,hz,frames,samples:samples.length,residents:ids.size}
 result.r2={...measure(baseline),arms:arms(baseline)}
 result.unmodifiedPhase=measure(livingRig)
 result.candidate={...measure(livingRig,revised),arms:arms(livingRig)}
 result.presets=changedPresets()
 if(!process.argv.includes('--quick'))[result.r2.timing,result.candidate.timing]=timing()
 console.log(JSON.stringify(result,null,2))
 assert(result.presets.different.every(name=>['起步','停步','行走','小跑','奔跑','避火'].includes(name)))
 assert(result.candidate.minimumStepMm.stop.p95<result.r2.minimumStepMm.stop.p95)
 assert(result.candidate.minimumStepMm.pivot.p95<result.r2.minimumStepMm.pivot.p95)
 assert(result.candidate.stanceMm.p95<result.r2.stanceMm.p95)
 assert(result.candidate.gripSamples>0&&result.candidate.worstGripMm<1)
 assert(result.candidate.arms.similarPairsUnder25mm<result.r2.arms.similarPairsUnder25mm)
}
module.exports={measure,baseline,samples,revised,h,arms}
