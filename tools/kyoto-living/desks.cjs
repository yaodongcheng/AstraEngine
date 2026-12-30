// One visit to each installed silk workstation. This checks static sight and
// first framing only. See station.cjs for unbroken customer / work sequences.
const assert=require('node:assert/strict')
module.exports=async({p,log,shot})=>{
 const ids=await p.evaluate(()=>life.shops.filter(b=>b.worksite?.kind==='silk'&&b.production?.kind==='silk').map(b=>b.id))
 assert(ids.length>100)
 log.lenses=[]
 for(const [index,id] of ids.entries()){
  const q=await p.evaluate(id=>{
   life.stationView(id)
   return {...templeStats.deskLens,shop:life.observer?.uid,set:life.observer?.biz.set}
  },id)
  assert.equal(q.shop,id)
  assert.equal(q.uid,id)
  log.lenses.push(q)
  await shot('desk'+index,218)
 }
 const ok=log.lenses.filter(l=>l.hit?.every(Boolean))
 console.log(ids.length,ok.length,'clear',log.lenses.filter(l=>!l.hit?.[0]||!l.hit?.[1]).map(l=>l.uid))
 assert(log.lenses.every(l=>l.triangles>0))
}
