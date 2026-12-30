const assert=require('node:assert/strict')
module.exports=async({p,shot,log})=>{
 const pose=()=>p.evaluate(()=>life.near.filter(a=>a.journey).map(a=>[a.uid,a.name,a.action,a.activity,a.wait,a.angle,a.x,a.y]))
 log.people=[]
 await shot('road')
 await p.waitForFunction(()=>life.trail?.activity==='参拜'&&life.trail.wait>0,null,{timeout:51000})
 for(let i=0;i<13;i++){
  if(i===1||i===6||i===10)await p.evaluate(side=>life.watch(life.byId.get('R60003'),side),i===1?1:i===6?-1:0)
  await shot('worship'+i,i===0?0:i===5?2600:790)
  log.people.push(await pose())
 }
 await shot('return',3800)
 assert(log.people.some(list=>list.some(([id,,action])=>id==='R60003'&&action==='参拜')))
}
