const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log,wait})=>{
 await key('h')
 const read=()=>p.evaluate(()=>{
  const a=life.trail,q=a.parasol,s=a.suit
  return {id:a.uid,x:a.x,y:a.y,state:a.activity,action:a.action,t:life.clock,phase:q.phase,open:q.open,
   back:q.back,stowed:q.stowed,slot:s.parasol,prop:s.prop,tool:s.tool,items:s.items,carry:a.carry,
   destination:a.destination?.id,inside:a.inside?.id,exchanges:a.exchanges,buy:a.purchaseItem,
   sale:a.biz.sales,stock:a.biz.stock,reserve:a.biz.reserve,customerItem:a.lastItem,
   clerk:a.biz.owner?.suit?.prop,holder:a.exchange?.holder,lot:a.exchange?.item,coat:a.wetCoat,mud:a.mudHem,hem:a.wetHem,
   eye:templeStats.eye,lens:templeStats.aisleLens,regulars:life.contacts(a).slice(0,2),gear:a.gear,precip:templeStats.climate.mode,frame:templeStats.frames}
 })
 const data=log.journey=[]
 let i=0,next=0,last='',rain=false
 for(;;){
  const a=await read()
  if(a.t>6&&!rain){await key('y');rain=true}
  const label=[a.phase,a.stowed,a.inside,a.buy,a.prop,a.state,a.holder].join('|')
  data.push(a)
  if(label!==last||a.t>=next){
   last=label
   next=a.t+((a.holder||a.phase==='closing'||a.phase==='opening'||(a.back>0&&a.back<1))?.19:a.t<104?11:2.35)
   await shot('shop'+i++,0)
  }
  if(a.t>186||i>170)break
  await wait(53)
 }
 console.log('snapshot count',i,data.length)
 assert(data.every(r=>r.id==='R62208'&&r.items.filter(k=>k==='parasol').length===1))
 assert(data.every(r=>r.slot===(r.stowed?'back':'hand')))
 assert(data.every(r=>r.stowed||r.prop==='parasol'))
 const street=data.findIndex(a=>a.phase==='open')
 const back=data.findIndex((a,j)=>j>street&&a.back===1)
 const counter=data.findIndex((a,j)=>j>back&&a.inside==='K303224-267116')
 const resume=data.findIndex((a,j)=>j>counter&&a.phase==='open')
 assert(street>=0&&back>street&&counter>back&&resume>counter)
 assert(data.some((a,j)=>j>=back&&j<resume&&a.exchanges>0))
 assert(data.every(a=>!a.inside||a.slot==='back'))
 const change=data.findIndex((a,j)=>j>0&&a.exchanges>(data[j-1].exchanges||0))
 assert(change>back&&change<resume)
 const settled=data[change],before=data[change-1]
 log.receipt={before,settled}
 assert.equal(settled.sale,before.sale+1)
 assert.equal(settled.stock+settled.reserve,before.stock+before.reserve-1)
 assert(settled.buy&&settled.stowed)
 if(/(?:^|&)(quarter|aisles)(?:$|&)/.test(log.query)){
  const {lens,eye}=settled
  assert(lens?.aisle&&lens.id===settled.inside)
  assert(lens.visible.every(Boolean))
  assert(Math.hypot(lens.spot[0]-eye[0],lens.spot[1]-eye[1])<.17)
  assert(data.slice(change,resume).every(s=>s.inside!==settled.inside||s.buy===settled.buy))
 }
 assert(settled.regulars.some(r=>r.uid===settled.inside&&r.item===settled.buy))
 assert(data.some(a=>a.slot==='back'&&a.items.includes('bolt')&&a.buy===settled.buy))
}
