const assert=require('node:assert/strict')
module.exports=async({p,key,log,shot})=>{
 await key('h')
 const options=new URLSearchParams(log.query)
 if(options.has('fit')){
  const posed=log.posed=[]
  const select=(id,v)=>p.locator('#fit-'+id).selectOption(v,{force:true,timeout:3000})
  for(const [i,[suit,motion,age,yaw,d,z]] of [
   ['ai','静立',1,.47,1.38,.23],['asagi','静立',2,1.33,1.44,.22],
   ['ume','行走',.41,.85,1.64,.26],['porter','挑担',1.63,-1.22,1.94,.34],
   ['rice','行走',.85,2.39,1.54,.19],['ai','奔跑',.92,-1.53,1.98,.41],
   ['asagi','盘坐',4,-.66,2.84,.53],['ai','静立',1,-.44,3.52,1.01]
  ].entries()){
   await select('suit',suit)
   await select('motion',motion)
   await p.evaluate(([age,yaw,d,z])=>{
    const f=life.fitting
    f.state.paused=true;f.state.age=age;f.frame(d,z,yaw)
   },[age,yaw,d,z])
   for(const off of [true,false]){
    await p.evaluate(off=>templeStats.people.hideSoles=off,off)
    await shot('feet'+i+(off?'a':'b'),245)
    const s=await p.evaluate(()=>({pose:Array.from(life.fitting.actor.palette),eye:templeStats.eye,yaw:templeStats.yaw,
     pitch:templeStats.pitch,parts:life.fitting.actor.suit.items,pairs:templeStats.people.solePairs}))
    assert.equal(s.pairs,2)
    if(!off)assert.deepEqual(s,posed.at(-1))
    posed.push(s)
   }
  }
 }else{
  await p.evaluate(()=>{
   const data=window.heights=[]
   const sample=()=>{
    const a=life.trail,H=templeStats.people.heights
    if(H?.length===2&&a)data.push([templeStats.frames,life.clock,a.uid,a.x,a.y,a.z,a.speed,H[0][1],H[0][2],H[1][1],H[1][2]])
    if(life.clock<51)requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
  })
  for(const [i,t] of [1.6,4.9,6.5,8,9.25,10.6,13.2,16.4,20,22.8,23.9,25.2,26.3,27.8,29.45,31,33,35,37,39,40.5,41.8,43.3].entries()){
   await p.waitForFunction(t=>life.clock>=t,t,{timeout:8500})
   if(i===11)await p.evaluate(()=>life.followResident('R10056'))
   await shot('sole'+i,0)
  }
  log.samples=await p.evaluate(()=>window.heights)
  assert(log.samples.length>1250)
 }
 assert(log.frames.every(f=>!f.missing&&!f.failures.length&&f.msaa===4))
}
