const assert=require('node:assert/strict')
module.exports=async({p,log,shot})=>{
 await shot('approach')
 const data=()=>p.evaluate(()=>({hits:life.incident.blows,work:life.observer.station,light:[...life.hotSteel],frames:templeStats.frames,
  tool:life.observer.handTool,t:life.clock}))
 log.notes=[]
 try{
  await p.waitForFunction(()=>life.observer.station?.kind==='anvil',null,{timeout:19000})
  for(let i=0;i<3;i++){
   await p.waitForFunction(i=>life.incident.blows.length>i,i,{timeout:6600})
   for(let j=0;j<4;j++){
    log.notes.push(await data())
    await shot('strike'+i+'-'+j,0)
   }
   await shot('raise'+i,395)
  }
  await p.waitForFunction(()=>!life.observer.station,null,{timeout:9100})
  await shot('cool',390)
 }finally{
  log.finish=await data()
  console.log('forge',log.finish)
 }
 assert(log.finish.hits.length>=3)
 assert(log.notes.some(r=>r.light[3]>.55))
 assert.equal(log.finish.light[3],0)
 for(let j=1;j<log.finish.hits.length;j++){
  const hits=log.finish.hits,d=hits[j].clock-hits[j-1].clock
  assert(d>1.53&&d<1.95)
 }
}
