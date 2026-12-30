const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log})=>{
 await key('h')
 log.fleet=[]
 const read=()=>p.evaluate(()=>life.vehicles.map(a=>({uid:a.uid,h:life.hourNow,time:life.clock,x:a.x,y:a.y,d:a.cartDistance,activity:a.activity,cart:a.cart,parked:a.parked,home:a.home,sleep:a.sleep})))
 const step=async(label,t=100)=>{await shot(label,t);log.fleet.push({label,carts:await read()})}
 await step('first')
 for(let i=1;i<=15;i++){
  await step('close'+i,4050)
  if(log.fleet.at(-1).carts.every(c=>c.parked))break
 }
 await p.waitForFunction(()=>life.vehicles.every(a=>a.parked),null,{timeout:24000})
 const parked=await read()
 for(let i=0;i<2;i++){
  await p.evaluate(i=>life.lookCart(i),i)
  await step('park'+i,1250)
  assert(await p.evaluate(()=>templeStats.people.carts>0))
 }
 await p.waitForFunction(()=>life.vehicles.every(a=>a.sleep>.82),null,{timeout:66000})
 await step('parked',100)
 const slept=await read()
 assert.deepEqual(parked.map(a=>a.parked),slept.map(a=>a.parked))
 await p.evaluate(()=>{life.hour(10);life.watch(life.vehicles[0])})
 for(let i=1;i<=18;i++){
  if(i===2)await p.evaluate(()=>life.lookCart(0))
  await step('morning'+i,3900)
  if(log.fleet.at(-1).carts.every(c=>c.cart))break
 }
 await p.waitForFunction(()=>life.vehicles.every(a=>a.cart&&!a.parked),null,{timeout:36000})
 await step('working',2400)
 for(let i=0;i<2;i++)assert(log.fleet.at(-1).carts[i].d>=parked[i].d)
}
