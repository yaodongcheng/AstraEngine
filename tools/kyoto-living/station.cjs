const assert=require('node:assert/strict')
module.exports=async({p,shot,log})=>{
 const params=new URLSearchParams(log.query)
 const id=+(params.get('station')??params.get('counter')??0)
 const acceptance=params.has('check')
 const sample=()=>p.evaluate(()=>{
  const a=life.observer,b=a.biz
  return {t:life.clock,uid:a.uid,s:b.type,task:a.activity,action:a.action,work:a.work,x:a.x,y:a.y,z:a.z,angle:a.angle,tool:a.suit?.prop,inspection:a.inspection,station:a.station,
    workplace:b.worksite,stock:b.stock,latest:b.showItem(),counters:templeStats.people.counters,silk:templeStats.people.silkDesk,buffers:templeStats.cityBuffers,frames:templeStats.frames}
 })
 log.items=[]
 log.sight=await p.evaluate(()=>templeStats.deskLens)
 const snap=async(n,t)=>{await shot(n,t);log.items.push(await sample())}
 await snap('arrival',120)
 try{
  if(params.has('unroll'))await p.waitForFunction(()=>life.observer.station?.kind==='silk',null,{timeout:54000})
  else await p.waitForFunction(flag=>!!(flag?life.observer.inspection:life.observer.station),acceptance,{timeout:acceptance?81000:32000})
  for(let j=0;j<11;j++)await snap('stage'+j,j===0?90:acceptance?363:422)
  await snap('release',1550)
  if(id===3&&!acceptance){
   await p.waitForFunction(()=>!life.observer.station,null,{timeout:7900})
   await snap('wrapped',720)
   if(log.items.some(x=>x.silk))assert(!log.items.at(-1).silk)
  }
 }finally{
  log.last=await sample()
 }
 const seen=log.items.filter(a=>acceptance?a.inspection:a.station)
 assert(seen.length>=3)
 for(const r of seen){
  if(acceptance){
   assert.equal(r.latest,r.inspection.item)
   assert(!r.tool)
   assert(r.counters.some(b=>b.id===r.uid&&b.item===r.latest&&b.seen))
  }else if(['rice','silk','greens'].includes(r.station.kind))assert(!r.tool)
  else if(r.station.kind==='anvil')assert.equal(r.tool,'hammer')
 }
 console.log('business',id,seen.length,seen[0].task,seen[0].tool)
}
