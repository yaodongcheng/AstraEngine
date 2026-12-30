// inspect.cjs <pw> <new candidate> gait 'people=200&light=0' motion-walk
// Observe actual skin matrices, with no pose resampling or movement commands.
module.exports=async({p,key,shot,log,sequence})=>{
 await key('h')
 await p.evaluate(track=>{
  if(life.fitting)throw Error('Requires city mode')
  const rig=life.rig,read=rig.sample,contact=rig.contacts,{index}=rig.human
  const frames=[],previous=new Map(),fresh=new WeakSet()
  let sampler,points
  // Keep a stable function identity. The rig recognizes repeated samples
  // by the terrain callback as well as position, phase and heading.
  function measuredGround(x,y){
   const z=sampler(x,y)
   points.push(x,y,z)
   return z
  }
  window.endMotionSurvey=()=>{rig.sample=read;rig.contacts=contact;delete window.endMotionSurvey;return frames}
  rig.contacts=function(a,ground){
   let value
   if(track&&a===life.trail){
    sampler=ground
    points=[]
    value=contact.call(this,a,measuredGround)
   }else value=contact.call(this,a,ground)
   fresh.add(a)
   return value
  }
  rig.sample=function(a,t,still){
   const m=read.call(this,a,t,still)
   const contacted=fresh.delete(a)
   if(still||a.motion||!a.uid||a.lod||!a.rank)return m
   const c=Math.cos(a.angle),d=Math.sin(a.angle)
   const at=(name,x,y,z)=>{
    const i=index[name]*16
    return [0,1,2].map(j=>m[i+12+j]+x*m[i+j]+y*m[i+j+4]+z*m[i+j+8])
   }
   const feet=[],hands=[]
   for(const s of [-1,1]){
    const side=s<0?'_l':'_r'
    const [x,y,z]=at('foot'+side,s*.103,.105,0)
    feet.push([a.x+a.width*(d*x+c*y),a.y+a.width*(-c*x+d*y),a.z+a.height*z])
    hands.push(at('hand'+side,s*.264,.069,.739))
   }
   const record={uid:a.uid,frame:templeStats.frames,t,feet,hands,role:a.role,activity:a.activity,tool:a.handTool,
    poseLOD:a.poseLOD,visible:a.poseVisible,contacted,lastTick:a.lastTick,width:a.width,height:a.height,
    floor:[a.contactL,a.contactR],slope:[a.pitchL,a.pitchR],
    x:a.x,y:a.y,z:a.z,angle:a.angle,rate:a.turnRate||0,stride:a.stride,phase:a.phase,speed:a.speed,m:a.strength}
   if(track){
    record.focus=a===life.trail
    if(record.focus&&contacted)record.terrain=points
    record.cart=!!a.cart
    record.inputs={rank:a.rank,age:a.age,carry:!!a.carry,inside:!!a.inside,
     suit:{prop:a.suit?.prop,yokeProp:a.suit?.yokeProp,yokeBase:a.suit?.yokeBase}}
    if(a.yoke){
     const {phase,duration,elapsed,x,y,z,loaded,angle}=a.yoke
     record.inputs.yoke={phase,duration,elapsed,x,y,z:z-a.z,loaded,angle}
    }
    record.heading=[];record.heel=[];record.knees=[]
    for(const s of [-1,1]){
     const side=s<0?'_l':'_r',i=index['foot'+side]*16
     const [x,y,z]=at('foot'+side,s*.103,-.065,0)
     record.heel.push([a.x+a.width*(d*x+c*y),a.y+a.width*(-c*x+d*y),a.z+a.height*z])
     record.heading.push(a.angle+Math.atan2(-m[i+4],m[i+5]))
     record.knees.push(at('calf'+side,s*.103,0,.464))
    }
    record.pelvis=at('pelvis',0,0,.887)
   }
   const prev=previous.get(a)
   if(prev&&prev.t<t&&t-prev.t<=.145){
    record.dt=t-prev.t
    record.mm=feet.map(([x,y],k)=>Math.hypot(x-prev.feet[k][0],y-prev.feet[k][1])*1000)
    record.stop=Math.max(prev.speed,a.speed)<.3&&record.m>.01&&record.m<.55&&a.speed<=prev.speed
    record.pivot=Math.abs(record.rate)>1.4&&Math.max(prev.speed,a.speed)<.22
   }
   previous.set(a,record);frames.push(record)
   return m
  }
 },!!sequence)
 log.walkTargets=[]
 try{
  if(sequence)return await sequence()
  await shot('街心',470)
  for(const mode of ['徒步','转身','负重']){
   const target=await p.evaluate(mode=>{
    const [x,y]=templeStats.eye,dist=a=>Math.hypot(x-a.x,y-a.y)
    const moving=life.near.filter(a=>a.rank&&!a.cart&&!a.inside&&a.speed>.28&&dist(a)<23)
    const matches=moving.filter(a=>mode==='负重'?a.carry||a.handTool:!a.carry&&!a.handTool)
    const cost=a=>dist(a)-(mode==='转身'?3*Math.abs(a.turnRate||0):.5*a.speed)
    const a=(matches.length?matches:moving).sort((a,b)=>cost(a)-cost(b))[0]
    if(!a)return null
    life.watch(a,mode==='负重'?-1.22:1.41)
    return {uid:a.uid,role:a.role,activity:a.activity,tool:a.handTool,speed:a.speed,rate:a.turnRate,matches:matches.length}
   },mode)
   log.walkTargets.push({mode,target})
   if(!target)continue
   await shot(mode+'侧面',210)
   await p.evaluate(uid=>{
    const actor=life.byId.get(uid),group=document.getElementById('group'),select=document.getElementById('resident')
    group.value=String(5+actor.rank);group.dispatchEvent(new Event('change'))
    select.value=uid;select.dispatchEvent(new Event('change'))
    document.getElementById('trail').click()
    if(life.trail!==actor)throw Error('Register follow failed '+uid)
   },target.uid)
   for(let i=0;i<3;i++)await shot(mode+i,i===0?280:590)
  }
 }finally{
  const frames=await p.evaluate(()=>window.endMotionSurvey()),segments=[],byId=new Map()
  for(const f of frames){
   const pass=Math.floor(2*f.phase),q=f.phase-pass*.5,foot=f.feet[1-pass%2]
   let seg=byId.get(f.uid)
   if(!seg||pass!==seg.pass||!f.dt){
    seg={uid:f.uid,pass,q0:q,n:0,start:foot,maxMm:0,rate:0,lowestSpeed:99,t0:f.t}
    byId.set(f.uid,seg);segments.push(seg)
   }
   seg.q=q;seg.n++;seg.t=f.t
   seg.rate=Math.max(seg.rate,Math.abs(f.rate));seg.lowestSpeed=Math.min(seg.lowestSpeed,f.speed)
   seg.maxMm=Math.max(seg.maxMm,1000*Math.hypot(foot[0]-seg.start[0],foot[1]-seg.start[1]))
  }
  const stats=vals=>{
   vals.sort((a,b)=>a-b)
   return {n:vals.length,median:vals[Math.floor(vals.length*.5)]??null,p95:vals[Math.ceil(.95*vals.length)-1]??null,max:vals.at(-1)??null}
  }
  const full=segments.filter(s=>s.q0<=.08&&s.q>=.42&&s.n>=5),pairs=frames.filter(f=>f.dt)
  const drift=data=>stats(data.map(s=>s.maxMm))
  const step=data=>stats(data.map(f=>Math.min(...f.mm)))
  const digest={samples:frames.length,residents:byId.size,dtMs:stats(pairs.map(f=>f.dt*1000)),stanceMm:drift(full),
   steadyMm:drift(full.filter(s=>s.rate<.2&&s.lowestSpeed>.7)),turningMm:drift(full.filter(s=>s.rate>1.4)),
   partialMm:drift(segments.filter(s=>s.q0>.08||s.q<.42||s.n<5)),
   stopMinStepMm:step(pairs.filter(f=>f.stop)),pivotMinStepMm:step(pairs.filter(f=>f.pivot))}
  console.log('gait',digest)
  log.walk={definition:'All actors with nominal LOD0, including lower-rate reflection/shadow updates. Skin marker ±103,105,0 mm. Interval coverage .08..42, 5 frames, gaps <=145 ms. Phase interval can span several yaw pivot steps. MinStep is the smaller of both foot XY displacements between adjacent sampled frames.',digest,segments,frames}
  log.walk.audit=require('./motion-gait-audit.cjs')(log.walk)
  console.log('visible',log.walk.audit.bySource?.visible)
 }
}
