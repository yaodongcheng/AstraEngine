// Run via inspect.cjs on the real city (light=0). With &fit=1, inspect
// fixed points in the workbench instead. Never advance AI or sample a rig
// from this observer. Retain even incomplete support intervals in the report.
module.exports=async({p,key,shot,log})=>{
 await key('h')
 if(await p.evaluate(()=>!!life.fitting)){
  const select=(id,v)=>p.locator('#fit-'+id).selectOption(v,{force:true,timeout:5000})
  await p.evaluate(()=>{life.fitting.state.paused=true})
  log.poses=[]
  for(const [motion,yaw,d,z,times] of [
   ['挑担',-1.04,4.1,.93,[0,.31,.61]],
   ['挑担',-.67,1.36,1.35,[.23]],
   ['蹲下',-1.30,3.92,.82,[0,1,2]],
   ['起身',-1.30,3.92,.82,[0,1.25,2.5]],
   ['泼水',-1.25,3.95,.88,[0,.4,.8,1.23]],
   ['锻打',-.88,3.71,.97,[0,.55,Math.PI/3.61,1.12]],
   ['推车',-1.06,4.51,.88,[.44]],
   ['扫地',.53,4,.87,[.35,1.63]]
  ]){
   await select('motion',motion)
   for(const age of times){
    const id=motion+'-'+log.poses.length
    await p.evaluate(([d,z,yaw,age])=>{
     const f=life.fitting
     f.frame(d,z,yaw);f.state.age=age
    },[d,z,yaw,age])
    await p.waitForFunction(([age,m])=>life.fitting.actor.motionTime===age&&life.fitting.actor.motion===m,[age,motion],{timeout:4000})
    await shot(id,145)
    log.poses.push({id,d,z,yaw,age,...await p.evaluate(()=>{
     const {poseTime,handTool,poseState,portrait,height,width}=life.fitting.actor
     return {poseTime,handTool,poseState,portrait,height,width}
    })})
   }
  }
  return
 }
 await p.evaluate(()=>{
  const rig=life.rig,read=rig.sample,{index}=rig.human
  const segments=[],active=new Map()
  window.measureStance=()=>{
   rig.sample=read
   delete window.measureStance
   return segments
  }
  rig.sample=function(a,t,still){
   const skin=read.call(this,a,t,still)
   if(a.lod||!a.uid||still||a.motion||!(a.speed>.09))return skin
   const {phase,width,height,angle}=a
   const pass=Math.floor(2*phase),side=pass%2?'l':'r'
   const i=index['foot_'+side]*16,x=side==='l'?-.103:.103
   // Ball of the sole in the logical foot frame. This is a marker on
   // the final skinning matrix, not a collision test with terrain triangles.
   const at=d=>x*skin[i+d]+.105*skin[i+4+d]+skin[i+12+d]
   const c=Math.cos(angle),s=Math.sin(angle)
   const X=a.x+width*(s*at(0)+c*at(1)),Y=a.y+width*(-c*at(0)+s*at(1)),Z=a.z+height*at(2)
   const q=phase-pass*.5
   let b=active.get(a)
   if(!b||b.pass!==pass||t-b.t>.145||t<b.t){
    b={uid:a.uid,activity:a.activity,tool:a.handTool,pass,side,t0:t,q0:q,X,Y,Z,
     frames:0,turn:0,travel:0,rise:0,minSpeed:a.speed,maxSpeed:a.speed}
    active.set(a,b);segments.push(b)
   }
   b.frames++;b.t=t;b.q=q
   b.minSpeed=Math.min(b.minSpeed,a.speed);b.maxSpeed=Math.max(b.maxSpeed,a.speed)
   b.turn=Math.max(b.turn,Math.abs(a.turnRate||0))
   b.travel=Math.max(b.travel,1000*Math.hypot(X-b.X,Y-b.Y))
   b.rise=Math.max(b.rise,1000*Math.abs(Z-b.Z))
   return skin
  }
 })
 try{
  await shot('路口',650)
  await key('v')
  for(let i=0;i<6;i++)await shot('跟随-'+i,i===0?800:510)
  await key('v')
  await key('j')
  await shot('店前',940)
 }finally{
  const segments=await p.evaluate(()=>window.measureStance())
  const full=segments.filter(b=>b.q0<=.08&&b.q>=.42&&b.frames>=5)
  const stats=list=>{
   const vals=list.map(b=>b.travel).sort((a,b)=>a-b)
   return {count:vals.length,p50mm:vals[Math.floor(.5*vals.length)]??null,
    p95mm:vals[Math.ceil(.95*vals.length)-1]??null,maxMm:vals.at(-1)??null}
  }
  const stable=b=>b.turn<.2&&b.maxSpeed-b.minSpeed<.08
  log.stance={definition:'LOD0, speed > .09 m/s, skin foot at (+/-103,105,0) mm. Near-complete stance starts by .08 and ends after .42, at least five samples, gaps <=145 ms. Distances in mm.',
   all:stats(full),steady:stats(full.filter(stable)),changing:stats(full.filter(b=>!stable(b))),
   incomplete:stats(segments.filter(s=>!full.includes(s))),segments}
  console.log('stance',log.stance.all,log.stance.steady,log.stance.changing)
 }
}
