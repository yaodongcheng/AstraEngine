module.exports=async({p,shot,wait,log})=>{
 log.costs=[]
 for(const i of [-1,7,15,18,21,32,38,51,55,65,77]){
  if(i>=0)await p.evaluate(i=>review.go(i),i)
  await wait(510)
  await shot('shape'+(i+1),260)
  const row=await p.evaluate(()=>({draws:templeStats.shapeCost,tri:templeStats.reflectionTriangles,eye:templeStats.eye,frame:templeStats.frames}))
  log.costs.push(row)
  const top=Object.entries(row.draws.wet).sort((a,b)=>b[1].tris-a[1].tris).slice(0,4)
  console.log(i,row.tri,...top.map(([k,v])=>k+' x '+v.n))
 }
}
