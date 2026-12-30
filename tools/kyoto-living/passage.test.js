import test from 'node:test'
import assert from 'node:assert/strict'
import {shoulderRoom} from './passage.js'
const open=()=>true
const walk=(people,dy=0,valid=open,gate=open,step=.04)=>{
 const eye=[0,dy,1.61],advance=shoulderRoom(),positions=[]
 for(let i=0;i<Math.ceil(5/step);i++){
  const dx=eye[0]+step
  const [x,y]=advance(eye,dx,eye[1],people,()=>0,valid,gate)||[dx,eye[1]]
  assert(valid(x,y)&&gate(x,y))
  assert(Math.hypot(x-eye[0],y-eye[1])<=step+1e-9)
  positions.push([x,y]);eye[0]=x;eye[1]=y
 }
 return positions
}
test('approach an occupied street from either side at walk and run speed',()=>{
 for(const delta of [.016,.04,.065])for(const y of [0,.2,-.2,.42,1]){
  const p={x:2,y:0,z:0}
  const points=walk([p],y,open,open,delta)
  assert(points.at(-1)[0]>4.5)
  assert(points.every(([x,y])=>Math.hypot(x-p.x,y)>=.436))
  if(y)assert(points.every(q=>Math.sign(q[1])===Math.sign(y)))
  if(y===1)assert(points.every(q=>q[1]===1))
  assert.deepEqual(p,{x:2,y:0,z:0})
 }
})
test('a bystander in a narrow doorway cannot be pushed through the jamb',()=>{
 const block={x:2,y:0,z:.05},slit=(x,y)=>Math.abs(y)<.16
 for(const [free,gate] of [[open,slit],[slit,open]]){
  const points=walk([block],0,free,gate)
  assert(points.at(-1)[0]>1.4&&points.at(-1)[0]<1.65)
  assert(points.every(([x,y])=>Math.hypot(x-2,y)>.436))
 }
})
test('an uphill person on another deck and a spectator behind the camera do not steer',()=>{
 const points=walk([{x:2,y:0,z:1.7},{x:-.15,y:0,z:0}])
 assert(points.every(([x,y],i)=>Math.abs(x-(i+1)*.04)<1e-8&&y===0))
})
test('both cart axles and the pusher keep their own clearance',()=>{
 const points=walk([{x:3.45,y:0,z:0,angle:Math.PI,cart:true}])
 assert(points.at(-1)[0]>4)
 for(const [x,y] of points)for(const [axle,r] of [[3.45,.436],[2.43,.669],[1.81,.569]])assert(Math.hypot(x-axle,y)>=r)
})
