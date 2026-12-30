const assert=require('node:assert/strict')
module.exports=async({p,log,shot,wait})=>{
 const fit=log.query.includes('fit')
 log.track=[]
 const snap=async(id,delay=0)=>{
  await shot(id,delay)
  log.track.push(await p.evaluate(()=>{
   const a=life.trail||life.actors[0]
   return {id:a.uid,name:a.name,pos:[a.x,a.y,a.z,a.angle],t:life.clock,age:a.motionTime,act:a.activity,home:a.home,job:a.work,
    board:a.biz.floorZ,lying:a.lying,roll:a.bedRoll,bedAngle:a.bedAngle,placement:a.bedding,sleep:a.sleep,pose:a.motion,rest:a.restWeight,placed:a.suit?.bedding,
    attachment:a.suit?.selected,frames:templeStats.frames}
  }))
 }
 if(!fit)await p.waitForFunction(()=>life.trail.restWeight>.02,null,{timeout:32000})
 for(let i=0;i<(fit?34:24);i++)await snap('rest'+i,i===0?0:fit?394:431)
 if(!fit){
  await p.evaluate(()=>life.hour(8.7))
  for(let i=0;i<17;i++)await snap('wake'+i,320)
  await wait(1750);await snap('after')
 }
 const rows=log.track
 console.log(rows.map(r=>[r.t.toFixed(2),r.act,r.lying,r.placed]))
 if(!fit){
  const region=rows.filter(r=>r.lying===1)
  assert(region.length)
  assert(region.every(r=>r.placed&&r.pos.every((n,i)=>Math.abs(n-region[0].pos[i])<.005)))
  const last=rows.at(-1)
  assert(!last.lying&&!last.placed&&!last.placement&&!last.rest)
 }else assert(rows.some(r=>r.pose==='侧卧'&&r.placed))
}
