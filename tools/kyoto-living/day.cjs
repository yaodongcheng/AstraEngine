const assert=require('node:assert/strict')
module.exports=async({p,shot,log,key,wait})=>{
 // Let the ordinary climate clock run continuously at its default pace of 4 game minutes/s.
 await key('h')
 await p.evaluate(()=>{
  window.dayRows=[]
  const a=life.eight[0].owner,box=document.getElementById('flow')
  if(!box.checked)box.click()
  const start=performance.now()
  window.dayTimer=setInterval(()=>{
   const {hourNow,info:s}=life
   const [x,y]=a.home
   dayRows.push({t:(performance.now()-start)/1e3,h:hourNow,state:a.state,action:a.activity,work:a.work,
    x:a.x,y:a.y,d:Math.hypot(a.x-x,a.y-y),eye:templeStats.eye.slice(),standing:a.restWeight,sleep:a.sleep,seen:templeStats.people.visible,
    doors:life.shutters?.map(b=>({id:b.id,...b.shutter})),chants:s.chants,salutes:s.salutes,
    open:s.open,sales:s.sales,deliveries:s.deliveries,routes:s.noRoute,blocked:s.blocked,light:[...life.lamp],heap:performance.memory.usedJSHeapSize})
  },500)
 })
 const capture=async(id)=>{await shot(id,90)}
 await capture('start')
 const plan=[17.98,18.27,18.65,19,20.76,21.4,21.8,22.7,23.8,24.4,28.75,29.7,30.15,30.9,31.35,32.6,34.8,36.3,37.3,40,41.62]
 try{
  for(const [index,time] of plan.entries()){
   await p.waitForFunction(t=>life.hourNow+(dayRows.some(r=>r.h<1)?24:0)>=t,time,{timeout:78000})
   await capture('stage'+index)
  }
 }finally{
  log.day=await p.evaluate(()=>{clearInterval(dayTimer);return {rows:dayRows,failures:life.failures,info:life.info,merchant:life.eight[0].id}})
 }
 const rows=log.day.rows
 assert(rows.some(r=>r.sleep>.8&&r.d<.3))
 assert(rows.some(r=>r.h>7&&r.h<11&&r.work>.5&&r.state==='open'))
}
