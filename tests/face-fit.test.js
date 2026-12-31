import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sample,sculpt,controls} from '../tools/face-fit/editor.js'

test('The same identity seed is reproducible independently of garments and prior draws',()=>{
 const first=sample(417)
 const seen=new Set()
 for(let i=0;i<4096;i++){
  const row=sample(i)
  assert.equal(row.length,controls.length)
  assert(row.every(v=>Number.isInteger(v)&&Math.abs(v)<=95))
  seen.add(row.join(','))
 }
 assert.deepEqual(sample(417),first)
 assert.equal(seen.size,4096)
 for(const s of [NaN,1.2,-1,2**32])assert.throws(()=>sample(s),RangeError)
})

test('Neutral edit preserves the bind stream and does not mutate a previous identity',()=>{
 const input=new Float32Array([.01,.132,1.50,0,1,0,.3,.4,1,0,0,1,-.01,.132,1.50,0,1,0,.7,.4,1,0,0,1])
 const copy=input.slice(),shape=[.031,.103,1.541,1.467]
 assert.deepEqual(sculpt(input,shape,controls.map(()=>0)),input)
 const result=sculpt(input,shape,sample(418))
 assert.notDeepEqual(result,input)
 assert.deepEqual(input,copy)
 assert.equal(result[0],-result[12])
 for(const i of [0,12])assert.deepEqual(result.slice(i+3,i+12),copy.slice(i+3,i+12))
 assert.throws(()=>sculpt(input,shape,[]),RangeError)
 for(const n of [NaN,-101,Infinity])assert.throws(()=>sculpt(input,shape,controls.map(()=>n)),RangeError)
})
