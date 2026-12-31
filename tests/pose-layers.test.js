import test from 'node:test'
import assert from 'node:assert/strict'
import {compilePoseLayers,createContactIK,createPoseWriter} from '@astra/engine/animation'

const tree=[-1,0,1,2,1]
function rest(){
  return new Float32Array([
    0,0,0,0,0,0,1, 0,0,0,0,0,0,1,
    1,0,0,0,0,0,1, 1,0,0,0,0,0,1, 0,1,0,0,0,0,1
  ])
}
function close(a,b){
  assert.equal(a.length,b.length)
  a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-5,JSON.stringify([a,b])))
}
function actual(pose,socket=[0,0,0]){
  const writer=createPoseWriter(tree,new Float32Array(80))
  writer.write(new Float32Array(80),0,pose)
  const m=writer.matrices[3]
  return [0,1,2].map(i=>m[12+i]+m[i]*socket[0]+m[i+4]*socket[1]+m[i+8]*socket[2])
}
test('branch inheritance, exclusions, individual bones and priority compose in local space',()=>{
  const layers=compilePoseLayers(tree,{
    wrist:{priority:3,bones:[3],mode:'additive'},
    hand:{priority:2,bones:[[3,.5]]},
    body:{branches:[1,[4,0]],bones:[[1,.25]]}
  })()
  const body=rest(),hand=rest(),wrist=rest()
  for(let i=0;i<5;i++)body[7*i]=4
  hand[21]=8
  wrist.set([.25,0,0,0,0,1,0],21)
  const pose=layers.step(rest(),0,{hand:{pose:hand},wrist:{pose:wrist},body:{pose:body}})
  close([0,1,2,3,4].map(i=>pose[7*i]),[0,1,4,6.25,0])
  close(pose.slice(24,28),[0,0,1,0])
  assert.deepEqual(layers.step(rest(),0),rest())
})
test('independent ramp, interruption, scratch reuse, release and reset',()=>{
  const player=compilePoseLayers(tree,{arm:{branches:[2],fadeIn:.2,fadeOut:.4}})
  const a=player(),b=player(),clip=rest()
  clip[21]=5
  a.step(rest(),.1,{arm:{pose:clip}})
  clip[21]=9
  close([a.step(rest(),.1)[21],a.weights().arm,b.weights().arm],[2,.25,0])
  close([a.step(rest(),.05,{arm:{pose:clip}})[21]],[5])
  a.reset()
  assert.deepEqual(a.step(rest(),1),rest())
})
test('invalid masks and input fail before changing the base',()=>{
  for(const def of [{bones:[5]},{branches:[[2,2]]},{bones:[1],mode:'x'},{}])
    assert.throws(()=>compilePoseLayers(tree,{bad:def}),RangeError)
  const p=compilePoseLayers(tree,{a:{bones:[1]}})(),base=rest()
  assert.throws(()=>p.step(base,0,{other:{pose:base}}))
  assert.throws(()=>p.step(base,0,{a:{pose:base}}))
  assert.deepEqual(base,rest())
})
test('a local palm socket reaches a moving world point under rotation, scale and translation',()=>{
  const ik=createContactIK(tree,3,{offset:[.2,0,0],fadeIn:0})
  const model={rotation:[0,0,Math.SQRT1_2,Math.SQRT1_2],scale:2,position:[4,5,1]}
  for(let i=0;i<32;i++){
    const pose=rest(),point=[4+Math.sin(i),6+Math.cos(i),2]
    const hit=ik.step(pose,.016,{point,pole:[3,5,2],orientation:[0,0,0,1]},model)
    const [x,y,z]=actual(pose,[.2,0,0])
    close([4-y*2,5+x*2,1+z*2],point)
    close(hit.point,point)
    assert.ok(hit.reachable&&hit.error<1e-5)
    assert.deepEqual(pose.slice(28),rest().slice(28))
  }
})
test('surface normal, analytic limits, partial contact, release and cancellation',()=>{
  const ik=createContactIK(tree,3,{fadeIn:.2,fadeOut:.2,axis:[1,0,0],offset:[.2,0,0]})
  const request={point:[1,1,0],normal:[0,-1,0]}
  let pose=rest()
  const half=ik.step(pose,.1,request)
  assert.equal(half.weight,.5)
  assert.ok(half.reachable&&half.error>0)
  close(half.point,actual(pose,[.2,0,0]))
  pose=rest()
  close(ik.step(pose,.1,request).point,request.point)
  close(actual(pose),[1,.8,0])
  request.point[0]=15
  assert.equal(ik.step(rest(),.1,null).weight,.5)
  assert.equal(ik.step(rest(),.1,null),null)
  const far=ik.step(rest(),1,{point:[4,0,0]})
  assert.equal(far.reachable,false)
  close([far.error],[1.8])
  ik.reset()
  assert.equal(ik.step(rest(),.01,null),null)
  assert.throws(()=>ik.step(rest(),1,request,{scale:0}))
  assert.throws(()=>ik.step(rest(),1,{...request,orientation:[0,0,0,1]}))
  assert.throws(()=>ik.step(rest(),1,{point:[NaN,1,0]}))
})
test('target changes have a shared joint speed cap and far contacts relax the wrist',()=>{
  const ik=createContactIK(tree,3,{fadeIn:0,maxTurnRate:4,extensionAxis:[1,0,0]})
  const first=rest()
  ik.step(first,.01,{point:[.8,1,0],pole:[0,0,1]})
  const pose=rest(),far={point:[0,4,0]}
  const hit=ik.step(pose,.02,far)
  assert.equal(hit.reachable,false)
  for(const i of [10,17,24]){
    const dot=pose.slice(i,i+4).reduce((s,x,j)=>s+x*first[i+j],0)
    assert.ok(2*Math.acos(Math.min(1,Math.abs(dot)))<.08001)
  }
  const end=rest()
  ik.step(end,1,far)
  close(actual(end,[1,0,0]),[0,3,0])
  ik.reset()
  const snap=rest()
  ik.step(snap,0,{point:[1,1,0]})
  close(actual(snap),[1,1,0])
})
