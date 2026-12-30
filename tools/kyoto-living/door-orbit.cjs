// Follow a live cloth delivery. No changes to eye, actors, tree visibility or clock.
const assert=require('node:assert/strict')
module.exports=async({p,shot,key,log})=>{
 await key('h')
 await p.evaluate(()=>{
  const a=window.routeWatch=[]
  function tick(){
   const r=life.trail,e=templeStats.eye,t=life.clock,x=r.x,y=r.y
   a.push({t,x,y,eye:e.slice(),d:Math.hypot(x-e[0],y-e[1]),action:r.activity,holder:r.exchange?.holder,paid:r.exchanges,inside:r.inside?.id,...life.orbit})
   if(t<62)requestAnimationFrame(tick)
  }
  tick()
 })
 const times=[2,5,8,11,13,14,15,16,17,18,18.5,19,19.5,20,20.5,21,21.5,22,22.5,23,23.5,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,50,52,55,58,60]
 for(const t of times){
  await p.waitForFunction(t=>life.clock>=t,t,{timeout:12000})
  await shot('t'+t,0)
 }
 const rows=log.rows=await p.evaluate(()=>routeWatch)
 const duration=f=>rows.slice(1).reduce((s,q,i)=>f(q)?s+q.t-rows[i].t:s,0)
 console.log(log.summary={count:rows.length,tree:duration(q=>q.after<0),close:duration(q=>q.d<1.12),shift:duration(q=>q.shift>.001),
  paid:rows.find(q=>q.paid)?.t,held:duration(q=>q.holder),first:rows.find(q=>q.inside)?.t,minimum:Math.min(...rows.map(q=>q.d))})
 assert(rows.every(q=>Number.isFinite(q.after))&&rows.at(-1).paid&&rows.some(q=>q.inside)&&!log.errors.length)
}
