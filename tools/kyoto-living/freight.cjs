const assert=require('node:assert/strict')
module.exports=async({p,key,shot,wait,log})=>{
 log.visits=[]
 const read=()=>p.evaluate(()=>{
  const a=life.trail,q=life.freight(a)
  return {id:a.uid,name:a.name,t:life.clock,here:[a.x,a.y,a.z],act:a.activity,prop:a.suit?.prop,
   note:q.line,zone:q.zone,gate:q.gate,from:q.from.id,to:q.to.id,item:q.item,entry:q.entries,exit:q.exits,
   phase:q.phase,deliveries:q.delivered,has:a.carry,obstacles:a.stuck,transfers:a.exchanges}
 })
 const record=async n=>{
  const row=await read()
  log.visits.push(row)
  await shot(n,30)
  console.log(n,row.t,row.id,row.item,row.phase,row.zone,row.deliveries,row.entry,row.exit)
 }
 await record('start')
 log.traffic=await p.evaluate(()=>life.traffic())
 await key('l');await p.locator('#group').selectOption('11')
 log.count=await p.locator('#resident option').count()
 await p.locator('#resident').selectOption(log.visits[0].id)
 await record('book');await key('l')
 const since=log.visits[0],limit=since.id==='R30203'?153:since.id==='R21030'?185:since.id==='R22002'?331:168
 let last=since,prev=since,i=0
 while(i<124){
  await wait(230)
  const s=await read()
  if(s.t-since.t>limit)break
  if(s.phase!==prev.phase||s.to!==prev.to||s.t-last.t>5||s.phase==='交接'&&s.t-last.t>.34){
   await record('move'+(++i));last=s
  }
  prev=s
  if(s.id==='R21030'&&s.t-since.t>90&&s.transfers>=2&&s.phase==='离市')break
  if(s.id==='R22002'&&s.t-since.t>120&&s.transfers>=1&&s.phase==='入市')break
 }
 await key('l');await record('end')
 log.after=await p.evaluate(()=>life.traffic())
 assert.equal(log.count,27)
 assert(log.visits.some(r=>r.deliveries>since.deliveries||r.entry>since.entry||r.exit>since.exit||r.transfers>since.transfers))
 if(since.id==='R21030'){
  assert(log.visits.at(-1).transfers>=2)
  const held=log.visits.filter(v=>v.item==='竹笼'&&v.phase!=='交接'&&v.has)
  assert(held.length>1&&held.every(v=>v.prop==='hamper'))
 }
 if(since.id==='R22002')assert(log.visits.at(-1).transfers>=1)
}
