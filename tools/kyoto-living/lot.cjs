const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log,wait})=>{
 await key('h')
 const client='R10020',shop='K400639-278918'
 await p.evaluate(({client,shop})=>{
  const rows=window.batchCloth=[]
  const next=()=>{
   const a=life.byId.get(client),b=life.byId.get(shop)
   const s=templeStats.people
   const owner=s.textiles.filter(r=>r.uid===client||r.uid===shop)
   const e=a.exchange
   rows.push({t:life.clock,frame:templeStats.frames,owner,phase:e?.holder,transfer:e?.item,inside:a.inside?.id,
    carry:a.carry,item:a.cargo,total:a.exchanges,display:b.biz.showItem(),worn:[a.suit?.prop,b.suit?.prop],bytes:s.tintBytes})
   if(rows.length<5000&&life.clock<48)requestAnimationFrame(next)
  }
  next()
 },{client,shop})
 let i=0,next=0
 while(i<62){
  const t=await p.evaluate(()=>life.clock)
  if(t>42)break
  if(t>=next){
   await shot('batch'+i++,0)
   next=t+(t<22?5:t<32?1.4:t<37?.23:1)
  }
  await wait(54)
 }
 const rows=log.cloth=await p.evaluate(()=>batchCloth)
 const inspected=rows.filter(r=>r.phase&&r.transfer==='靛布')
 assert.deepEqual([...new Set(inspected.map(f=>f.phase))],['give','receive'])
 const ids=new Set()
 for(const row of inspected){
  assert.equal(row.owner.length,1)
  assert.equal(row.owner[0].item,'靛布')
  ids.add(row.owner[0].uid)
 }
 assert.deepEqual([...ids],[client,shop])
 assert(rows.at(-1).total>=1)
 console.log('indigo',inspected.length,rows.at(-1).bytes)
}
