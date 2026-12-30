const assert=require('node:assert/strict')
module.exports=async({p,key,log,shot})=>{
 log.stops=[]
 log.plans=await p.evaluate(()=>{
  const a=life.trail,k=life.social(a)
  const plans=a.bond.plans
  const frontTrees=templeStats.placed.filter(([key])=>/^sho_(?:maple|blackpine|sakura|bigcanopypine)/.test(key))
   .map(([,x,y,,,size=1])=>[x,y,.11+.36*size])
  const around=templeStats.placed.filter(([id,x,y])=>String(id).startsWith('sho_')&&Math.hypot(x-k.place.x,y-k.place.y)<14)
  return {plans,frontTrees,near:around.filter(([id])=>!/grass/.test(id))}
 })
 const snap=async(name,delay)=>{
  await shot(name,delay)
  const s=await p.evaluate(()=>{
   const a=life.trail,k=life.social(a),b=k.peer
   const one=a=>({uid:a.uid,name:a.name,pos:[a.x,a.y],phase:life.social(a).phase,action:a.activity,text:life.social(a).line})
   const e=life.encounters.actions.overhear(a)
   return {a:one(a),b:one(b),dist:Math.hypot(a.x-b.x,a.y-b.y),t:life.clock,count:k.count,place:k.place.id,last:k.last,
    line:e&&[e.speaker.uid,e.text],onScreen:document.querySelector('#inEarshot').hidden?'':document.querySelector('#remarks').textContent,
    identity:life.book.open?document.querySelector('#routine').textContent:''}
  })
  log.stops.push(s)
  console.log(name,s.t,s.a.phase,s.b.phase,s.dist,s.onScreen)
 }
 await snap('start',160)
 await key('l')
 await p.locator('#group').selectOption('10')
 await p.locator('#resident').selectOption(log.stops[0].a.uid)
 log.kinCount=await p.locator('#resident option').count()
 await snap('record',330);await key('l')
 await p.waitForFunction(()=>life.social(life.trail).phase,null,{timeout:51000})
 for(let j=0;j<26;j++){
  await snap('travel'+j,2230)
  if(log.stops.at(-1).a.phase==='交谈')break
 }
 for(let i=0;i<5;i++)await snap('visit'+i,845)
 for(let j=0;j<22;j++){
  await snap('together'+j,1180)
  if(!log.stops.at(-1).a.phase)break
 }
 await key('l');await snap('return',360)
 const rows=log.stops
 assert(rows.some(e=>e.a.phase==='交谈'&&e.line&&e.dist<2.35))
 assert(rows.some(e=>e.a.phase==='同行'))
 assert(rows.some(e=>e.a.phase==='告别'))
 assert(!rows.at(-1).a.phase&&rows.at(-1).count>rows[0].count)
}
