const assert=require('node:assert/strict')
module.exports=async({p,key,shot,wait,log})=>{
 log.lines=[]
 await p.evaluate(()=>{
  window.samples=[]
  let f=-1
  const poll=()=>{
   const a=life.talk,c=a?.cue
   if(a&&a.facial?.near&&f!==templeStats.frames){
    f=templeStats.frames
    samples.push({f,t:life.clock,who:a.uid,line:c?.line,age:c?.elapsed,mood:c?.emotion,activity:a.activity,
     jaw:a.facial.jaw,weights:[...a.facial.weights],gaze:[...a.facial.gaze],blink:a.facial.blink})
   }
   requestAnimationFrame(poll)
  }
  poll()
 })
 for(const i of [0,3,5]){
  await p.evaluate(i=>{life.focus(i,1.16,29);samples.length=0},i)
  await wait(680);await shot('approach'+i,310)
  const near=await p.evaluate(i=>life.closest===life.eight[i].owner,i)
  if(!near){
   await p.evaluate(i=>life.focus(i,1.7,30),i);await wait(640)
  }
  await key('x')
  for(let j=0;j<13;j++)await shot('answer'+i+'-'+j,162)
  await shot('still'+i,930)
  const row=await p.evaluate(()=>({samples,hello:life.talk&&life.offer().line,name:life.talk?.name}))
  log.lines.push(row)
  console.log(row.name,row.hello,row.samples.length)
  if(row.name)await key('x')
  await wait(450)
 }
 for(const r of log.lines){
  assert(r.name&&r.samples.length>35)
  assert(r.samples.some(s=>s.line===r.hello&&s.jaw>.3))
  assert(r.samples.at(-1).jaw<.1)
 }
}
