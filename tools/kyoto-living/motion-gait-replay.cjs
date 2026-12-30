// A CPU counterfactual, separate from the browser report. Replay every
// recorded root pose over one flat floor, with fresh ankle queries even for
// rows that may have originated from an off-camera shadow. No AI rerun.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const anim=require('@astra/engine/animation'),{humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js'),audit=require('./motion-gait-audit.cjs')
const home=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const text=fs.readFileSync(path.join(home,'r6/京之町.html'),'utf8').replaceAll('\r','')
const a=text.indexOf('function livingRig('),b=text.indexOf('\n}\n',a)
assert(a>0&&b>a)
const r6=new Function('return '+text.slice(a,b+2))()
const h=humanoid(),ground=()=>0
function project(walk,make){
 const rig=make(anim,h),actors=new Map()
 const frames=walk.frames.map(f=>{
  const id=Number(f.uid.slice(1)),width=f.width??.878+(id*17%18)*.015
  const height=f.height??.922+((id*157+43)%977)%13*.009
  const a=actors.get(f.uid)||{}
  Object.assign(a,{id,uid:f.uid,width,height,role:f.role,speed:f.speed,phase:f.phase,stride:f.stride,
   turnRate:f.rate,angle:f.angle,x:f.x,y:f.y,z:0,strength:f.m,handTool:f.tool,activity:f.activity,lastTick:f.lastTick??f.t})
  actors.set(f.uid,a)
  rig.contacts(a,ground)
  const p=rig.sample(a,f.t),c=Math.cos(a.angle),d=Math.sin(a.angle)
  const feet=[-1,1].map(s=>{
   const i=16*h.index[s<0?'foot_l':'foot_r']
   const at=k=>p[i+12+k]+s*.103*p[i+k]+.105*p[i+k+4]
   return [f.x+width*(d*at(0)+c*at(1)),f.y+width*(-c*at(0)+d*at(1)),height*at(2)]
  })
  return {...f,z:0,floor:[0,0],slope:[0,0],feet}
 })
 const segments=walk.segments.map(s=>{
  const rows=frames.filter(f=>f.uid===s.uid&&f.t>=s.t0&&f.t<=s.t)
  const part=rows.map(f=>f.feet[1-s.pass%2]),start=part[0]
  const maxMm=Math.max(...part.map(([x,y])=>Math.hypot(x-start[0],y-start[1])*1000))
  return {...s,start,maxMm}
 })
 const valid=segments.filter(s=>s.q0<=.08&&s.q>=.42&&s.n>=5)
 const turns=valid.filter(s=>s.rate>1.4).map(s=>s.maxMm).sort((a,b)=>a-b)
 const digest={stanceMm:{n:valid.length},turningMm:{n:turns.length,p95:turns[Math.ceil(turns.length*.95)-1],max:turns.at(-1)}}
 const report=audit({frames,segments,digest})
 return {turn:report.all.turnMm,groundTurn:report.all.turnContinuousNearFloorMm,
  continuous:report.byCadence.every.turnContinuousNearFloorMm,observedVisible:report.bySource?.visible.turnContinuousNearFloorMm,
  worst:report.maxSegments.slice(0,5).map(({uid,pass,maxMm,groundMm})=>({uid,pass,maxMm,groundMm}))}
}
const file=process.argv[2]||path.join(home,'r4/gait/report.json')
const {walk}=JSON.parse(fs.readFileSync(file,'utf8'))
console.log(JSON.stringify({definition:'All recorded poses recomputed at full rate of the source rows, flat ground, no hidden frame interpolation. R4 uses default resident dimensions. R6 source flags for grouping only. CPU projection only.',
 file,frames:walk.frames.length,r6:project(walk,r6),candidate:project(walk,livingRig)},null,2))
