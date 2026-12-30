module.exports=async({p,shot,log,key,wait})=>{
 await key('h')
 log.posture=[]
 await p.evaluate(()=>life.fitting.state.paused=true)
 for(const [i,action] of ['正坐','盘坐','打盹','挑担'].entries()){
  const fit=(k,v)=>p.locator('#fit-'+k).selectOption(v,{force:true,timeout:4500})
  await fit('suit',i===2?'ume':'rice')
  await fit('motion',action)
  const frames=i===3?[[.22,-.67,1.35,1.36]]:[[0,.15,.9,3.86],[.9,-1.2,.83,3.8],[1.6,-1.27,.74,3.54],[2.7,.28,.65,3.2],[4,-1.35,.66,3.18],[4,.05,.92,1.28],[6.85,.95,.8,3.8]]
  for(const [t,a,z,d] of frames){
   await p.evaluate(([t,a,z,d])=>{life.fitting.state.age=t;life.fitting.frame(d,z,a)},[t,a,z,d])
   await shot('pose'+log.posture.length,230)
   log.posture.push({action,t,a,z,d,...await p.evaluate(()=>{
    const {sleep,handTool,poseState,motionTime,motion}=life.fitting.actor
    return {sleep,handTool,poseState,motionTime,motion}
   })})
  }
 }
}
