const assert=require('node:assert/strict')
module.exports=async({p,shot,key,log})=>{
 await key('h')
 const uid='K303224-267116'
 const targets=await p.evaluate(id=>{
  const groups=new Map()
  for(const b of life.shops)if(!groups.has(b.set)&&b.owner&&Number.isFinite(b.floorZ))groups.set(b.set,b.id)
  return [...new Set([id,...life.eight.map(b=>b.id),...groups.values()])]
 },uid)
 log.rows=[]
 for(const id of targets){
  const rows=await p.evaluate(id=>{
   const b=life.byId.get(id).biz
   return [[.83,-3.17],[.83+.51/b.s,-3.17],[b.entry,2.4],[b.entry,3.92]].map(row=>life.floorAudit(id,...row))
  },id)
  log.rows.push(...rows)
 }
 await p.evaluate(id=>life.watch(life.byId.get(id)),uid)
 await shot('room',720)
 console.log(log.rows.slice(0,3))
 assert(log.rows[0].checks.some(r=>r.support!=null))
}
