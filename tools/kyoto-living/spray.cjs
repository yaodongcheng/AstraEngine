const assert=require('node:assert/strict')
module.exports=async({p,shot,log})=>{
 const watch=await p.evaluate(()=>{
  const a=life.actors.find(a=>a.rescue)
  if(!a)return
  window.jetFrames=[]
  const frame=()=>{
   const sim=life.incident,{age,pours}=sim
   if(pours.length||life.actors.some(a=>a.rescue&&a.bucketTime>=0&&a.action==='泼水')){
    const active=life.actors.filter(a=>a.rescue).map(a=>({id:a.uid,prop:a.suit?.prop,pos:[a.x,a.y,a.z],action:a.action,phase:a.bucketTime}))
    jetFrames.push({t:age,frame:templeStats.frames,active,drops:life.info.drops,sprites:life.info.sprites,burning:life.info.burning,
     power:life.info.firePower,impacts:pours.filter(q=>q.impact!==null).length})
   }
   if(jetFrames.length<2200)requestAnimationFrame(frame)
  }
  frame()
  return life.actors.filter(a=>a.rescue).map(a=>[a.uid,a.well,a.role,a.throwAt])
 })
 assert(watch?.length)
 log.team=watch
 const result=()=>p.evaluate(()=>({frames:jetFrames,pours:life.incident.pours,events:life.incident.events,age:life.incident.age,
   manual:life.incident.manual,info:life.info}))
 try{
  await shot('light')
  await p.waitForFunction(()=>life.actors.some(a=>a.rescue&&a.bucket&&Math.hypot(a.x-a.throwAt[0],a.y-a.throwAt[1])<4),null,{timeout:56000})
  log.watch=await p.evaluate(()=>{
   const a=life.actors.find(a=>a.rescue&&a.bucket&&Math.hypot(a.x-a.throwAt[0],a.y-a.throwAt[1])<4)
   return [a.uid,life.incident.observeThrow(a.uid)]
  })
  await shot('position',0)
  await p.waitForFunction(()=>life.actors.some(a=>a.rescue&&a.action==='泼水'),null,{timeout:9800})
  for(let j=0;j<21;j++)await shot('release'+j,0)
  await p.waitForFunction(()=>life.info.firePower===0,null,{timeout:56000})
  await shot('out',650)
  await p.waitForFunction(()=>!life.incident.state(),null,{timeout:24000})
  await shot('clear',300)
 }finally{log.rescue=await result()}
 const {frames,pours,events,manual,info}=log.rescue
 console.log('spray',log.watch,pours,info.drops,info.sprites)
 assert.equal(manual,false)
 assert(pours.length>0)
 for(const q of pours){
  assert(q.impact-q.release>=.51&&q.impact-q.release<.72)
  assert(q.from.every(Number.isFinite))
  assert(q.to.every(Number.isFinite))
 }
 assert(frames.some(v=>v.drops>0&&v.burning>0&&!v.impacts))
 assert(frames.some(v=>v.drops&&v.impacts))
 assert(events.some(e=>e.type==='water'))
 assert.equal(info.drops,0);assert.equal(info.sprites,0)
 assert(frames.every(v=>v.sprites<=512))
}
