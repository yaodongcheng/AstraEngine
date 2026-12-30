// Observe an actual shift. No queue placement, actor warp, time jump or task injection.
const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log,wait})=>{
 const uid=new URLSearchParams(log.query).get('relay')
 assert(uid)
 await key('h')
 const read=()=>p.evaluate(uid=>{
  const w=life.byId.get(uid),c=w.shift,o=c.owner
  const view=a=>({id:a.uid,x:a.x,y:a.y,z:a.z,angle:a.angle,task:a.activity,work:a.work,action:a.action,station:a.station?.kind,assignment:a.assignment?.task,
   seated:a.restPhase,shop:a.inside?.id,tool:a.suit?.prop,hand:a.handTool,say:a.speech})
  return {worker:view(w),owner:view(o),shop:c.b.id,t:life.clock,frame:templeStats.frames,phase:c.phase,count:c.count,task:c.task,
   reason:c.reason,stock:c.b.stock,sales:c.b.sales,waiting:c.b.queue.length,clock:c.at,eye:templeStats.eye,seeing:templeStats.people.visible,
   assigned:life.shifts.length,starts:life.info.shiftStarts,done:life.info.shiftReturns,missed:life.info.shiftMissed,
   supporting:life.shifts.filter(k=>k.count).map(k=>k.worker.uid)}
 },uid)
 log.lens=await p.evaluate(()=>templeStats.shiftLens)
 log.points=await p.evaluate(()=>life.shifts.map(c=>[c.worker.uid,c.owner.uid,c.b.id,c.at,c.spot,c.meet,c.seat]))
 const samples=log.shift=[]
 let i=0,prior='',next=0,end=103
 while(i<100){
  const s=await read()
  samples.push(s)
  const label=[s.phase,s.count,s.reason,s.worker.station,s.worker.seated>0,s.owner.seated>0].join('|')
  if(label!==prior||s.t>=next){
   prior=label
   next=s.t+(['交班','让位','替班','回柜','交还'].includes(s.phase)?.7:3.75)
   await shot('shift'+i++,0)
  }
  if(s.count&&s.phase==='交还')end=Math.min(end,s.t+4.15)
  if(s.t>end)break
  await wait(80)
 }
 const phases=[...new Set(samples.map(s=>s.phase))]
 console.log('shift',uid,log.lens,phases,samples.at(-1))
 for(const k of ['赴班','交班','让位','替班','回柜','交还'])assert(phases.includes(k),k)
 assert(samples.some(s=>s.phase==='替班'&&s.worker.station&&s.worker.work&&s.owner.seated>.8))
 assert(samples.every(s=>s.shop===s.owner.id&&(!s.worker.station||!s.owner.station)))
 assert.equal(samples.at(-1).count,1)
}
