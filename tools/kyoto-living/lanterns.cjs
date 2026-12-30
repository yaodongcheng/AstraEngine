const assert=require('node:assert/strict')
module.exports=async({p,shot,log})=>{
 log.stations=[]
 const record=async name=>{
  await shot(name,710)
  const r=await p.evaluate(()=>({count:life.lightCount,h:life.hourNow,lamp:[...life.lamp],rear:[...life.nightLamp],street:[...life.streetFire],face:[...life.streetFace]}))
  log.stations.push({name,...r})
 }
 await record('street')
 for(const i of [0,1,3,4,5,6,7]){
  await p.evaluate(i=>life.visit(i),i)
  await record('front'+i)
 }
 for(const h of [17.4,18.5,20.1,23,4.9,6.1,10.9]){
  await p.evaluate(h=>{life.visit(0);life.hour(h)},h)
  await record('hour'+h)
 }
 assert(log.stations[0].count>0)
 const lit=log.stations.some(s=>s.street.some((x,i)=>i%4===3&&x>0))
 assert.equal(lit,!log.query.includes('noStreetLight'))
 assert(log.stations.at(-1).street.every(x=>!x))
}
