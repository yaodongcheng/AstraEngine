// Independent browser test for the fast visit option, UI saves and
// cancellation. The separate letter-walk run takes the actual street.
const assert=require('node:assert/strict')
module.exports=async({p,shot,key,wait,log})=>{
 const click=id=>p.locator('#'+id).click({timeout:4000})
 const state=()=>p.evaluate(()=>({jobs:life.commissions.list(),status:life.commissions.status(),basket:life.basket,shop:life.closest?.uid,report:document.getElementById('receipt').textContent,card:document.getElementById('billPages').innerText}))
 const mark=async label=>{
  await shot(label,235)
  const q=await state()
  log.steps.push({label,...q})
  return q
 }
 log.steps=[]
 const study=new URLSearchParams(log.query).has('wares')
 const sample=async(i,take)=>{
  if(!study)return
  const prop=['fanTray','scentTray','shoeTray'][i],k=take?'U':'O'
  for(const t of [.13,.39,.62,.84]){
   await p.waitForFunction(t=>{
    const q=life.basket.pending
    return !q||(life.clock-q.start)/q.seconds>=t
   },t,{timeout:2200})
   const q=await p.evaluate(()=>{
    const a=templeStats.people.playerParcel
    return {prop:a?.prop,hands:a?.hands,e:a?.e,x:a?.x,y:a?.y,z:a?.z}
   })
   ;(log.goods??=[]).push({i,k,t,...q})
   await shot(k+i+'-'+Math.round(t*100),0)
  }
  const samples=log.goods.filter(q=>q.i===i&&q.k===k)
  assert(samples.every(q=>!q.prop||q.prop===prop)&&samples.some(q=>q.hands)&&samples.some(q=>q.hands===false))
 }
 const host=async uid=>{
  await p.waitForFunction(uid=>life.closest?.uid===uid,uid,{timeout:10500})
  await key('x')
  await p.waitForFunction(()=>life.talk&&life.offer().ok,null,{timeout:8800})
 }
 const ready=phase=>p.waitForFunction(phase=>{const q=life.commissions.status();return q.phase===phase&&q.ok},phase,{timeout:13000})
 const open=async()=>{
  if(await p.evaluate(()=>!!life.talk))await key('x')
  await key('l')
  await p.locator('#commissionLog').waitFor({state:'visible'})
  if(!await p.evaluate(()=>document.getElementById('commissionLog').open))await p.click('#commissionLog summary')
 }
 const job=(await state()).jobs.find(q=>q.id==='fan')
 await host(job.issuerUid)
 await ready('offer')
 if(!log.query.includes('fastKeys'))await p.locator('#letter:enabled').waitFor({state:'visible',timeout:4500})
 await key('b')
 assert((await mark('start')).status.active)
 await click('releaseErrand')
 await mark('warning')
 await key('x');await wait(150)
 await host(job.issuerUid)
 await click('releaseErrand')
 assert((await mark('warning2')).status.active)
 await click('releaseErrand')
 assert(!(await mark('cancelled')).status.active)
 await ready('offer')
 if(!log.query.includes('fastKeys'))await p.locator('#letter:enabled').waitFor({state:'visible',timeout:4500})
 await key('b')
 for(let i=0;i<job.total;i++){
  await ready('take');await key('u');await sample(i,true)
  await p.waitForFunction(()=>!!life.basket.parcel&&!life.basket.pending,null,{timeout:5200})
  await open()
  const card=await mark('order'+i)
  assert(card.card.includes('在途'))
  if(!i){
   await click('saveLife')
   const a=await mark('saved')
   assert(a.report.includes('已记录'))
   await click('loadLife')
   const b=await mark('loaded')
   assert(b.report.includes('已恢复'))
   assert.deepEqual(a.jobs,b.jobs)
   assert.deepEqual(a.basket.parcel,b.basket.parcel)
  }
  await click('visit-fan')
  await host(card.basket.parcel.targetUid)
  await ready('deliver')
  await key('o');await sample(i,false)
  await p.waitForFunction(()=>!life.basket.pending&&!life.basket.parcel,null,{timeout:5000})
  const q=await mark('received'+i)
  assert.equal(q.status.done,i+1)
 }
 await ready('report')
 if(!log.query.includes('fastKeys'))await p.locator('#letter:enabled').waitFor({state:'visible',timeout:4500})
 await key('b')
 await mark('stamp')
 await open()
 const result=await mark('closed')
 assert(result.card.includes('已印')&&result.card.match(/回执/g)?.length===3)
 await click('visit-greens')
 await host(result.jobs.find(q=>q.id==='greens').issuerUid)
 const next=await mark('next')
 assert.equal(next.status.phase,'offer')
 assert(!log.errors.length)
}
