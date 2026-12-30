// Watch two actual residents through a shower. Record weather and gait at
// capture to expose timing differences between separate GPU runs.
const assert=require('node:assert/strict')
module.exports=async({p,shot,key,log})=>{
 await key('h')
 const samples=log.feet=[]
 for(const [i,t] of [1.6,4.9,6.5,8,9.25,10.6,13.2,16.4,20,22.8,23.9,25.2,26.3,27.8,29.45,31,33,35,37,39,40.5,41.8,43.3].entries()){
  await p.waitForFunction(t=>life.clock>=t,t,{timeout:8500})
  if(i===11)await p.evaluate(()=>life.followResident('R10056'))
  const s=await p.evaluate(()=>{
   const a=life.trail
   return {t:life.clock,mode:templeStats.climate.mode,id:a.uid,coat:a.wetCoat||0,hem:a.wetHem||0,mud:a.mudHem||0,
    steps:life.wetSteps,x:a.x,y:a.y,z:a.z,speed:a.speed,angle:a.angle,wear:a.suit.preset,task:a.activity}
  })
  samples.push(s)
  await shot('sole'+i,0)
 }
 await key('w')
 await shot('exit',610)
 console.log(samples.map(s=>[s.id,s.t.toFixed(2),s.mud.toFixed(2),s.task]))
 assert(samples.some(s=>s.mud>.22&&s.speed>.25))
 assert(samples.slice(12).every(s=>s.id==='R10056'))
 assert(samples.slice(12).some(s=>s.mud>.3))
 assert(log.frames.slice(1,11).some((s,i)=>Math.abs(s.eye[2]-samples[i+1].z)<.57))
 assert.equal(log.frames.at(-1).trail,null)
}
