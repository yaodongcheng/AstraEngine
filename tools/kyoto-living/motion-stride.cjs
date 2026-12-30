// Browser observation and flat-ground counterfactual use exactly the same
// sampled actors, clocks, positions, headings and visibility flags.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const anim=require('@astra/engine/animation'),{humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const h=humanoid(),flat=()=>0
const {hypot,abs,min,max,cos,sin,PI,atan2}=Math
function archived(dir='r16'){
 const text=fs.readFileSync(path.join(root,dir,'京之町.html'),'utf8').replaceAll('\r','')
 const start=text.indexOf('function livingRig('),end=text.indexOf('\n}\n',start)
 assert(start>0&&end>start)
 return new Function('return '+text.slice(start,end+2))()
}
function load(dir='r10'){
 return JSON.parse(fs.readFileSync(dir.endsWith('.json')?dir:path.join(root,dir,'gait/report.json'),'utf8')).walk.frames
}
const round=x=>Math.round(x*1000)/1000
function stats(rows){
 if(!rows.length)return null
 rows.sort((a,b)=>a-b)
 const at=p=>round(rows[Math.ceil(p*rows.length)-1])
 return {n:rows.length,p50:at(.5),p95:at(.95),p99:at(.99),max:at(1)}
}
const visible=f=>f.contacted&&f.visible&&f.poseLOD===0
const diff=(x,y)=>1000*hypot(x[0]-y[0],x[1]-y[1])
function player(factory){
 const rig=factory(anim,h),actors=new Map()
 return (f,observe)=>{
  if(!actors.has(f.uid))actors.set(f.uid,{uid:f.uid,id:+f.uid.slice(1)})
  const a=actors.get(f.uid)
  Object.assign(a,{x:f.x,y:f.y,z:0,angle:f.angle,phase:f.phase,speed:f.speed,stride:f.stride,lastTick:f.lastTick,
   width:f.width,height:f.height,activity:f.activity,role:f.role,handTool:f.tool,strength:f.m,
   turnRate:f.rate,poseLOD:f.poseLOD,cart:f.cart??(f.activity==='推车'),lod:0})
  if(f.inputs)Object.assign(a,f.inputs)
  if(f.contacted)rig.contacts(a,flat)
  else a.contactL=a.contactR=a.pitchL=a.pitchR=a.slope=0
  if(f.replaySurface&&f.contacted){
   ;[a.contactL,a.contactR]=f.floor
   ;[a.pitchL,a.pitchR]=f.slope
   a.slope=a.contactR-a.contactL
  }
  const m=rig.sample(a,f.t)
  if(observe)observe(f,a,m)
 }
}
function timings(source){
 const samples=source.slice(0,4096),methods=[archived(),livingRig],us=[[],[]]
 for(let i=0;i<5;i++)for(const j of i%2?[1,0]:[0,1]){
  const play=player(methods[j]),start=performance.now()
  for(const f of samples)play(f)
  if(i)us[j].push((performance.now()-start)*1000/samples.length)
 }
 return {samples:samples.length,unit:'us per sample, includes input copy and flat contacts',r16:stats(us[0]),current:stats(us[1])}
}
function project(source,factory=livingRig,probe){
 const play=player(factory),output=[]
 function observe(f,a,m){
  const c=cos(a.angle),d=sin(a.angle)
  if(probe)probe(f,a,m)
  const feet=[],heel=[],heading=[],knees=[]
  for(const s of [-1,1]){
   const k=16*h.index[s<0?'foot_l':'foot_r']
   function mark(y){
    const v=j=>m[k+12+j]+s*.103*m[k+j]+y*m[k+j+4]
    const X=v(0),Y=v(1)
    return [a.x+a.width*(d*X+c*Y),a.y+a.width*(-c*X+d*Y),a.height*v(2)]
   }
   feet.push(mark(.105))
   heel.push(mark(-.065))
   heading.push(a.angle+atan2(-m[k+4],m[k+5]))
   const l=16*h.index[s<0?'calf_l':'calf_r']
   knees.push([0,1,2].map(j=>m[l+12+j]+s*.103*m[l+j]+.464*m[l+j+8]))
  }
  const i=h.index.pelvis*16
  const pelvis=[0,1,2].map(j=>m[i+12+j]+.887*m[i+8+j])
  output.push({...f,feet,heel,heading,knees,pelvis,z:0,floor:f.replaySurface?f.floor:[0,0],slope:f.replaySurface?f.slope:[0,0]})
 }
 for(const f of source)play(f,observe)
 return output
}
function inspect(frames,focus=false){
 const prior=new Map(),grounded=new Map(),raw={},worst={},over={},modeCounts={}
 let pairs=0,count=0,cuts=0
 function add(k,v,f,threshold=Infinity,side=-1){
  if(!raw[k])raw[k]=[]
  raw[k].push(v)
  if(v>threshold)over[k]=(over[k]||0)+1
  if(!worst[k]||worst[k][0]<v)worst[k]=[v,f.uid,f.frame,side]
 }
 function clearance(f,k,front=true){
  const y=front?.105:-.065,m=front?f.feet:f.heel
  return 1000*(m[k][2]-f.z-f.height*(f.floor[k]+y*Math.tan(f.slope[k]||0)))
 }
 for(const f of frames){
  if(focus&&!f.focus)continue
  const p=prior.get(f.uid)
  prior.set(f.uid,f)
  if(!visible(f))continue
  count++
  if(!p||!visible(p)||p.frame!==f.frame-1||f.t-p.t>.075||f.t<=p.t){
   grounded.delete(f.uid);cuts++;continue
  }
  const rate=abs(f.rate),dt=f.t-p.t,phase=f.phase
  const state=f.speed<.2&&rate>1?'pivot':f.speed<.15&&f.m<.01?'still':rate>1.4?'corner':
    f.speed<.7||abs(f.speed-p.speed)/dt>2?'change':'walk'
  pairs++;modeCounts[state]=(modeCounts[state]||0)+1
  const travel=(f.x-p.x)*cos(f.angle)+(f.y-p.y)*sin(f.angle)
  add('backwards',max(0,-travel)*1000,f,1)
  const step=f.feet.map((v,k)=>diff(v,p.feet[k]))
  // At very low turn rates every single frame may look acceptable
  // while an uninterrupted planted foot slides ten centimetres.
  if(!grounded.has(f.uid))grounded.set(f.uid,[null,null])
  const anchors=grounded.get(f.uid)
  const stationary=p.speed<.01&&f.speed<.01&&hypot(f.x-p.x,f.y-p.y)<.0001
  add('minimum',min(...step),f,4)
  add(state+'Min',min(...step),f,4)
  add('swing',max(...step),f,100)
  add('swingSpeed',max(...step)*.001/dt,f,6)
  if(f.pelvis)add('hipZ',1000*abs(f.pelvis[2]-p.pelvis[2]),f,20)
  let supported=false
  for(let k=0;k<2;k++){
   const z=clearance(f,k),near=z<8&&clearance(p,k)<8
   if(stationary&&near){
    anchors[k]??=p.feet[k]
    add('restDrift',diff(f.feet[k],anchors[k]),f,20,k)
   }else anchors[k]=null
   const q=(phase+(k===0?.5:0))%1
   add('penetrate',max(0,-z),f,4,k)
   if(f.heading){
    const delta=f.heading[k]-p.heading[k]
    add('yaw',abs(atan2(sin(delta),cos(delta)))*180/PI,f,15,k)
    add('twist',abs(f.heading[k]-f.angle)*180/PI,f,45,k)
    if(f.knees)add('knee',1000*hypot(...f.knees[k].map((x,j)=>x-p.knees[k][j])),f,60,k)
   }
   if(!near)continue
   supported=true
   add('near',step[k],f,12,k)
   add(state+'Near',step[k],f,12,k)
   if(q<.08||q>.92)add('touchdown',step[k],f,12,k)
   if(q>.42&&q<.58)add('release',step[k],f,12,k)
   if(q>=.08&&q<=.42)add('stance',step[k],f,12,k)
   if(f.heel&&clearance(f,k,false)<8&&clearance(p,k,false)<8){
    add('heel',diff(p.heel[k],f.heel[k]),f,12,k)
   }
  }
  if(!supported)add('unsupported',min(clearance(f,0),clearance(f,1)),f,8)
 }
 const metrics={}
 for(const [k,v] of Object.entries(raw)){
  const [peak,...id]=worst[k]
  metrics[k]={...stats(v),over:over[k]||0,worst:id}
 }
 return {count,pairs,cuts,modeCounts,metrics}
}
module.exports={archived,load,project,inspect,stats,visible}
if(require.main===module){
 const dir=process.argv[2]||'r10',source=load(dir)
 if(process.argv.includes('--cost'))return console.log(timings(source))
 const focus=process.argv.includes('--focus')
 const out={source:dir,focus,observed:inspect(source,focus),r16:inspect(project(source,archived()),focus),current:inspect(project(source),focus)}
 if(process.argv.includes('--json'))console.log(JSON.stringify(out,null,2))
 else{
  console.log(dir,out.current.pairs,out.current.modeCounts)
  for(const k of Object.keys(out.current.metrics)){
   const fmt=({metrics:m})=>m[k]?[m[k].p95,m[k].p99,m[k].max,m[k].over].join('/'):'—'
   console.log(k,fmt(out.observed),fmt(out.r16),fmt(out.current),out.current.metrics[k].worst.join(':'))
  }
 }
}
