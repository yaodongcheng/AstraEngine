// Follow an existing visit without teleporting, retargeting, or retiming it.
// inspect.cjs <pw> <dir> gait 'light=0&hour=10.9&follow=R10017' motion-steps
module.exports=async args=>{
 const {p,shot,log}=args
 const sequence=async()=>{
  const id=await p.evaluate(()=>life.trail?.uid)
  if(!id)throw Error('Set follow=R10017')
  log.walkTargets.push({mode:'亲友赴约',target:id})
  const marks=[1,2.4,3,6,14,15.8,16.1,16.4,16.7,17,17.3,19.9,20.2,20.5,20.8,21.1,
   24,26,29,32,38,44,48,48.7,49,49.3,49.6,49.9,50.2,50.5,51,55,59,60,62,63,64,65]
  for(let i=0;i<marks.length;i++){
   await p.waitForFunction(t=>life.clock>=t,marks[i],{timeout:18000})
   await shot('step'+i,0)
  }
 }
 return require('./motion-walk.cjs')({...args,sequence})
}
