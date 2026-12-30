const assert=require('node:assert/strict')
module.exports=async({p,shot,log})=>{
 const params=new URLSearchParams(log.query)
 const id=params.get('actor')||'R10000',i=+(params.get('counter')||0)
 await p.evaluate(({i,id})=>{
  const b=life.eight[i],o=b.owner
  const rows=window.dealFrames=[]
  const who=a=>({id:a.uid,pos:[a.x,a.y,a.z,a.angle],prop:a.suit?.prop,back:a.suit?.selected.back,enrolled:a.suit?.exchangeProp,lod:a.lod,active:a.activity,
    total:a.exchanges,item:a.cargo,tool:a.handTool,x:a.exchange&&{...a.exchange}})
  let f=-1
  const step=()=>{
   const a=life.byId.get(id)
   if(templeStats.frames>f){
    f=templeStats.frames
    if(!rows.length||a.exchange||o.exchange||rows.at(-1).client.x||f%10===0)
     rows.push({frame:f,t:life.clock,stock:b.stock,reserve:b.reserve,floorZ:b.floorZ,client:who(a),shop:who(o),
      textiles:templeStats.people.textiles,counter:templeStats.people.counters?.find(x=>x.id===b.id),latest:b.showItem?.(),receipts:b.receipts?.slice()})
   }
   if(rows.length<3300)requestAnimationFrame(step)
  }
  step()
 },{i,id})
 try{
  await shot('counter')
  await p.waitForFunction(id=>life.byId.get(id).exchange?.peer===life.observer.uid,id,{timeout:112000})
  for(let k=0;k<32;k++){
   await shot('hands'+k,k===0?0:33)
   if(!await p.evaluate(id=>!!life.byId.get(id).exchange,id))break
  }
  await shot('after',750)
  await shot('depart',2200)
 }finally{log.deal=await p.evaluate(()=>dealFrames)}
 const pairs=log.deal.filter(v=>v.client.x?.peer===v.shop.id)
 assert(pairs.length>=18)
 const seq=new Set()
 for(const {client:a,shop:o} of pairs){
  assert.equal(o.x?.id,a.x.id)
  assert.equal(a.enrolled,o.enrolled)
  assert(a.enrolled&&Number(a.prop===a.enrolled)+Number(o.prop===a.enrolled)===1)
  seq.add(a.x.holder)
 }
 assert.deepEqual([...seq],pairs[0].client.x.direct?['give','receive']:['give','counter','receive'])
 const first=pairs[0],last=pairs.at(-1)
 if(last.receipts&&!last.client.x.direct){
  assert(pairs.every(v=>!v.counter))
  const after=log.deal.find(v=>v.frame>last.frame)
  assert(after)
  if(last.client.x.kind==='送货'){
   assert.equal(after.counter?.item,first.client.x.item)
   assert.equal(after.counter?.prop,first.client.enrolled)
   assert(after.counter.seen)
   if(after.textiles&&first.client.enrolled==='bolt'){
    for(const row of pairs){
     const cloth=row.textiles.filter(t=>t.uid===row.client.id||t.uid===row.shop.id)
     assert.equal(cloth.length,1)
     assert.equal(cloth[0].item,first.client.x.item)
    }
    assert(after.textiles.some(t=>t.counter&&t.uid===first.shop.id&&t.item===first.client.x.item))
   }
  }
  assert.equal(after.receipts.length,after.stock)
  assert.equal(first.client.back,after.client.back)
  assert.equal(first.shop.back,after.shop.back)
 }
 assert.equal(last.client.total,(first.client.total||0)+1)
 assert.equal(last.stock+last.reserve-first.stock-first.reserve,first.client.x.kind==='送货'?1:-1)
 console.log('deal',pairs.length,first.client.x.item,first.stock,last.stock)
}
