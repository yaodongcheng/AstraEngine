const assert=require('node:assert/strict')
module.exports=async({p,shot,log,key,wait})=>{
 await key('h')
 const collect=async(tag,t)=>{
  await shot(tag,t)
  const row=await p.evaluate(()=>{
   const a=life.trail
   return {id:a.uid,state:a.state,action:a.activity,x:a.x,y:a.y,sleep:a.sleep,rest:a.restWeight,night:life.nightLamp&&[...life.nightLamp],clock:life.hourNow}
  })
  ;(log.phases??=[]).push(row)
 }
 await collect('late',800)
 await collect('settling',4200)
 await collect('sitting',4800)
 await p.waitForFunction(()=>life.trail.sleep>.8,null,{timeout:10500})
 await collect('sleep',700)
 for(const [id,h,t] of [['dawn',5.5,980],['awake',6.5,3600],['back',8.5,5500],['work',9,4500]]){
  await p.evaluate(h=>life.hour(h),h)
  await collect(id,t)
 }
 assert(log.phases.some(r=>r.sleep>.8))
 assert.equal(log.phases.at(-1).state,'open')
}
