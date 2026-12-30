// No movement writes, skips or actor overrides. Read the current bill and
// drive the ordinary WASD view by mouse drag and key press. Preserve stalls.
const assert=require('node:assert/strict')
module.exports=async({p,key,shot,wait,log})=>{
 const id=new URLSearchParams(log.query).get('letter')
 const route=log.route=[],exchanges=log.trades=[]
 const probe=log.query.includes('streetProbe')
 if(probe)await p.evaluate(()=>{
  const state=window.passCheck={samples:0,close:0,inside:0,nearest:5,nearby:null,metres:0,track:[]}
  let last
  function sample(){
   const eye=templeStats.eye
   let d=5,who
   for(const other of life.near){
    if(other.restWeight>.5||Math.abs(other.z+1.55*other.height-eye[2])>.46)continue
    const r=Math.hypot(other.x-eye[0],other.y-eye[1])
    if(r<d){d=r;who=other.uid}
   }
   state.samples++
   if(d<.3)state.close++
   if(d<.145)state.inside++
   if(d<state.nearest){state.nearest=d;state.nearby=[life.clock,who]}
   if(last)state.metres+=Math.hypot(eye[0]-last[0],eye[1]-last[1])
   if(d<.33||state.samples%10===0)state.track.push([life.clock,eye[0],eye[1],d,who,templeStats.yaw])
   last=eye.slice()
   requestAnimationFrame(sample)
  }
  sample()
 })
 const pos=()=>p.evaluate(()=>{
  const c=life.commissions,q=c.status(),s=templeStats,b=life.basket
  const shown=id=>!document.getElementById(id).hidden?document.getElementById(id).innerText:''
  return {t:life.clock,eye:s.eye,yaw:s.yaw,near:life.closest?.uid,who:life.talk?.uid,q,last:b.last,parcel:b.parcel,
   notice:c.last,guide:c.guide(s.eye,s.yaw),info:shown('waypost'),dialog:shown('business'),ticket:c.list(),pending:b.pending?.kind,
   delivered:life.info.playerDeliveries,stores:life.eight.map(a=>[a.id,a.type,a.stock,a.reserve,a.sales,a.memory.trust])}
 })
 const capture=async(label,ms=85)=>{
  await shot(label,ms)
  const frame=await pos()
  route.push({...frame,label})
  console.log(label,frame.q.phase,frame.near,frame.q.target,frame.q.item,frame.q.reason)
  return frame
 }
 const turn=async angle=>{
  const k=angle-(await pos()).yaw,dx=-Math.atan2(Math.sin(k),Math.cos(k))/.0038
  if(Math.abs(dx)<.2)return
  await p.mouse.move(633-dx/2,359);await p.mouse.down()
  await p.mouse.move(633+dx/2,359,{steps:Math.ceil(Math.abs(dx)/84)})
  await p.mouse.up();await wait(70)
 }
 const walk=async(leg,uid)=>{
  if((await pos()).who)await key('x')
  await wait(240)
  for(let i=0;i<22;i++){
   const r=await pos(),g=r.guide
   if(r.near===uid)break
   assert.equal(g?.targetUid,uid)
   await turn(g.heading)
   const d=Math.hypot(g.next[0]-r.eye[0],g.next[1]-r.eye[1])
   const label='walk'+leg+'-'+i
   await capture(label,60)
   await p.keyboard.down('w')
   try{
    if(probe){
     const stop=Date.now()+2400+d*920
     let angle=g.heading
     while(Date.now()<stop){
      const q=await p.evaluate(([x,y])=>{
       const dx=x-templeStats.eye[0],dy=y-templeStats.eye[1]
       return {h:Math.atan2(dy,dx),near:life.closest?.uid,d:Math.hypot(dx,dy)}
      },g.next)
      if(q.near===uid||q.d<.32)break
      const correction=Math.atan2(Math.sin(q.h-angle),Math.cos(q.h-angle))
      if(Math.abs(correction)>.088){angle=q.h;await turn(angle)}
      await wait(69)
     }
     log.contacts=await p.evaluate(()=>passCheck)
    }else await p.waitForFunction(({goal,uid})=>life.closest?.uid===uid||Math.hypot(templeStats.eye[0]-goal[0],templeStats.eye[1]-goal[1])<.27,
     {goal:g.next,uid},{timeout:Math.ceil(1100+d*605)}).catch(()=>{})
   }finally{await p.keyboard.up('w')}
   await wait(160)
   const after=await pos()
   if(after.near===uid)break
   if(g.arrived&&d<.44)await wait(1600)
   if(i===21)await capture(label+'-blocked')
  }
  await p.waitForFunction(uid=>life.closest?.uid===uid,uid,{timeout:10000})
  await capture('arrive'+leg)
  await key('x')
  await capture('speak'+leg)
 }
 const ready=async phase=>p.waitForFunction(phase=>{
  const q=life.commissions.status()
  return !!life.talk&&q.phase===phase&&q.ok&&!life.basket.pending
 },phase,{timeout:18000})
 await wait(650)
 const first=await capture('start'),job=first.ticket.find(r=>r.id===id)
 assert(job)
 await p.waitForFunction(uid=>life.closest?.uid===uid,job.issuerUid,{timeout:13000})
 await key('x');await ready('offer')
 await capture('offer',530)
 await p.click('#letter',{timeout:2400})
 await capture('accepted',520)
 for(let leg=0;leg<job.total;leg++){
  await ready('take')
  const depart=await pos()
  await key('u');await capture('receive'+leg,750)
  await p.waitForFunction(()=>!!life.basket.parcel&&!life.basket.pending,null,{timeout:4300})
  const sent=await capture('sent'+leg,240)
  assert.equal(sent.parcel.item,depart.q.item)
  assert.equal(sent.q.phase,'deliver')
  if(leg===0){
   // The browser test must preserve a carried parcel through a JSON round trip.
   await key('x')
   log.resumed=await p.evaluate(()=>{
    const c=life.commissions,read=()=>[c.list(),life.basket.parcel,life.info.playerDeliveries]
    const x=read()
    life.restore(JSON.parse(JSON.stringify(life.snapshot())))
    return [x,read()]
   })
   assert.deepEqual(...log.resumed)
   await capture('resumed')
  }
  await walk(leg,sent.parcel.targetUid)
  await ready('deliver')
  const before=await pos()
  await key('o');await capture('transfer'+leg,740)
  await p.waitForFunction(()=>!life.basket.pending&&!life.basket.parcel,null,{timeout:4800})
  const handover=await capture('received'+leg,590)
  assert.equal(handover.delivered,before.delivered+1)
  assert.equal(handover.q.done,leg+1)
  exchanges.push({item:sent.parcel.item,from:depart.who,to:before.who,receipt:handover.last})
 }
 if((await pos()).who!==job.issuerUid)await walk('return',job.issuerUid)
 await ready('report')
 const settled=await capture('report',430)
 await key('b')
 const seal=await capture('seal',970)
 assert.equal(seal.q.phase,'done')
 const score=r=>r.stores.find(s=>s[0]===job.issuerUid).at(-1)
 assert.equal(score(seal),Math.min(99,score(settled)+1))
 await key('b')
 const final=await capture('again',640)
 assert.equal(score(final),score(seal))
 if(probe)log.contacts=await p.evaluate(()=>passCheck)
 assert.equal(final.delivered,job.total)
 assert.equal(final.ticket.find(x=>x.id===id).receipts.length,job.total)
 assert(!log.errors.length&&route.some(q=>q.info.includes('→')))
}
