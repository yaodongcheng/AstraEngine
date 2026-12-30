const assert=require('node:assert/strict')
module.exports=async({p,shot,log,key,wait})=>{
 log.trades=[]
 await p.evaluate(()=>{
  window.gifts=[]
  let last=-1
  const observe=()=>{
   const {frames,people}=templeStats
   if(frames!==last&&people.playerParcel){
    const q=people.playerParcel,a=life.talk
    gifts.push({f:frames,q,tool:a?.suit?.tool,prop:a?.suit?.prop,dup:!!a?.exchange,n:people.counters.filter(v=>v.id===q.uid&&v.item===q.e.item).length})
   }
   last=frames;requestAnimationFrame(observe)
  }
  observe()
 })
 const enter=async i=>{
  const [x,y]=await p.evaluate(()=>templeStats.eye)
  await p.keyboard.down('w')
  await p.waitForFunction(([x,y])=>Math.hypot(templeStats.eye[0]-x,templeStats.eye[1]-y)>3.92,[x,y],{timeout:4900}).catch(()=>{})
  await p.keyboard.up('w');await wait(560);await key('x')
  await p.waitForFunction(i=>life.talk===life.eight[i].owner,i,{timeout:2900})
  await shot('hello'+i,530)
 }
 const exchange=async(k,kind)=>{
  await p.waitForFunction(kind=>life.offer()[kind].ok,kind,{timeout:14000})
  await p.evaluate(()=>gifts.length=0)
  await key(k)
  for(let n=0;n<10;n++)await shot(kind+n,61)
  await p.waitForFunction(()=>!life.basket.pending)
  await shot(kind+'End',240)
  const info=await p.evaluate(()=>({records:gifts,basket:life.basket,offer:life.offer()}))
  log.trades.push(info)
  console.log(kind,info.basket.last,info.records.length)
 }
 await wait(620);await enter(0)
 await key('c');await shot('cancel',455);await key('x');await wait(230)
 assert.equal(await p.evaluate(()=>life.basket.items.length),0)
 await key('x');await exchange('c','buy');await exchange('u','take')
 await key('z');await wait(780);await enter(1);await exchange('o','deliver')
 for(const {records,basket} of log.trades){
  assert(basket.last.ok&&records.length>11)
  assert(records.some(v=>v.q.hands)&&records.some(v=>!v.q.hands))
  assert(records.every(v=>!v.dup&&(!v.q.e.giver||!v.n)))
  assert(records.every(v=>v.q.hands===(v.prop===v.q.prop)))
 }
 assert.equal(log.trades.at(-1).basket.parcel,null)
}
