const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log,wait})=>{
 log.pen=[]
 const fit=await p.evaluate(()=>!!life.fitting)
 const inspect=async(k)=>{
  await shot(k,0)
  log.pen.push(await p.evaluate(()=>{
   const a=life.fitting?.actor||life.eight[2].owner
   return {frame:templeStats.frames,open:a.ledgerOpen,progress:a.ledgerProgress,tool:a.suit?.prop,clock:life.clock,
    motion:a.motionTime,name:a.name,activity:a.activity,age:a.assignmentTime,job:a.assignment?.task}
  }))
 }
 if(fit){
  await key('h')
  for(const [i,view] of ['hands','front','right'].entries()){
   const start=await p.evaluate(i=>{
    const f=life.fitting
    if(i===1)f.frame(1.71,1.275,.52)
    if(i===2)f.frame(.63,1.075,-1.79,.67,.32)
    return Math.ceil(f.state.age/7)*7
   },i)
   for(const [n,t] of [.18,.68,1.18,1.65,2.6,3.4,4.6,5.5,6,6.72].entries()){
    await p.waitForFunction(t=>life.fitting.state.age>=t,start+t)
    await inspect(view+n)
   }
  }
 }else{
  await p.waitForFunction(()=>life.eight[2].owner.suit?.prop==='ledger',null,{timeout:30000})
  for(let j=0;j<24;j++){
   await inspect('work'+j)
   await wait(280)
  }
 }
 console.log(log.pen.map(v=>[v.tool,v.open?.toFixed(2),v.progress?.toFixed(2)]))
 assert(log.pen.some(v=>v.open>.98&&v.progress>.8))
 assert(log.pen.some(v=>v.open>.95&&v.progress<.13))
}
