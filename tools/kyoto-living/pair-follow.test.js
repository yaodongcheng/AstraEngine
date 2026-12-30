import test from 'node:test'
import assert from 'node:assert/strict'
import {pairFollow} from './pair-follow.js'

test('two relatives stay on screen without teleporting the observer or moving the subjects',()=>{
 const a={x:-.71,y:0,z:.44},b={x:.71,y:0,z:.44}
 const eye=[-1.8,-1.19,1.5],frame=pairFollow([[4,2,.41]])
 let aim
 for(let i=0;i<180;i++){
  const [x,y]=eye
  aim=frame(a,b,[a,b],eye,1/60,()=>true,()=>true,()=>.44)
  assert(aim&&Math.hypot(x-eye[0],y-eye[1])<.046)
 }
 assert(Math.hypot(...aim)<.003)
 assert(Math.abs(eye[0])<.12&&eye[1]<-2)
 assert.deepEqual([a.x,b.x],[-.71,.71])
 for(let i=0;i<60;i++)aim=frame(a,null,[a],eye,1/60,()=>true,()=>true,()=>.44)
 assert(!aim)
})
test('retain ordinary tracking when no side is clear or the companion is out of range',()=>{
 const a={x:3,y:4,z:0},b={x:4,y:5,z:0},eye=[4.1,3,1.61]
 const frame=pairFollow([])
 assert.equal(frame(a,b,[a,b],eye,.01,()=>false,()=>true,()=>.04),null)
 b.x+=13
 assert.equal(frame(a,b,[a,b],eye,.05,()=>true,()=>true,()=>.04),null)
 assert.deepEqual(eye,[4.1,3,1.61])
})
