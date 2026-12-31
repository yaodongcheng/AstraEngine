import test from 'node:test'
import assert from 'node:assert/strict'
import {createFocusTracker,createAttention} from '@astra/engine/focus'

test('attention follows the person across lines, pauses and the wait for a reply',()=>{
 const focus=createAttention(),guest={eye:[1,2,3]},player={eye:[4,5,6]}
 const read=t=>t.eye
 const id=focus.begin(guest,{priority:5})
 for(let i=0;i<300;i++){
  if(i===47)focus.begin(player,{priority:1})
  guest.eye[0]+=.01
  const aim=focus.step(.04,read)
  assert.equal(aim.id,id)
  assert.deepEqual(aim.point,guest.eye)
 }
 focus.end(id,.6)
 for(let i=0;i<14;i++)assert.equal(focus.step(.04,read).target,guest)
 assert.equal(focus.step(.04,read).target,player)
})

test('a brief interruption resumes the same subject, stale callbacks cannot cancel a new exchange',()=>{
 const f=createAttention(),read=t=>[t,0,1]
 const id=f.begin(1,{priority:4})
 f.step(.1,read)
 const peer=f.begin(2,{priority:4})
 assert.equal(f.step(.01,read).id,id)
 f.end(peer)
 f.begin(3,{priority:10,duration:.2})
 assert.equal(f.step(.1,read).target,3)
 assert.equal(f.step(0,read).target,3)
 assert.equal(f.step(.1,read).target,1)
 f.reset()
 const fresh=f.begin(1)
 assert.equal(f.end(id),false)
 assert.equal(f.step(.1,read).id,fresh)
})

test('losing a subject briefly preserves a copy of the last point, prolonged absence releases it',()=>{
 const f=createAttention({grace:.25}),eye=[1,2,3]
 f.begin(5)
 f.step(.02,()=>eye)
 eye[0]=6
 assert.equal(f.step(.2,()=>null).point[0],1)
 assert.equal(f.step(.04,()=>eye).point[0],6)
 assert.equal(f.step(.25,()=>null),null)
 assert.equal(f.step(.04,()=>eye),null)
 assert.throws(()=>f.begin(null))
 assert.throws(()=>f.begin(1,{duration:0}))
 assert.throws(()=>f.step(-1,()=>null))
})

const origin=[2,4,1.6]
const point=(yaw,pitch=0)=>[2+Math.cos(yaw),4+Math.sin(yaw),1.6+Math.tan(pitch)]
const near=(a,b,eps=1e-5)=>assert(Math.abs(a-b)<eps,`${a} and ${b}`)
function settle(mode,angle,pitch=0,hz=60){
 const tracker=createFocusTracker()
 for(let i=0;i<3*hz;i++)tracker.step(1/hz,origin,0,point(angle,pitch),mode)
 return tracker.pose
}
test('focus allocates a single gaze direction and does not add the target four times',()=>{
 for(const [mode,yaw,pitch] of [['eyes',.21,-.15],['head',-.95,.47],['torso',1.45,-.65],['body',2.45,.52]]){
  const p=settle(mode,yaw,pitch)
  near(p.yaw,yaw,.001);near(p.pitch,pitch,.001)
  assert.equal(p.limited,false)
  if(mode!=='body')assert.equal(p.body.yaw,0)
  if(mode==='eyes'||mode==='head')assert.equal(p.torso.yaw,0)
  if(mode==='eyes')assert.equal(p.head.yaw,0)
  assert(Math.abs(p.eyes.yaw)<=.31&&Math.abs(p.eyes.pitch)<=.19)
  assert(Math.abs(p.head.yaw)<=.82&&Math.abs(p.torso.yaw)<=.52)
 }
 const p=settle('eyes',1.7,.7)
 assert(p.limited);near(p.yaw,.31);near(p.pitch,.19)
 assert.equal(settle('body',.3).body.yaw,0)
})
test('short look leads with the eyes, then hands off to slower layers at different frame rates',()=>{
 const f=createFocusTracker(),t=point(2)
 const p=f.step(.04,origin,0,t)
 assert(p.eyes.yaw>p.head.yaw&&p.head.yaw>p.torso.yaw&&!p.body.yaw)
 function at(fps){
  const a=createFocusTracker()
  for(let i=0;i<fps;i++)a.step(1/fps,origin,0,t)
  return a.pose
 }
 for(const k of ['eyes','head','torso','body'])near(at(25)[k].yaw,at(60)[k].yaw,.01)
})
test('pause, rear seam, moving heading, vertical target, cancellation and reset',()=>{
 const f=createFocusTracker()
 for(let i=0;i<200;i++){
  const p=f.step(.02,origin,0,point(Math.PI+(i%2?-.01:.01)))
  assert(p.body.yaw<=0)
 }
 const frozen=structuredClone(f.pose)
 assert.deepEqual(f.step(0,origin,1,null),frozen)
 for(let i=0;i<200;i++)f.step(.02,origin,0,null)
 near(f.pose.yaw,0)
 f.reset()
 f.step(1,origin,Math.PI-.05,point(-Math.PI+.05))
 near(f.pose.yaw,.1,.001)
 f.step(.05,origin,0,[2,4,10])
 assert(f.pose.pitch>0&&f.pose.limited)
 f.step(.2,origin,0,origin)
 assert(!f.pose.distance)
 assert.equal(f.reset().pitch,0)
 assert.throws(()=>f.step(-1,origin,0,null))
 assert.throws(()=>f.step(.1,origin,0,[1,NaN,2]))
 assert.throws(()=>createFocusTracker({speeds:[2,0,1,2]}))
})
