// Node-only comparison. Uses the current district controller in a fixed replay
// and the production pose writer. No candidate or browser state is modified.
const assert=require('node:assert/strict')

const {performance}=require('node:perf_hooks')
const {livingRig}=require('./motion.js'),{humanoid}=require('../kyoto-actor/humanoid.js')
const {wardrobe}=require('./wardrobe.js')
const {marketLife}=require('./district.js')
const {lots,free,network}=require('./district-fixture.cjs')()
const nav=require('@astra/engine/navigation'),anim=require('@astra/engine/animation')
const h=humanoid(),ward=wardrobe(h),sim=marketLife(lots,nav,free,()=>0,()=>false,()=>0,network)
const eye=[-19,-198,1.61]
sim.reset(200,'life')
for(let i=0;i<115;i++)sim.tick(1/30,eye,10.9,false)
const samples=[],frames=180
for(let f=0;f<frames;f++){
 sim.tick(1/30,eye,10.9,false)
 for(const a of sim.near){
  const d=Math.hypot(eye[0]-a.x,eye[1]-a.y)
  // Distances chosen to stress distant walkers. No frustum or occlusion.
  if(d<22||d>124)continue
  const lod=d<32?2:3
  if((a.id+f)%(lod===2?3:5))continue
  const {id,activity,phase,strength,speed,cart,carry,turnRate,height,width,age,look,work,greet,temper,handoff}=a
  samples.push({id,activity,phase,strength,speed,cart,carry,turnRate,height,width,age,look,work,greet,temper,handoff,lod,
   handTool:ward.dress(a).tool,t:sim.clock,d})
 }
}
function createSampler(compact=false){
 const rig=livingRig(anim,h)
 rig.compactLOD(compact)
 rig.bindTools(ward.parts)
 return a=>rig.sample(a,a.t)
}
// A cohort can only share a plain walk. All interactions or off-axis
// locomotion, any tool, a visible face, and the two near levels bypass it.
function shared(bins,base){
 const bank=new Map(),stats={eligible:0,hits:0,slots:0}
 function call(a){
  if(a.lod!==3||a.handTool||a.carry||a.cart||a.work>.001||a.greet>.001||a.handoff>.001||a.motion||
     a.strength<.998||a.speed<1||a.speed>1.51||Math.abs(a.turnRate)>.32||Math.abs(a.look)>.14||
     /交|招|结伴|避|恐|指|让路|围观|惊|逃|起|坐|停|弯腰|取|放|开门|关门|移|观察|回头/.test(a.activity))return base(a)
  stats.eligible++
  const bin=Math.round(a.phase*bins)%bins
  const key=bin+bins*((a.age>51?1:0)+(a.speed>=1.36?2:0))
  const src=bank.get(key)
  if(src){stats.hits++;return src}
  const p=base({...a,phase:bin/bins}).slice()
  bank.set(key,p);stats.slots++
  return p
 }
 return Object.assign(call,{stats})
}
const variants={full:createSampler(),compact:createSampler(true),share64:shared(64,createSampler()),share128:shared(128,createSampler())}
const metrics={}
const targets=['head','hand_l','hand_r','foot_l','foot_r','pelvis','lowerarm_l','lowerarm_r','calf_l','calf_r'].map(name=>h.index[name]*16)
for(const [name,call] of Object.entries(variants)){
 const errors=[],matrix=[]
 for(const a of samples){
  const exact=variants.full(a),s=call(a)
  let error=0,mx=0
  for(const i of targets){
   let e=0
   for(let j=0;j<3;j++){
    const d=k=>exact[i+k+j]-s[i+k+j]
    e+=((d(12)-d(0)*h.bind[i+12]-d(4)*h.bind[i+13]-d(8)*h.bind[i+14])*(j===2?a.height:a.width))**2
   }
   error=Math.max(error,Math.sqrt(e)*1e3)
  }
  for(let i=0;i<s.length;i++)mx=Math.max(mx,Math.abs(exact[i]-s[i]))
  matrix.push(mx)
  if(error>1e-8)errors.push(error)
 }
 errors.sort((a,b)=>a-b)
 const maxMatrix=Math.max(...matrix)
 metrics[name]={...call.stats,changed:errors.length,maxMatrix,maxMm:errors.at(-1)||0,p95mm:errors[Math.ceil(.95*errors.length)-1]||0}
 if(name==='compact')assert(maxMatrix<1e-5)
}
const times=Object.fromEntries(Object.keys(variants).map(k=>[k,[]]))
const copy=new Float32Array(h.n*16)
const keys=Object.keys(variants)
for(let j=0;j<12;j++){
 for(const k of keys){
  const start=performance.now(),call=variants[k]
  for(const a of samples)copy.set(call(a))
  const elapsed=performance.now()-start
  if(j>=3)times[k].push(elapsed)
 }
 keys.push(keys.shift())
}
for(const [k,t] of Object.entries(times)){
 t.sort((a,b)=>a-b)
 Object.assign(metrics[k],{low:t[0]/frames,median:t[4]/frames,high:t.at(-1)/frames})
}
console.log(JSON.stringify({population:sim.actors.length,frames,calls:samples.length,metrics},null,2))
