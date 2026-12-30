const assert=require('node:assert/strict')
module.exports=async({p,log,shot})=>{
 await p.evaluate(()=>{
  window.trailRows=[]
  let last=0
  function step(){
   const a=life.trail,eye=templeStats.eye
   if(!a||templeStats.frames===last)return requestAnimationFrame(step)
   last=templeStats.frames
   const dx=eye[0]-a.x,dy=eye[1]-a.y,d=Math.hypot(dx,dy)
   let nearest=10,uid=null
   for(const b of life.near){
    if(b===a||Math.abs(b.z-a.z)>.66)continue
    const u=b.x-a.x,v=b.y-a.y,k=(u*dx+v*dy)/(d*d)
    if(k<=.055||k>=1.08)continue
    const r=Math.hypot(u-k*dx,v-k*dy)
    if(r<nearest){nearest=r;uid=b.uid}
   }
   trailRows.push({f:last,t:life.clock,a:a.uid,at:[a.x,a.y,a.z],activity:a.activity,eye:eye.slice(),d,nearest,uid,prop:a.suit?.prop})
   if(trailRows.length<4000)requestAnimationFrame(step)
  }
  step()
 })
 await shot('first',160)
 for(let i=0;i<16;i++)await shot('watch'+i,1660)
 log.track=await p.evaluate(()=>trailRows)
 const rows=log.track
 assert(rows.length>130)
 const jumps=rows.slice(1).map((r,i)=>Math.hypot(...r.eye.map((v,j)=>v-rows[i].eye[j])))
 log.analysis={frames:rows.length,central:rows.filter(r=>r.nearest<.26).length,shoulder:rows.filter(r=>r.nearest<.43).length,
  jumps:jumps.filter(x=>x>.35).length,max:Math.max(...jumps),id:rows[0].a}
 console.log('tracking',log.analysis)
}
