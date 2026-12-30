// Runs serially inside inspect.cjs. Only the camera and observation
// hooks are changed; actors choose their own actions, paths and turns.
const assert=require('node:assert/strict')
const survey=require('./motion-walk.cjs')
module.exports=options=>survey({...options,sequence:async()=>{
 const {p,shot,log}=options
 const {who,chatUntil}=await p.evaluate(()=>{
  const a=life.trail,b=life.byId.get(a?.partner||a?.relation)
  if(!a||!b)throw Error('Requires follow=R10003 and a social partner')
  const rig=life.rig,index=rig.human.index,read=rig.sample,focus=rig.focusEye
  const eyes=new WeakMap()
  const history=[],ids=[a.uid,b.uid]
  window.friendTurn=null
  if(focus)rig.focusEye=function(person,t,still){
   const value=focus.call(this,person,t,still)
   if(ids.includes(person.uid))eyes.set(person,{t,value})
   return value
  }
  rig.sample=function(person,t,still){
   const m=read.call(this,person,t,still)
   if(still||!ids.includes(person.uid))return m
   const actor=person===a?b:a
   function rotation(k){
    const j=16*index[k]
    return [person.angle+Math.atan2(-m[j+4],m[j+5]),Math.atan2(m[j+6],Math.hypot(m[j+4],m[j+5]))]
   }
   const f=person.facial,eye=eyes.get(person)
   if(person===a&&window.friendTurn===null&&person.activity!=='交谈'&&Math.abs(person.turnRate)>1.4)window.friendTurn=t
   history.push({uid:person.uid,frame:templeStats.frames,t,tick:person.lastTick,visible:person.poseVisible,
    poseLOD:person.poseLOD,lod:person.lod,action:person.activity,angle:person.angle,rate:person.turnRate,
    partner:actor.uid,toward:Math.atan2(actor.y-person.y,actor.x-person.x),speed:person.speed,phase:person.phase,
    x:person.x,y:person.y,z:person.z,width:person.width,height:person.height,m:person.strength,stride:person.stride,
    rank:person.rank,chat:person.partner,nodTo:person.nodTo,tool:person.handTool,cart:!!person.cart,carry:!!person.carry,
    floor:[person.contactL,person.contactR],slope:[person.pitchL,person.pitchR],
    correctedEye:eye?.t===t?eye.value:undefined,
    chest:rotation('spine_03'),neck:rotation('neck_01'),head:rotation('head'),
    state:person.poseState,look:person.look,eyeLead:person.eyeLead,lookX:f?.gaze[0],lookY:f?.gaze[1],
    gain:f?.gain,blink:f?.blink,nod:person.nod,tilt:person.tilt,relation:person.relation,
    greet:person.greet,greetTime:person.greetTime,speech:person.speech,age:person.age,temper:person.temper,work:person.work})
   return m
  }
  window.stopFriendSurvey=()=>{rig.sample=read;if(focus)rig.focusEye=focus;delete window.friendTurn;delete window.stopFriendSurvey;return history}
  life.watch(a,1.17)
  return {who:ids,chatUntil:a.chatUntil}
 })
 const ready=async t=>p.waitForFunction(at=>life.clock>=at,t,{timeout:40000})
 const shots=[]
 let departure
 async function take(name,t){
  await ready(t);await shot(name,0)
  shots.push(await p.evaluate(name=>({name,time:life.clock,frame:templeStats.frames,eye:templeStats.eye}),name))
 }
 try{
  await take('greeting',1.4)
  await take('listen',4.2)
  if(Number.isFinite(chatUntil))await take('pause',chatUntil-.24)
  const value=await p.waitForFunction(()=>window.friendTurn!==null&&window.friendTurn,null,{timeout:24000})
  departure=await value.jsonValue()
  // Do not stop animation for the screenshots. The skin stream also
  // records frames omitted by asynchronous JPEG encoding.
  for(const [i,dt] of [0,.12,.24,.38,.54,.73,.91].entries())await take('leave'+i,departure+dt)
  await p.evaluate(uid=>life.followResident(uid),who[0])
  await take('pair',departure+1.62)
  await take('street',departure+3.23)
  await take('crossing',17.2)
  await take('walk',19.7)
 }finally{
  const history=await p.evaluate(()=>window.stopFriendSurvey())
  log.friends={who,chatUntil,departure,shots,history}
  console.log('Tracked partners',who,history.length,shots.map(f=>f.time.toFixed(3)))
  assert(history.some(r=>r.action==='交谈'))
  assert(history.some(r=>Math.abs(r.rate)>1.4))
 }
}})
