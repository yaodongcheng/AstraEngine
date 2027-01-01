import test from 'node:test'
import assert from 'node:assert/strict'
import {createMassBatch} from '../src/mass.js'

test('dense entities, snapshot filters and staggered updates are chunk independent',()=>{
  for(const chunkSize of [1,7,64,2048]){
    const m=createMassBatch(Array.from({length:1000},(_,i)=>'p'+i),{visits:Uint16Array},{chunkSize})
    assert.equal(m.indexOf('p732'),732)
    assert.equal(m.indexOf('unknown'),-1)
    m.flags.fill(3)
    const active=m.query({all:3,none:4})
    assert.equal(active(0,(_,ids,lo,hi)=>{m.flags.fill(7,500);assert.ok(hi-lo<=chunkSize)}),1000)
    for(let t=0;t<11;t++)active(t,({visits},rows,i,end)=>{
      for(;i<end;i++)visits[rows[i]]++
    },{period:11,phase:3})
    assert.ok(m.columns.visits.every((n,i)=>n===+(i<500)))
    assert.throws(()=>active(0,()=>active(0,()=>{})),/recursive/)
    assert.equal(active(0,()=>{}),500)
  }
})
test('reject invalid membership, keys and cadence',()=>{
  assert.throws(()=>createMassBatch(['a','a'],{}))
  assert.throws(()=>createMassBatch([null],{}))
  assert.throws(()=>createMassBatch([2],{id:Array}))
  const m=createMassBatch([1],{})
  assert.throws(()=>m.query({all:3,none:1}))
  assert.throws(()=>m.query()(1,()=>{},{period:0}))
  m.flags[0]=0x80000000
  assert.equal(m.query({all:0x80000000})(0,()=>{}),1)
})
