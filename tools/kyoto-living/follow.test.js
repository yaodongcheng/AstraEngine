import assert from 'node:assert/strict'
import test from 'node:test'
import {followShoulder} from './follow.js'
const a={rank:2,x:0,y:0,z:0},b={rank:1,x:1.5,y:0,z:0},yes=()=>true
test('camera moves laterally with finite acceleration when a walker cuts in',()=>{
 const track=followShoulder(),eye=[2.48,0,1.6]
 let last=0
 for(let i=0;i<150;i++){
  const [x,y]=eye
  const score=track(a,[a,b],eye,1/60,yes,yes)
  const speed=Math.hypot(x-eye[0],y-eye[1])*60
  assert(speed<1.73)
  assert(Math.abs(last-speed)<.121)
  last=speed
  assert(Math.abs(Math.hypot(...eye.slice(0,2))-2.48)<1e-6)
  if(i===149)assert(score<.032)
 }
})
test('camera leaves a free sightline alone, respects physical walls and skips rear traffic',()=>{
 for(const [passer,free,clear] of [[b,()=>false,yes],[b,yes,()=>false],[{...b,x:4},yes,yes],[{...b,z:2.5},yes,yes]]){
  const track=followShoulder(),eye=[2.48,0,1.6]
  for(let i=0;i<140;i++)track(a,[a,passer],eye,1/60,free,clear)
  assert.deepEqual(eye,[2.48,0,1.6])
 }
})
