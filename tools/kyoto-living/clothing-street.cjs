const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log,wait})=>{
 const survey=()=>p.evaluate(()=>{
  const s=templeStats
  const crowd=life.actors.map(a=>{
   const suit=a.suit||life.ward.dress(a,a.overrides||{})
   return {uid:a.uid,name:a.name,age:a.age,role:a.role,rank:a.rank,sex:a.sex,state:a.activity,face:a.profile??a.portrait,
    preset:a.outfit,items:suit.items,tool:suit.tool,prop:suit.prop,hat:a.hat,x:a.x,y:a.y,d:Math.hypot(a.x-s.eye[0],a.y-s.eye[1])}
  })
  return {time:life.clock,eye:s.eye,visible:s.people.visible,crowd}
 })
 await key('h')
 log.archive=[]
 for(let i=0;i<2;i++){
  if(i)await p.evaluate(()=>{life.reset(200,'life');review.go(0)})
  await wait(640)
  log.archive.push(await survey())
  await shot('square'+i,15)
  await p.keyboard.down('w');await shot('near'+i,1120)
  await shot('between'+i,1460);await p.keyboard.up('w')
  await p.mouse.move(740,365);await p.mouse.down();await p.mouse.move(326,365,{steps:24});await p.mouse.up()
  await shot('side'+i,590)
  await p.mouse.down();await p.mouse.move(1087,368,{steps:42});await p.mouse.up()
  await shot('back'+i,460)
  log.archive.push(await survey())
 }
 for(const a of log.archive)assert.equal(a.crowd.length,200)
 const ids=r=>r.crowd.map(a=>[a.uid,a.name,a.role,a.preset,a.sex])
 assert.deepEqual(ids(log.archive[0]),ids(log.archive[2]))
}
