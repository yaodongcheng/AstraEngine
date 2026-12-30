const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log,wait})=>{
 const fit=await p.evaluate(()=>!!life.fitting)
 await key('h')
 log.rain=[]
 async function get(){
  return p.evaluate(()=>{
   const a=life.fitting?.actor||life.trail
   const q=a.parasol||{}
   return {id:a.uid,t:life.clock,real:performance.now(),x:a.x,y:a.y,angle:a.angle,speed:a.speed,state:a.activity,
    deck:typeof onDeck==="function"?onDeck(a.x,a.y):null,back:q.back,phase:q.phase,elapsed:q.elapsed,fraction:q.open,stowed:q.stowed,gear:a.suit?.items,prop:a.suit?.prop,
    clock:a.motionTime,precip:templeStats.climate.mode,lod:a.lod,frames:templeStats.frames}
  })
 }
 const capture=async id=>{
  await shot(id,0)
  log.rain.push(await get())
 }
 if(fit){
  const a=await get()
  assert(a.phase)
  for(const [j,angle] of [.58,-1.43,2.55].entries()){
   const start=await p.evaluate(angle=>{
    life.fitting.frame(4.37,1.13,angle)
    return 8*Math.ceil(life.fitting.state.age/8)
   },angle)
   for(const [k,t] of [.35,.88,1.21,1.62,2.05,2.46,3.42,5.55,5.94,6.46,6.94,7.52].entries()){
    await p.waitForFunction(t=>life.fitting.state.age>=t,start+t,{timeout:10000})
    await capture('view'+j+'-'+k)
   }
  }
 }else{
  const end=await p.evaluate(()=>new URL(location.href).searchParams.has('longRain')?68:31)
  let next=0,i=0,last=''
  for(;;){
   const a=await get()
   if(a.t>end||i>=96)break
   if(a.phase!==last||a.t>=next){
    last=a.phase
    next=a.t+(['opening','closing'].includes(a.phase)?.18:a.phase==='open'?1.82:1.35)
    await capture('road'+i++)
   }
   await wait(47)
  }
  assert(log.rain.some(s=>s.phase==='open'&&s.speed>.45))
  if(end===68&&log.rain[0].id==='R60800')assert(log.rain.some(s=>s.phase==='open'&&s.deck>0))
 }
 console.log(log.rain.map(s=>[s.t.toFixed(2),s.phase,s.fraction?.toFixed(2),s.prop]))
 for(const phase of ['closed','opening','open','closing']){
  assert(log.rain.some(q=>q.phase===(phase==='closed'?'folded':phase)),phase)
 }
 assert(log.rain.every(s=>s.gear.filter(i=>i==='parasol').length===1&&(s.stowed?s.back===1:s.prop==='parasol')))
 assert.equal(log.rain.at(-1).phase,'folded')
}
