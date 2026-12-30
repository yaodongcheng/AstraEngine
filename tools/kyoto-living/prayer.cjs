const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log,wait})=>{
 const fit=await p.evaluate(()=>!!life.fitting)
 if(fit)await key('h')
 log.acts=[]
 const sample=async label=>{
  await shot(label,5)
  const q=await p.evaluate(()=>{
   const a=life.fitting?.actor||life.trail,peer=life.byId.get(a.rite?.peer)
   const view=r=>r&&{uid:r.uid,name:r.name,role:r.role,tool:r.handTool,kind:r.rite?.kind,action:r.activity,
    x:r.x,y:r.y,z:r.z,angle:r.angle,eyes:r.facial?.blink,mouth:r.facial?.jaw,close:r.facial?.near,gear:r.suit?.items,
    duty:r.rite,pose:life.rig.ritePose(r,r.motionTime)}
   return {actor:view(a),peer:view(peer),clock:life.clock,frame:templeStats.frames}
  })
  log.acts.push(q)
  return q.actor
 }
 await sample('start')
 if(fit){
  const angles=log.query.includes('underHat')?[[1.1,1.398,-.25,-.51],[1.32,1.26,.47,-.35]]:
   [[2.28,1.14,.43],[1.07,1.34,-.34],[1.23,1.01,1.31]]
  for(const [i,cam] of angles.entries()){
   const t=await p.evaluate(cam=>{life.fitting.frame(...cam);return Math.ceil(life.fitting.state.age/10)*10},cam)
   for(const [j,d] of [.16,.71,1.22,2.33,3.1,3.8,4.23,5.46,6.4,7.41,8.82,9.65].entries()){
    await p.waitForFunction(t=>life.fitting.state.age>=t,t+d)
    await sample('fit'+i+'-'+j)
   }
  }
 }else{
  let start=Date.now(),last=0,i=0,active=false
  while(Date.now()-start<68000){
   const r=await p.evaluate(()=>[life.clock,life.trail.rite?.kind])
   if(r[1]&&!active||r[0]-last>(r[1]==='bow'?.23:r[1]?.71:3.45)){
    await sample('stage'+i++);last=r[0]
   }
   if(active&&!r[1])break
   if(r[1])active=true
   await wait(65)
  }
  await wait(920)
  await sample('end')
 }
 const chanting=log.acts.filter(q=>q.actor.pose?.kind==='chant')
 if(fit||log.query.includes('61902')){
  assert(chanting.length>=8)
  assert(chanting.some(q=>q.actor.tool==='juzu'&&q.actor.close&&q.actor.mouth>.06))
 }else{
  const pair=log.acts.filter(q=>q.actor.kind==='bow'&&q.peer?.duty?.peer===q.actor.uid)
  assert(pair.length>=4)
  assert(pair.every(q=>q.peer.uid===q.actor.duty.peer&&Math.hypot(q.actor.x-q.peer.x,q.actor.y-q.peer.y)<2.5))
 }
}
