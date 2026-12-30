const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log,wait})=>{
 const start=await p.evaluate(()=>life.clock)
 log.eaves=[]
 const observe=async (i,gap)=>{
  await wait(gap)
  const sample=await p.evaluate(()=>{
   const {eaveTalks,waterTurns,rainOrders,rainReturns,rainReleased,bridgeContinuations}=life.info
   const a=life.trail,b=life.social(a)?.peer
   const view=a=>a&&({uid:a.uid,x:a.x,y:a.y,angle:a.angle,state:a.state,task:a.activity,until:a.eaveUntil,phase:a.bond?.phase,shelter:a.shelter?.id})
   return {t:life.clock,eaveTalks,waterTurns,rainOrders,rainReturns,rainReleased,bridgeContinuations,a:view(a),b:view(b),climate:templeStats.climate}
  })
  log.eaves.push(sample)
  await shot('phase'+i,4)
 }
 await observe(0,60)
 if(!log.query.includes('showerTour'))await key('y')
 for(let j=1;j<=19;j++)await observe(j,j<=5?800:1250)
 if(!log.query.includes('showerTour'))await p.evaluate(()=>document.getElementById('sky').click())
 for(let j=20;j<=31;j++)await observe(j,1150)
 const pairs=log.eaves.filter(s=>s.a.until>s.t&&s.b?.until>s.t)
 console.log(start,pairs.length,log.eaves.at(-1))
 assert(log.eaves.some(s=>s.rainOrders>0))
 assert(pairs.length>0)
 assert(log.eaves.at(-1).rainReturns>0)
}
