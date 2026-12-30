const assert=require('node:assert/strict')
module.exports=async({p,shot,key,log,wait})=>{
 const list=await p.evaluate(()=>life.journeys.map(j=>[j.group,j.site,j.label,j.shop,j.length]))
 assert(list.length>0)
 log.journeys=list
 log.visits=[]
 await key('h')
 const inspect=async(name,ms)=>{
  await shot(name,ms)
  const meta=await p.evaluate(()=>{
   const r=life.trail
   return {uid:r?.uid,activity:r?.activity,trip:r?.journey?.label,homeward:r?.homeward,stage:r?.stage,site:r?.journey?.site,visits:r?.siteVisits,
    near:life.near.length,entrants:life.near.filter(a=>a.journey).map(a=>a.uid),total:life.actors.length,stamp:life.clock,admitted:life.info.siteVisits}
  })
  log.visits.push({name,...meta})
 }
 await inspect('cross',650)
 await inspect('pilgrims',5100)
 const seen=new Set()
 for(const [id,place] of list){
  if(seen.has(place))continue
  seen.add(place)
  const actual=await p.evaluate(group=>{
   const people=life.actors.filter(a=>a.journey?.group===group)
   const a=people.sort((a,b)=>b.stage-a.stage)[0]
   if(!a)return
   const box=life.book
   box.show(true,a)
   document.getElementById('trail').click()
   box.show(false)
   return a.uid
  },id)
  assert(actual,place)
  await key('h')
  await inspect('arrival'+id,1130)
  await inspect('along'+id,2610)
  assert.equal(log.visits.at(-1).uid,actual)
  if(seen.size>=10)break
 }
 await key('l')
 await inspect('itinerary',510)
}
