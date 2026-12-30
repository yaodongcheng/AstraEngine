const assert=require('node:assert/strict')
module.exports=async({p,shot,key,log,wait})=>{
 log.route=[]
 const position=()=>p.evaluate(()=>({eye:templeStats.eye,yaw:templeStats.yaw,near:life.closest?.uid,guide:document.querySelector('#waypost').innerText,visible:!document.querySelector('#waypost').hidden,receipt:life.basket.last?.reason,target:life.basket.parcel?.targetUid,wait:life.basket.pending?.uid}))
 const capture=async label=>{
  await shot(label,110)
  const r=await position();log.route.push(r);console.log(label,r.eye,r.near,r.guide)
 }
 const turn=async angle=>{
  const k=angle-(await position()).yaw
  const dx=-Math.atan2(Math.sin(k),Math.cos(k))/.0038
  await p.mouse.move(635-dx/2,343);await p.mouse.down()
  await p.mouse.move(635+dx/2,343,{steps:Math.ceil(Math.abs(dx)/90)})
  await p.mouse.up();await wait(68)
 }
 await wait(480)
 const start=await position()
 await p.keyboard.down('w')
 await p.waitForFunction(([x,y])=>Math.hypot(templeStats.eye[0]-x,templeStats.eye[1]-y)>3.92,start.eye,{timeout:5500})
 await p.keyboard.up('w');await wait(520)
 await p.waitForFunction(()=>life.closest===life.eight[0].owner,null,{timeout:3500})
 await key('x');await capture('hello')
 await p.waitForFunction(()=>life.offer().take.ok,null,{timeout:6400})
 await key('u')
 await p.waitForFunction(()=>!!life.basket.parcel,null,{timeout:3600})
 await capture('parcel');await key('x')
 await turn(-Math.PI/2);await p.keyboard.down('w')
 await p.waitForFunction(()=>!!life.encounters.parcelRoute,null,{timeout:6600})
 await p.keyboard.up('w');await capture('outside')
 log.bill=await p.evaluate(()=>life.encounters.parcelRoute.points)
 // Only read coordinates. All changes to position are keyboard and mouse input.
 const next=()=>p.evaluate(()=>life.encounters.parcelRoute.guide(templeStats.eye,templeStats.yaw))
 for(let i=0;i<14;i++){
  if((await position()).near===log.route[1].target)break
  const q=await next()
  await turn(q.heading)
  await capture('turn'+i)
  const walk=q.arrived?1:Math.hypot(...q.next.map((v,j)=>v-log.route.at(-1).eye[j]))
  await p.keyboard.down('w')
  await p.waitForFunction(({goal,uid})=>life.closest?.uid===uid||Math.hypot(templeStats.eye[0]-goal[0],templeStats.eye[1]-goal[1])<.29,{goal:q.next,uid:log.route[1].target},{timeout:Math.ceil(1400+walk*610)}).catch(()=>{})
  await p.keyboard.up('w')
  await capture('step'+i)
 }
 assert(log.route.some(r=>r.visible&&r.guide.includes('白米')))
 if((await position()).near!==log.route[1].target){
  await p.keyboard.down('w')
  await p.waitForFunction(uid=>life.closest?.uid===uid,log.route[1].target,{timeout:1550}).catch(()=>{})
  await p.keyboard.up('w')
 }
 assert.equal((await position()).near,log.route[1].target)
 await key('x');await capture('hello2')
 await p.waitForFunction(()=>life.offer().deliver.ok,null,{timeout:5600})
 await key('o');await capture('give')
 await wait(1480);await capture('finish')
 assert.equal(await p.evaluate(()=>life.info.playerDeliveries),1)
 assert(!(await position()).target)
}
