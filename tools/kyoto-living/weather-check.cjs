const assert=require('node:assert/strict')
module.exports=async({p,shot,key,log})=>{
 await key('h')
 await p.evaluate(()=>{
  const a=window.skySeries=[]
  function sample(){
   const r=life.trail
   a.push({...life.skySample,id:r.uid,parasol:r.parasol.phase,action:r.activity,x:r.x,y:r.y})
   if(life.clock<42)requestAnimationFrame(sample)
  }
  sample()
 })
 for(const t of [1,4.5,5.7,6.35,6.9,7.4,8,8.6,9.3,10,11,12,13,15,18,21,23,23.7,24.4,25,26,27,28,29,30,31,32,33,34,36,38,40]){
  await p.waitForFunction(t=>life.clock>=t,t,{timeout:12500})
  await shot('t'+t,5)
 }
 const rows=log.sky=await p.evaluate(()=>skySeries)
 const changes=log.changes=rows.filter((q,i)=>!i||q.parasol!==rows[i-1].parasol||q.mode!==rows[i-1].mode)
 log.maxStep=Math.max(...rows.slice(1).map((q,i)=>Math.abs(q.light-rows[i].light)))
 console.log(changes.map(x=>[x.time,x.parasol,x.mode,x.rain]),log.maxStep)
 assert(rows.length>250&&rows.some(q=>q.parasol==='open')&&rows.at(-1).parasol==='folded')
 assert(rows.every(q=>Number.isFinite(q.rain)&&Math.abs(q.rain*17600-q.fall)<.51))
 assert(rows.some(q=>q.rain>.65)&&!rows.at(-1).rain)
 if(log.query.includes('front')){
  assert(log.maxStep<.04)
  assert(rows.some(q=>q.mode===2&&q.cloud>.03&&q.rain===0))
  assert(rows.some(q=>q.mode===1&&q.cloud>.04&&q.rain===0))
 }
 assert(!log.errors.length)
}
