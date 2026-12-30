// Freeze each workshop pose, exercise every LOD using the same H-key path.
// Do not compare matching JPEG pixels across changing outdoor light.
const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log})=>{
 const select=(id,v)=>p.locator('#fit-'+id).selectOption(String(v),{force:true,timeout:4000})
 await key('h')
 const snaps=log.poses=[]
 for(const [suit,action,age] of [['town','静立',1],['guard','行走',3.5],['mounted','行礼',1.46],['porter','挑担',2.45],['asagi','正坐',3.95],['ume','盘坐',3.95],['priest','静立',2.72],['smith','锻打',2.26],['bow','行走',3.44],['ronin','行礼',1.35]]){
  await select('suit',suit);await select('motion',action)
  for(let lod=0;lod<4;lod++){
   await select('level',lod)
   await p.evaluate(([age,lod])=>{
    const f=life.fitting
    Object.assign(f.state,{paused:true,age})
    f.frame(3.68,.91,[.14,-1.38,2.6,-.83][lod])
   },[age,lod])
   await shot('body'+snaps.length,182)
   const q=await p.evaluate(()=>{
    const f=life.fitting,a=f.actor
    return {age:f.state.age,action:a.motion,items:a.suit.items,id:a.suit.preset,lod:a.lod,mask:a.suit.mask}
   })
   snaps.push(q)
   assert.equal(q.action,action)
   assert.equal(q.id,suit)
   assert.equal(q.lod,lod)
   assert.equal(q.age,age)
  }
 }
 assert(!log.errors.length)
}
