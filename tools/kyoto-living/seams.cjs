const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log})=>{
 const select=(id,v)=>p.locator('#fit-'+id).selectOption(v,{force:true,timeout:3200})
 await key('h')
 log.seams=[]
 for(const [id,action] of [['ume','盘坐'],['ai','正坐'],['ai','盘坐'],['ume','正坐'],['asagi','盘坐'],['asagi','正坐']]){
  await select('suit',id);await select('motion',action)
  for(const [age,d,z,yaw] of [[1.3,3.12,.64,.54],[1.55,3.12,.64,.54],[1.85,3.12,.64,.54],[2.1,3.12,.64,.54],[4,3.12,.64,.54],[4,2.54,.5,-1.37],[4,2.24,.38,0],[4,2.24,.38,-.54]]){
   await p.evaluate(([age,d,z,yaw])=>{
    const f=life.fitting;f.state.paused=true;f.state.age=age;f.frame(d,z,yaw)
   },[age,d,z,yaw])
   await shot('knee'+log.seams.length,205)
   const info=await p.evaluate(()=>{const f=life.fitting,a=f.actor
    return {age:f.state.age,action:a.motion,items:a.suit.items,id:a.suit.preset,lod:a.lod}})
   log.seams.push(info)
   assert.equal(info.action,action)
   assert.equal(info.age,age)
   assert.equal(info.id,id)
  }
 }
}
