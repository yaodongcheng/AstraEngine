import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as anim from '@astra/engine/animation'
import {humanoid} from '../tools/kyoto-actor/humanoid.js'
import {cityRigOrder} from '../tools/kyoto-living/rig-order.js'
import {passerWalk} from '../tools/kyoto-actor/cast-walk.js'

const {human:h}=cityRigOrder(humanoid())
const actor=()=>({rank:2,state:'out',strength:1,greet:0,phase:0,speed:1.21,lastTick:0})
const wrist=h.index.hand_l*7
function fixture(){
 const data=new Float32Array(h.rest.length*4)
 for(let i=0;i<4;i++){
  data.set(h.rest,i*h.rest.length)
  data[i*h.rest.length+wrist]+=(i+1)*.01
 }
 return passerWalk(anim,h,{frames:4,strides:2,stride:1.235,data:Buffer.from(data.buffer).toString('base64')})
}

test('town walk samples two consecutive strides with independent phase and support per passer',()=>{
 const walk=fixture(),a=actor(),b=actor()
 function sample(x,phase){
  x.phase=phase
  x.clipStride=walk.stride(x)
  assert.equal(x.clipStride,1.235)
  x.lastTick+=1/60
  const pose=h.rest.slice()
  walk.pose(x,pose)
  return Math.round(100*(pose[wrist]-h.rest[wrist]))
 }
 b.turnRate=3
 assert.equal(sample(a,0),1)
 assert.equal(sample(b,1),3)
 assert.equal(b.legWeight,0)
 assert.equal(a.legWeight,1)
 assert.equal(sample(a,1.5),4)
 assert.equal(sample(a,2),1)
})

test('town walk releases the pose immediately on prop use or leaving street travel',()=>{
 const walk=fixture()
 for(const changes of [{rank:0},{rank:1},{state:'rest'},{inside:{}},{carry:true},{cart:true},
   {handTool:'pole'},{parasol:{}},{pack:{}},{lantern:true},{motion:'行走'},{exchange:{}},
   {speech:0},{rescue:true},{purchaseItem:'米'},{work:1},{rite:{}},{station:{}}]){
  const a=actor()
  a.clipStride=walk.stride(a)
  walk.pose(a,h.rest.slice())
  assert.equal(a.captureWeight,1)
  Object.assign(a,changes)
  assert.equal(walk.stride(a),undefined)
  const pose=h.rest.slice()
  walk.pose(a,pose)
  assert.deepEqual(pose,h.rest)
  assert.equal(a.legWeight,0)
  assert.equal(a.captureWeight,0)
 }
})
