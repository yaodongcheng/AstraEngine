import test from 'node:test'
import assert from 'node:assert/strict'
import {shijoPortraitActing as pose} from '../tools/kyoto-actor/shijo-portrait-acting.js'

test('portrait loop keeps the resting pose and three complete blinks at 25 fps',()=>{
 const frames=Array.from({length:190},(_,i)=>pose(i/25,-.285))
 assert.equal(frames.filter((f,i)=>f.blink===1&&frames[i-1]?.blink!==1).length,3)
 assert.deepEqual(pose(0,0),pose(7.6,0))
 for(const [key,x] of Object.entries(pose(7.6-.00001,0))){
  if(typeof x==='number')assert.ok(Math.abs(x-pose(0,0)[key])<.00001,key)
 }
 for(const f of frames){
  assert.ok(f.blink>=0&&f.blink<=1)
  assert.ok(f.smile>=0&&f.smile<.5)
  assert.equal(f.jaw,0)
 }
})

test('gaze follows the local camera within comfortable limits and precedes the smile',()=>{
 assert.ok(pose(.7,.285).gaze<0&&pose(.7,-.285).gaze>0)
 assert.ok(pose(.7,0).smile<pose(2,0).smile)
 for(const angle of [-Math.PI,-1.5,0,1.5,Math.PI]){
  for(let i=0;i<760;i++){
   const frame=pose(i/100,angle)
   assert.ok(Math.abs(frame.gaze)<=1)
   for(const [key,v] of Object.entries(frame))if(key!=='status')assert.ok(Number.isFinite(v))
  }
 }
})
