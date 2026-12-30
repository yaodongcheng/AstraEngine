const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log,wait})=>{
 const read=()=>p.evaluate(()=>{
  const a=life.chat?.person||life.encounters.candidate
  return {time:life.clock,selected:a?.uid,topic:life.chat?.topic,text:life.chat?.text,shown:!document.querySelector('#inEarshot').hidden,action:a?.activity,greet:a?.greet,target:a?.target,speed:a?.speed,speech:a?.speech,x:a?.x,y:a?.y,visits:a?.visits,board:document.querySelector('#waypost').textContent,pinned:life.encounters.pinned?.id}
 })
 log.report=[]
 const step=async(name,ms=420)=>{await shot(name,ms);const s=await read();log.report.push({name,...s});return s}
 const first=await step('first',110)
 assert(first.selected&&first.shown)
 await key('x')
 const q=await step('greet',1080)
 assert.equal(q.topic,'greet');assert.equal(q.speed,0)
 await key('n')
 const pin=await step('directions',670)
 assert(pin.pinned&&pin.board)
 await p.locator('#askFriend').click({timeout:3500})
 assert.equal((await step('friend')).topic,'friend')
 await key('x')
 await step('bye',110)
 await key('x')
 const again=await step('again',470)
 assert.equal(again.visits,q.visits+1)
 await key('Escape')
 await step('resume',1770)
 log.followup=await p.evaluate(uid=>{
  const a=life.byId.get(uid)
  return {x:a.x,y:a.y,visited:a.visits,activity:a.activity,chat:!!life.chat}
 },q.selected)
 assert(!log.followup.chat)
 assert(Math.hypot(log.followup.x-q.x,log.followup.y-q.y)>.18)
 await p.evaluate(()=>{life.watch(life.byId.get('R10001'))})
 await step('street')
}
