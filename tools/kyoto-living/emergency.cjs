module.exports=async({p,key,wait,shot,log})=>{
 const read=()=>p.evaluate(()=>{
  const sim=life
  return {time:sim.incident.age,events:sim.incident.events,sites:sim.incident.state(),info:sim.info,
   rescue:sim.actors.filter(a=>a.rescue||['R10001','R10003'].includes(a.uid)).map(a=>[a.uid,a.activity,a.well,a.x,a.y,a.bucket,a.target,a.path.length])}
 })
 const trace=log.trace=[]
 await shot('start')
 await key('h')
 for(let j=0;j<64;j++){
  const snapshot=await read()
  trace.push(snapshot)
  if(j%5===0||j<3){
   console.log(j,snapshot.time,snapshot.info.rescues,snapshot.info.fleeing,snapshot.info.firePower,snapshot.rescue.map(x=>x.slice(0,3)))
   await shot('alarm'+j,40)
  }
  if(snapshot.time>=54||(!snapshot.sites&&snapshot.time>5))break
  await wait(945)
 }
 if((await read()).sites)await p.evaluate(()=>life.incident.extinguish())
 await shot('reset',1500)
 log.final=await read()
}
