const assert=require('node:assert/strict')
module.exports=async({p,shot,log,key,wait})=>{
 const read=()=>p.evaluate(()=>{
  const a=life.talk||life.closest
  return {uid:a?.uid,basket:life.basket,offer:a?life.offer(a):null,links:a&&life.contacts(a),buy:life.info.playerBuys,delivered:life.info.playerDeliveries,
   stock:life.eight.slice(0,2).map(s=>({id:s.id,stock:s.stock,reserve:s.reserve,goods:s.goods,memory:s.memory})),light:[...life.lamp]}
 })
 log.counter=[]
 const stage=async(name,ms=200)=>{
  await shot(name,ms)
  const x=await read()
  log.counter.push({name,...x})
  console.log(name,x.uid,x.buy,x.delivered,x.offer?.line,x.basket.last?.reason)
  return x
 }
 const enter=async(i,k)=>{
  await wait(460)
  const [x,y]=await p.evaluate(()=>templeStats.eye)
  await p.keyboard.down('w')
  await p.waitForFunction(([x,y])=>Math.hypot(templeStats.eye[0]-x,templeStats.eye[1]-y)>3.92,[x,y],{timeout:4400}).catch(()=>{})
  await p.keyboard.up('w');await wait(420)
  await key('x')
  await p.waitForFunction(i=>life.talk===life.eight[i].owner,i,{timeout:2800})
  await stage(k,530)
 }
 const ready=kind=>p.waitForFunction(k=>life.offer()[k].ok,kind,{timeout:10000})
 await stage('front',430);await enter(0,'hello')
 await ready('buy');await key('c');await stage('accept',255)
 await key('x');await wait(230)
 assert.equal((await read()).basket.items.length,0)
 await key('x');await ready('buy');await key('c')
 const bought=await stage('rice',1580)
 assert.equal(bought.basket.items[0].qty,1)
 await ready('take');await p.locator('#take').click()
 const packageInfo=await stage('take',1710)
 assert.equal(packageInfo.basket.parcel.targetUid,packageInfo.stock[1].id)
 await key('z');await stage('target',600);await enter(1,'recognise')
 await ready('deliver');await key('o');await stage('handover',460)
 const delivered=await stage('delivered',1200)
 assert.equal(delivered.delivered,1);assert.equal(delivered.basket.parcel,null)
 await key('x');await key('j');await enter(0,'remember')
 assert((await read()).offer.remember)
 await p.evaluate(()=>life.hour(21));await stage('close',3150)
 assert.equal(await p.evaluate(()=>!!life.talk),false)
 await p.evaluate(()=>life.hour(6.53));await stage('opening',6400)
 await p.evaluate(()=>life.hour(8.15));await stage('open',3800)
 await key('x');await stage('return',900)
 await key('x');await p.keyboard.down('s');await wait(2160);await p.keyboard.up('s')
 await stage('resume',2200)
}
