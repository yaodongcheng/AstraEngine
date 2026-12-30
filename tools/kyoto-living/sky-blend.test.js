import {skyBlend} from './sky-blend.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const day={mode:1,light:1,cloud:0,rain:0,fall:0,haze:.006,fog:.004,tint:[.5,.7,.96]}
const rain={mode:2,light:.065,cloud:.985,rain:.66,fall:11616,haze:.014,fog:.013,tint:[.16,.24,.32]}
const snow={mode:3,light:.28,cloud:.69,rain:0,fall:9804,haze:.011,fog:.012,tint:[.63,.75,.865]}
test('preselected weather and snow demonstrations keep their initial state',()=>{
 const q=skyBlend()
 q.update(rain,.1)
 assert.equal(q.current,rain)
 q.update(day,.1,true)
 assert.equal(q.current,day)
 q.update(snow,.01)
 assert.equal(q.current,snow)
 q.update(rain,.1)
 assert.equal(q.current,rain)
})
test('cloud precedes drops and remains after a shower on the way to clear weather',()=>{
 for(const hz of [10,60,144]){
  const q=skyBlend(),dt=1/hz
  q.update(day,dt)
  for(const target of [rain,day]){
   let prev=q.current
   const sign=target===rain?1:-1
   for(let i=1;i<=hz*9;i++){
    q.update(target,dt)
    const r=q.current
    assert((r.rain-prev.rain)*sign>=0)
    assert((prev.light-r.light)*sign>=0)
    assert(Math.abs(prev.light-r.light)<.023)
    assert(Math.abs(r.rain*17600-r.fall)<.51)
    if(target===rain&&i===hz)assert(!r.fall&&r.cloud>0)
    if(target===day&&i===6*hz)assert(!r.rain&&r.light<1)
    prev=r
   }
   assert.equal(prev,target)
  }
 }
})
test('reversing before the front passes continues from the last rendered sample',()=>{
 const q=skyBlend()
 q.update(day,0)
 for(let j=0;j<41;j++)q.update(rain,.1)
 const x=q.current
 q.update(day,0)
 for(const k of ['rain','light','fog','fall','cloud','tint'])assert.deepEqual(q.current[k],x[k])
 for(let i=0;i<90;i++)q.update(day,.1)
 assert.equal(q.current,day)
})
