// The road, door, queue, item and ownership are all simulated. The
// silkTour preset changes rain at 6 s, advances the clock to 16:30 only
// after the parcel is worn under an open umbrella, then clears the sky.
const assert=require('node:assert/strict')
module.exports=async({p,shot,wait,key,log})=>{
 await key('h')
 const read=()=>p.evaluate(()=>{
  const a=life.trail,b=a.biz,o=b.owner,k=a.pack,s=a.suit,h=a.parasol,m=templeStats.people
  return {frame:templeStats.frames,t:life.clock,id:a.uid,action:a.activity,hour:templeStats.climate.minutes,
   cue:life.parcelTrip?.step,weather:templeStats.climate.mode,x:a.x,y:a.y,z:a.z,yaw:a.angle,speed:a.speed,
   floor:b.floorZ,shop:b.id,inside:a.inside?.id,ex:a.exchanges,holder:a.exchange?.holder,slot:s.parasol,
   umbrella:h.phase,back:h.back,stowed:h.stowed,canopy:h.open,wear:s.packed,parts:s.items,tool:s.tool,
   item:a.purchaseItem,phase:k?.phase,elapsed:k?.elapsed,store:a.putAway,activity:o.activity,prop:o.suit?.prop,
   stock:b.stock+b.reserve,sale:b.sales,contacts:life.contacts(a).slice(0,2),bales:m.textiles,stored:m.stored,seen:m.storedSeen,
   camera:templeStats.eye,focus:templeStats.aisleLens?.visible}
 })
 const list=log.trip=[]
 let last='',next=0,i=0,end=286
 while(i<225){
  const s=await read()
  list.push(s)
  const tag=[s.cue,s.action,s.holder,s.inside,s.slot,s.umbrella,s.phase,s.item,s.stored,s.parts.includes('tazuna')].join('|')
  if(tag!==last||s.t>=next){
   last=tag
   const detail=s.holder||s.phase&&s.phase!=='worn'||s.back>0&&s.back<1
   next=s.t+(detail?.17:s.t<102?13:s.t<127?3.21:s.phase==='worn'?2.9:1.46)
   await shot('silk'+i++,0)
  }
  if(s.store)end=Math.min(end,s.t+8)
  if(s.t>end)break
  await wait(54)
 }
 console.log('silk',i,list.length,list.at(-1))
 if(list.at(-1).store){
  log.resume=await p.evaluate(()=>{
   const id=life.trail.uid
   const read=()=>{const a=life.byId.get(id);return [a.putAway,a.exchanges,a.biz.sales,a.biz.stock+a.biz.reserve,life.bundleOwners.includes(a)]}
   const before=read()
   life.restore(JSON.parse(JSON.stringify(life.snapshot())))
   return [before,read()]
  })
  await shot('restored',640)
  if(log.query.includes('floorAudit')){
   log.boards=await p.evaluate(()=>{
    const a=life.byId.get('R62208'),b=a.biz,area=life.floorAudit(b.id,.83,-3.17)
    const prev=JSON.parse(JSON.stringify(life.snapshot()))
    const record=prev.actors.find(o=>o.uid===a.uid).putAway
    const now=record.anchor.slice()
    record.anchor[2]=b.floorZ
    let rejected=false
    try{life.restore(prev)}catch(e){if(!/存绢位置/.test(e.message))throw e;rejected=true}
    delete prev.bundleSchema
    life.restore(prev)
    return {now,area,rejected,legacy:record.anchor,restored:life.byId.get(a.uid).putAway.anchor}
   })
   const m=log.boards
   assert(m.rejected&&m.area.checks.every(c=>Math.abs(c.support-m.now[2])<.001&&Math.abs(c.walk-m.now[2])<.001))
   assert.deepEqual(m.now,m.restored)
   assert.notDeepEqual(m.legacy,m.now)
   await shot('oldsave',330)
  }
 }
 const receipt=list.findIndex((s,j)=>j>0&&s.ex>(list[j-1].ex||0))
 assert(receipt>0,'missing receipt')
 const before=list[receipt-1],take=list[receipt],after=list.slice(receipt)
 assert.equal(take.stock,before.stock-1)
 assert.equal(take.sale,before.sale+1)
 assert(take.contacts.some(c=>c.uid===take.shop&&c.item==='细绢'))
 const left=after.findIndex(s=>!s.inside)
 assert(left>0&&after.slice(0,left).every(s=>s.prop!=='bolt'),'same item in both hands after commit')
 assert(after.every(s=>s.ex===take.ex))
 for(const phase of ['fasten','worn','unfasten','store'])assert(after.some(s=>s.phase===phase),phase)
 assert(after.some(s=>s.phase==='worn'&&s.umbrella==='open'&&s.speed>.2))
 assert(after.every(s=>s.parts.filter(p=>p==='bolt').length+s.stored===1),'one rendered bundle per buyer')
 assert(after.every(s=>s.store||s.parts.includes('parasol')),'umbrella lost')
 assert(after.some(s=>s.store&&s.seen===1&&s.store.item==='细绢'&&s.store.count===1))
 assert(after.some(s=>s.phase==='worn'&&s.parts.includes('tazuna')&&s.bales.some(b=>b.uid===s.id&&b.item==='细绢')))
 assert(log.resume)
 assert.deepEqual(...log.resume)
 assert(!log.frames.some(f=>f.missing||f.failures.length))
}
