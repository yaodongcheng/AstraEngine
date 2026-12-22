import test from 'node:test'
import assert from 'node:assert/strict'
import {createLimbIK} from '@astra/engine/animation'

const rig=[-1,0,1,2,1]
const rest=()=>new Float32Array([
  3,1,0,0,0,Math.SQRT1_2,Math.SQRT1_2,
  1,0,0,0,0,0,1,  1,0,0,0,0,0,1,  1,0,0,0,0,0,1,  0,1,0,0,0,0,1
])
function close(a,b){
  assert.equal(a.length,b.length)
  a.forEach((x,i)=>assert.ok(Math.abs(x-b[i])<1e-5,JSON.stringify([a,b])))
}
// Independent forward transform of an endpoint or direction.
function fk(pose,i,v=[0,0,0],direction=false){
  for(;i>=0;i=rig[i]){
    const [a,b,c,x,y,z,w]=pose.slice(i*7,i*7+7)
    const [l,m,n]=v
    const u=2*(y*n-z*m),s=2*(z*l-x*n),t=2*(x*m-y*l)
    v=[l+w*u+y*t-z*s,m+w*s+z*u-x*t,n+w*t+x*s-y*u]
    if(!direction)v=v.map((k,j)=>k+[a,b,c][j])
  }
  return v
}
test('pose IK reaches a moving target under a rotated parent and retains wrist orientation',()=>{
  const solve=createLimbIK(rig,3)
  for(let i=0;i<96;i++){
    const angle=i*Math.PI/48, goal=[3+Math.cos(angle),2+Math.sin(angle),.43]
    const pose=rest()
    assert.equal(solve(pose,new Float32Array(goal),[3,2,2]),pose)
    close(fk(pose,3),goal)
    close(fk(pose,3,[1,0,0],true),[0,1,0])
    close(pose.slice(28),rest().slice(28))
  }
})
test('pose IK clamps reach, handles reversals, weight and an explicit end rotation',()=>{
  const solve=createLimbIK(rig,3),pose=rest(),target=[3,-5,0],pole=[3,2,2]
  solve(pose,target,pole,{weight:0})
  assert.deepEqual(pose,rest())
  solve(pose,target,pole,{orientation:[0,0,0,1]})
  close(fk(pose,3),[3,0,0])
  close(fk(pose,3,[1,0,0],true),[1,0,0])
  close(fk(solve(rest(),[3,2,0],pole),3),[3,2,0])
  const half=solve(rest(),target,pole,{weight:.5})
  for(let i=1;i<=3;i++)close([Math.hypot(...half.slice(i*7+3,i*7+7))],[1])
})
test('swing correction keeps the support leg, pelvis and ankle orientation intact',()=>{
  const parents=[-1,0,1,2,0,4,5]
  const bone=(x,z)=>[x,0,z,0,0,0,1]
  const pose=new Float32Array([
    ...bone(0,1),...bone(-.15,0),...bone(0,-.5),...bone(0,-.5),
    ...bone(.15,0),...bone(0,-.5),...bone(0,-.5)
  ])
  const before=pose.slice()
  createLimbIK(parents,3)(pose,[-.15,.15,.25],[-.15,1,.5])
  close(fk(pose,3),[-.15,.15,.25])
  close(fk(pose,3,[0,0,1],true),[0,0,1])
  assert.deepEqual(pose.slice(0,7),before.slice(0,7))
  assert.deepEqual(pose.slice(28),before.slice(28))
})
test('pose IK rejects malformed chains and bad samples before writing',()=>{
  for(const parents of [[1,0,1,2],[-1,0,1,8],[-1,0,1,-1]])assert.throws(()=>createLimbIK(parents,3))
  const solve=createLimbIK(rig,3),pose=rest(),v=[0,0,0]
  assert.throws(()=>solve(pose,v,v,{orientation:[0,0,0,0]}))
  assert.throws(()=>solve(pose,v,v,{weight:2}))
  assert.throws(()=>solve(pose,[1,2,NaN],v))
  assert.deepEqual(pose,rest())
  pose[14]=0
  assert.throws(()=>solve(pose,v,v))
})
