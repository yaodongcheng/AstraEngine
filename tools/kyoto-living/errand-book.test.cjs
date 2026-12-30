const test=require('node:test')
const assert=require('node:assert/strict')
const nav=require('../../src/navigation.js')
const {marketLife}=require('./district.js')
const {merchantErrands}=require('./errand-book.js')
const {walkingBill}=require('./waybill.js')

const clone=v=>JSON.parse(JSON.stringify(v))
function demo(enable=true){
 const entries=['米铺','座','大商家','绢铺','纸扇铺','药铺','旅宿','青物','马店','医师宅','民家 · 井院','']
 const lots=entries.map((n,i)=>({x:i===8?-115:i?-64+17*i:-4.4,y:i===8?-147:-185,c:1,v:0,s:.91,n,type:n?1:3,set:i?[1,8,28,56,60][i%5]:1}))
 const world={roads:[[10,[[68,458],[700,458]]],[6,[[0,394],[700,394]]]],wells:[[198,429]],alleys:[[[198,429],[198,458]]],bridges:[[6,[[710,458],[768,458]]]]}
 const sim=marketLife(lots,nav,()=>true,()=>0,()=>false,()=>0,world)
 sim.reset()
 const c=enable?merchantErrands(sim,walkingBill):null
 const {eight,basket}=sim,eye=[-19,-198,1.61]
 const tick=(n=1,h=10.9,rain=false)=>{while(n-->0)sim.tick(1/15,eye,h,rain)}
 const save=()=>clone(sim.snapshot())
 const speak=i=>{
  const b=eight[i]
  sim.talk=null;[eye[0],eye[1]]=b.at(b.entry,3.8)
  for(let j=0;j<15*24;j++){
   tick()
   if(sim.closest===b.owner){
    if(sim.talk!==b.owner){sim.talk=b.owner;b.owner.visits++}
    if(sim.offer().ok)return b
   }
  }
  assert.fail(b.type+' '+sim.offer(b.owner).reason)
 }
 const trade=kind=>{
  const r=sim.trade(kind)
  assert(r.ok,r.reason)
  assert.equal(sim.trade(kind).ok,false)
  tick(18)
  assert(!basket.pending);assert(basket.last.ok,basket.last.reason)
  tick(7)
  return basket.last
 }
 const accept=i=>{
  speak(i)
  const q=c.status()
  assert.equal(q.phase,'offer')
  const r=c.act()
  assert(r.ok,r.reason);assert.equal(c.act().ok,false)
 }
 const goods=()=>sim.shops.reduce((n,b)=>n+b.stock+b.reserve+b.sales,0)+(basket.parcel?.qty||0)+sim.actors.filter(a=>a.carry).length
 return {sim,c,eye,eight,basket,tick,save,speak,trade,accept,goods}
}

test('two independent commissions require five deliveries and two in-person reports',()=>{
 const {sim,c,basket,save,eight,speak,trade,accept,goods}=demo()
 const initial=goods()
 assert.equal(merchantErrands(sim,walkingBill),c)
 assert.equal(c.list().length,2);assert.equal(c.status().phase,'idle')
 for(const [path,items] of [[[7,0,1],['青菜','白米']],[[4,5,6,4],['折扇','香囊','草鞋']]]){
  const origin=path[0]
  accept(origin)
  for(const [i,item] of items.entries()){
   const source=eight[path[i]],target=eight[path[i+1]]
   assert.equal(c.status().item,item)
   const sale=trade('take')
   assert.equal(sale.item,item)
   assert.equal(basket.parcel.targetUid,target.id)
   assert.equal(c.status().done,i)
   assert.equal(c.status().phase,'deliver')
   assert.equal(c.guide(source.desk,0).targetUid,target.id)
   const list=c.list()
   sim.restore(save())
   assert.deepEqual(c.list(),list)
   speak(path[i+1])
   const stock=target.stock
   const delivery=trade('deliver')
   assert.equal(delivery.item,item)
   assert.equal(target.stock,stock+1)
   assert.equal(c.status().done,i+1)
   assert(sim.contacts(target.owner).some(r=>r.uid===source.id&&r.item===item&&r.kind==='供货方'))
   assert(sim.contacts(source.owner).some(r=>r.uid===target.id&&r.item===item&&r.kind==='收货方'))
   assert.equal(sim.trade('deliver').ok,false)
   assert.equal(goods(),initial)
  }
  assert.equal(c.status().phase,'report');assert.equal(c.release().ok,false)
  assert.equal(c.guide(eight[path.at(-1)].desk,0).targetUid,eight[origin].id)
  if(origin!==path.at(-1))assert.equal(c.act().ok,false)
  sim.restore(save())
  const shop=speak(origin),trust=shop.memory.trust
  assert.equal(c.act().credit,1);assert.equal(shop.memory.trust,trust+1)
  assert.equal(c.act().ok,false);assert.equal(c.status().phase,'done')
  const sealed=save()
  sim.restore(sealed);speak(origin)
  assert.equal(c.act().ok,false);assert.equal(shop.memory.trust,trust+1)
  assert.equal(c.guide(shop.desk,0),null)
 }
 assert.equal(sim.info.playerDeliveries,5)
 const list=c.list()
 assert.deepEqual(list.flatMap(r=>r.receipts.map(v=>v.receipt)),[1,2,3,4,5])
 list[0].receipts[0].receipt=42
 assert.equal(c.list()[0].receipts[0].receipt,1)
 assert.equal(goods(),initial)
})
test('standard purchases, unrelated work and wrong counters cannot advance the commission',()=>{
 const {sim,c,eight,basket,speak,trade,accept,goods}=demo()
 const initial=goods()
 speak(7);trade('buy')
 assert.equal(c.status().phase,'offer');assert.equal(basket.items[0].item,'青菜')
 trade('take');assert.equal(c.act().ok,false)
 speak(0);trade('deliver')
 assert.equal(c.list()[0].done,0)
 accept(7)
 speak(4);assert.equal(c.act().ok,false)
 trade('take')
 assert.equal(c.guide(eight[4].desk,0),null)
 assert.equal(c.status().phase,'take')
 speak(5);trade('deliver')
 assert.equal(c.status().done,0)
 speak(7);trade('take');speak(1)
 assert.equal(sim.trade('deliver').ok,false)
 assert.equal(basket.parcel.item,'青菜');assert.equal(c.status().done,0)
 speak(0);trade('deliver')
 assert.equal(c.status().done,1);assert.equal(c.list()[0].receipts[0].receipt,3)
 assert.equal(c.release().ok,true);assert.equal(eight[0].lots['青菜'],2)
 assert.equal(c.list()[0].phase,'offer')
 assert.equal(goods(),initial)
})
test('leaving, saving in a handover, fire and closure never create a receipt',()=>{
 const {sim,c,eight,basket,speak,accept,tick,trade,save,goods}=demo()
 const initial=goods()
 accept(7)
 assert(sim.trade('take').ok);tick(5)
 assert(!c.status().canRelease);assert(!c.release().ok)
 sim.talk=null;tick()
 assert.equal(basket.last.ok,false);assert.equal(c.status().phase,'take');assert.equal(basket.parcel,null)
 speak(7);assert(sim.trade('take').ok);tick(5);sim.restore(save())
 assert.equal(basket.pending,null);assert.equal(basket.parcel,null)
 assert.equal(c.status().phase,'take');assert.equal(goods(),initial)
 speak(7);trade('take');speak(0)
 assert(sim.trade('deliver').ok);tick(5)
 sim.restore(save())
 assert.equal(basket.pending,null);assert.equal(basket.parcel.item,'青菜')
 assert.equal(c.status().done,0);assert.equal(c.status().phase,'deliver')
 speak(0);assert(sim.trade('deliver').ok);tick(5)
 sim.fire=eight[0].desk;tick()
 assert.equal(basket.last.ok,false);assert.match(c.status().reason,/火警/)
 assert.equal(c.status().done,0)
 sim.fire=null;tick(340,10.9)
 speak(0);assert(sim.trade('deliver').ok);tick(5);tick(1,21)
 assert(!basket.last.ok);assert.match(c.status().reason,/歇业/)
 assert.equal(c.status().done,0);assert.equal(sim.info.playerDeliveries,0)
 sim.restore(save());tick(340,10.9,true)
 speak(0);trade('deliver')
 assert.equal(c.status().done,1);assert.equal(sim.info.playerDeliveries,1)
 assert.equal(goods(),initial)
})
test('a carried parcel survives withdrawal and reacceptance requires a fresh delivery',()=>{
 const {sim,c,speak,trade,accept,save,basket,goods}=demo()
 const initial=goods()
 accept(4);trade('take');sim.restore(save())
 assert(c.status().canRelease);assert(c.release().ok)
 assert.equal(basket.parcel.item,'折扇')
 sim.restore(save());speak(4)
 assert(!c.act().ok);assert.match(c.status().reason,/先送完/)
 speak(5);trade('deliver')
 assert.equal(c.list()[1].done,0)
 accept(4);trade('take');speak(5);trade('deliver')
 assert.equal(c.list()[1].done,1);assert.equal(c.list()[1].receipts[0].receipt,2)
 assert.equal(goods(),initial)
})

test('the last unit remains in real stock and is protected only while accepted',()=>{
 const {sim,c,eight,save,speak,trade,goods}=demo()
 const b=eight[6]
 b.reserve=0
 speak(4);assert(!c.act().ok);assert.match(c.status().reason,/暂缺草鞋/)
 b.reserve=1
 assert(!c.reserved(b))
 const initial=goods()
 assert(c.act().ok);assert(c.reserved(b))
 assert.equal(b.reserve,1)
 sim.restore(save())
 assert(c.reserved(b));assert.equal(goods(),initial)
 speak(6)
 assert(!sim.offer().buy.ok);assert(!sim.offer().take.ok)
 assert(!sim.trade('buy').ok);assert(!sim.trade('take').ok)
 assert(c.release().ok)
 assert(!c.reserved(b));assert(sim.offer().buy.ok)
 speak(4);assert(c.act().ok)
 trade('take');speak(5);trade('deliver');trade('take');speak(6);trade('deliver')
 assert(c.reserved(b));assert.equal(b.reserve,1)
 assert(sim.offer().take.ok);assert(!sim.offer().buy.ok)
 trade('take');assert.equal(b.reserve,0);assert(!c.reserved(b))
 assert.equal(goods(),initial)
})
test('re-enabling the book reconciles a real ordinary delivery without a new stamp',()=>{
 const modern=demo(),legacy=demo(false)
 const {c,accept,trade,save,sim,speak,eight}=modern
 sim.restore(legacy.save())
 assert(c.list().every(r=>r.phase==='offer'))
 accept(7);trade('take')
 legacy.sim.restore(save());legacy.speak(0);legacy.trade('deliver')
 const onReturn=legacy.save()
 assert(!onReturn.commissions)
 sim.restore(onReturn)
 assert.equal(c.status().phase,'take');assert.equal(c.status().done,1)
 assert.equal(c.list()[0].receipts[0].receipt,1)
 speak(0);trade('take');speak(1);trade('deliver');speak(7)
 eight[7].memory.trust=99
 assert.equal(c.act().credit,0)
 legacy.sim.restore(save())
 const oldSave=legacy.save()
 sim.restore(oldSave);speak(7)
 assert.equal(c.status().phase,'done');assert(!c.act().ok)
 assert.equal(eight[7].memory.trust,99)
 const book=merchantErrands(legacy.sim,walkingBill)
 assert.equal(book.list()[0].phase,'done')
})
test('a mismatched journal, counter, stamp or parcel is rejected before live state changes',()=>{
 const {sim,c,eight,accept,save,trade,speak}=demo()
 accept(7);trade('take')
 const reject=f=>{
  const before=save(),live=eight[7].owner,bad=clone(before)
  f(bad,bad.shops.find(s=>s[0]===eight[7].id)[11])
  assert.throws(()=>sim.restore(bad),/差事/)
  assert.equal(eight[7].owner,live);assert.deepEqual(save(),before)
 }
 reject(v=>{v.commissions.active=null})
 reject(v=>{v.commissions.rows.push(clone(v.commissions.rows[0]))})
 reject(v=>{v.commissions.rows[0].steps[0].end=v.clock})
 reject(v=>{v.basket.parcel=null})
 reject((v,m)=>{m.sent=0})
 reject((v,m)=>{m.errandNote='{'})
 speak(0);trade('deliver');speak(0);trade('take');speak(1);trade('deliver');speak(7)
 assert(c.act().ok)
 reject((v,m)=>{m.errandStamp+=2})
 reject(v=>{v.counters.playerDeliveries=1})
 reject((v,m)=>{delete m.errandNote;v.commissions.rows=[]})
 sim.reset(0)
 assert.deepEqual(c.list(),[]);assert.equal(c.status().phase,'idle')
 sim.reset()
 assert(c.list().every(r=>r.phase==='offer'))
})

test('return after a fire or a full receiving shelf, with no forced transfer',()=>{
 const {sim,c,eight,basket,tick,speak,trade,accept,save}=demo()
 const b=eight[6]
 const fill=()=>{b.stock=99;b.lots={'青菜':99};b.receipts=Array(99).fill('青菜')}
 const clear=()=>{b.stock=0;b.lots={};b.receipts=[]}
 speak(4)
 fill();assert.equal(c.act().ok,false);assert.match(c.status().reason,/已满/);clear()
 accept(4);trade('take');speak(5);trade('deliver');trade('take');speak(6)
 fill();assert.equal(sim.trade('deliver').ok,false)
 assert.equal(c.status().done,1);assert.match(c.status().reason,/已满/)
 clear()
 sim.fire=[...b.desk]
 tick()
 sim.restore(save())
 assert.equal(c.status().phase,'deliver')
 assert.match(c.status().reason,/火警/)
 assert.equal(basket.parcel.item,'香囊')
 const danger=save()
 assert(c.release().ok);assert.equal(basket.parcel.item,'香囊')
 sim.restore(danger);sim.fire=null;tick(360)
 speak(6);trade('deliver')
 assert.equal(b.lots['香囊'],1);assert.equal(c.status().phase,'take')
 assert.equal(c.status().done,2)
})
test('disabled and unsupported population modes retain ordinary semantics',()=>{
 const {sim,c,speak}=demo()
 for(const mode of ['still','pose','walk']){
  sim.reset(50,mode)
  assert.deepEqual(c.list(),[]);assert(!c.act().ok)
 }
 sim.reset(20,'life');assert.deepEqual(c.list(),[])
 sim.reset(50,'life')
 assert.equal(c.list().length,2)
 speak(4);assert(c.act().ok)
 sim.reset(0);assert.equal(c.status().phase,'idle')
 const {sim:base}=demo(false)
 assert(!base.commissions);assert(!base.snapshot().commissions)
})
