// Real browser fire drill. Observe the normal I key path and retain the first
// response of everyone inside the 24 m hearing radius, including slow departures.
const assert=require('node:assert/strict')
module.exports=async({p,shot,key,log})=>{
 await key('h')
 const warm=Number(new URLSearchParams(log.query).get('warm')||8)
 await p.waitForFunction(t=>life.clock>t,warm-.5,{timeout:120000})
 await shot('before',20)
 await p.waitForFunction(t=>life.clock>=t,warm)
 // Capture the current population synchronously in the same keydown task,
 // before the normal handler starts the event and changes the camera.
 await p.evaluate(()=>window.addEventListener('keydown',function onAlarm(e){
  if(e.code!=='KeyI')return
  window.removeEventListener('keydown',onAlarm,true)
  const b=life.eight[0],fire=b.at(2.71,7.2)
  const inRoom=(a,b)=>{
   if(!b)return false
   const x=a.x-b.x,y=a.y-b.y,u=(x*b.c-y*b.v)/b.s,v=(-x*b.v-y*b.c)/b.s
   return Math.abs(u)<4.5&&v> -4.65&&v<5.12
  }
  const people=life.actors.filter(a=>Math.hypot(a.x-fire[0],a.y-fire[1])<24).map(a=>{
   const room=[a.inside,a.arriveShop,!a.rank&&a.biz].find(b=>inRoom(a,b))
   return {uid:a.uid,start:[a.x,a.y],gap:Math.hypot(a.x-fire[0],a.y-fire[1]),room:room?.id,activity:a.activity}
  })
  const rows=people.map(r=>[r,life.byId.get(r.uid),life.byId.get(r.room)?.biz])
  const rec=window.watchAlarm={fire,people,origin:'keydown',frames:0,max:0,peak:0,queue:0,closest:{d:Infinity},contacts:0,rescue:{},before:life.clock}
  function sample(){
   const c=life.incident,t=c.age
   if(t>0){
    const info=life.info
    rec.frames++;rec.max=Math.max(rec.max,info.decisions);rec.peak=Math.max(rec.peak,info.priority||0)
    rec.queue=Math.max(rec.queue,info.alarmQueue||0)
    if(life.fire){
     for(const [r,a,b] of rows){
      if(a.rescue){r.rescue=true;continue}
      if(a.state==='alarm')r.alarm??=t
      if(a.action==='避火'||a.displaced)r.plan??=t
      if(r.alarm&&Math.hypot(a.x-r.start[0],a.y-r.start[1])>.15)r.move??=t
      if(b&&!inRoom(a,b))r.exit??=t
      if(Math.hypot(a.x-fire[0],a.y-fire[1])>=24)r.safe??=t
     }
     for(let i=0;i<rows.length;i++)for(let j=0;j<i;j++){
      const a=rows[i][1],b=rows[j][1],d=Math.hypot(a.x-b.x,a.y-b.y)
      if(d<rec.closest.d)rec.closest={d,t,u:a.uid,v:b.uid}
      if(d<.34)rec.contacts++
     }
     for(const a of life.actors)if(a.rescue){
      const q=rec.rescue[a.uid]??={well:a.well,start:t}
      if(a.action==='取水')q.fetch??=t
      if(a.bucket)q.filled??=t
      if(a.action==='救火')q.back??=t
     }
    }else{rec.clear=t;return}
   }
   if(t<56)requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
 },true))
 await key('i')
 for(const t of [.1,.3,.55,.8,1,1.25,1.5,2,2.5,3,4,5,6,8,10,14,18,22,26,28,30,31,32,33,34,35,37,41,45,50,55]){
  await p.waitForFunction(t=>life.incident.age>=t||watchAlarm.clear,t,{timeout:14000})
  if(await p.evaluate(()=>watchAlarm.clear))break
  await shot('fire'+t,5)
 }
 log.drill=await p.evaluate(()=>({...watchAlarm,events:life.incident.events,pours:life.incident.pours,manual:life.incident.manual,info:life.info}))
 await shot('after',1200)
 const q=log.drill
 console.log(q.people.length,q.frames,q.peak,q.max,q.clear,q.closest)
 assert(q.frames>150&&q.max<=6&&q.clear&&!q.manual&&q.pours.some(x=>x.impact))
 if(new URLSearchParams(log.query).has('strictDrill')){
  const civilians=q.people.filter(r=>!r.rescue)
  assert(civilians.length&&civilians.some(r=>r.room))
  assert.equal(q.contacts,0,'Centres within 34 cm')
  assert.deepEqual(civilians.filter(r=>!r.safe||(r.room&&!r.exit)).map(r=>r.uid),[],'Still inside the alarm radius or room')
 }
}
