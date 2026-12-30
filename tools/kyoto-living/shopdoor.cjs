const assert=require('node:assert/strict')
module.exports=async({p,shot,log,wait,key})=>{
 if(await p.evaluate(()=>!!life.fitting)){
  await key('h')
  log.pose=[]
  for(const [i,angle] of [Math.PI+.52,Math.PI/2+.23].entries()){
   const start=await p.evaluate(angle=>{
    const f=life.fitting
    f.frame(3.21,1.04,angle,.36)
    return Math.ceil(f.state.age/6.4)*6.4
   },angle)
   for(const [j,at] of [.3,.52,.82,1.05,1.32,1.85,2.26,2.6,3.62,4.3,4.85,5.2,5.71].entries()){
    await p.waitForFunction(x=>life.fitting.state.age>=x,start+at)
    await shot('demo'+i+'-'+j,0)
    log.pose.push(await p.evaluate(()=>{
     const a=life.fitting.actor
     return {...life.rig.shutterDemo(a,a.motionTime),panels:templeStats.people.panels}
    }))
   }
  }
  assert(log.pose.every(v=>v.panels===2))
  return
 }
 const id=+new URL(p.url()).searchParams.get('door')
 log.passage=[]
 log.timeline=[]
 const capture=async label=>{
  await shot(label,0)
  const r=await p.evaluate(id=>{
   const b=life.eight[id],a=b.owner,x=templeStats.eye[0]-b.x,y=templeStats.eye[1]-b.y
   return {uid:a.uid,time:life.clock,motion:a.activity,passage:-(x*b.v+y*b.c)/b.s,
    ...b.shutter,observer:life.observer?.uid,elapsed:a.shutter?.elapsed,
    pos:[a.x,a.y,a.z],panels:templeStats.people.panels}
  },id)
  log.passage.push({label,...r});console.log(label,r.motion,r.phase,r.open,r.passage)
  return r
 }
 const hours=await p.evaluate(id=>{
  const b=life.eight[id];life.hour(b.open-.14)
  return {start:b.open,end:b.close}
 },id)
 await wait(920)
 await capture('before')
 const transition=async(opening)=>{
  const tag=opening?'open':'close'
  await p.evaluate(({id,hour})=>{
   const b=life.eight[id]
   life.hour(hour)
   window.shotTrack={start:life.clock,rows:[]}
   const track=window.shotTrack
   function tick(){
    if(track!==window.shotTrack)return
    track.rows.push([life.clock,b.shutter.open,b.shutter.phase,b.owner.activity,b.owner.shutter?.elapsed,templeStats.people.panels])
    if(life.clock-track.start<31)requestAnimationFrame(tick)
   }
   tick()
  },{id,hour:opening?hours.start+.09:hours.end+.05})
  let step=0,prev='',began=Date.now(),last=0
  while(Date.now()-began<26000){
   await wait(72)
   const q=await p.evaluate(id=>{const b=life.eight[id];return {...b.shutter,elapsed:b.owner.shutter?.elapsed}},id)
   if(prev!==q.phase||q.elapsed&&q.elapsed-last>.245||q[opening?'opening':'closing']){
    await capture(tag+step++);last=q.elapsed||0;prev=q.phase
   }
   if(q[opening?'opening':'closing'])break
  }
  const rows=await p.evaluate(()=>{const r=window.shotTrack.rows;window.shotTrack=null;return r})
  log.timeline.push(rows)
 }
 await transition(true)
 await wait(850)
 await p.evaluate(id=>life.threshold(id,true),id)
 await capture('out')
 await transition(false)
 await p.evaluate(id=>life.visit(id),id)
 await wait(350)
 await p.keyboard.down('w');await wait(2170);await p.keyboard.up('w')
 const stop=await capture('sealed')
 await p.keyboard.down('s');await wait(840);await p.keyboard.up('s')
 await p.evaluate(t=>life.hour(t),hours.start+.6)
 await p.waitForFunction(id=>life.eight[id].shutter.open===1,id,{timeout:24000}).catch(()=>{})
 await p.evaluate(id=>life.visit(id),id)
 await p.keyboard.down('w');await wait(1950);await p.keyboard.up('w')
 const entered=await capture('entered')
 assert(log.timeline.every(run=>run.filter(r=>r[1]>0&&r[1]<1&&r[5]>=2).length>25))
 assert.equal(stop.open,0);assert(stop.passage>=4.72)
 assert.equal(entered.open,1);assert(entered.passage<4)
}
