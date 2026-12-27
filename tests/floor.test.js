import test from 'node:test'
import assert from 'node:assert/strict'
import {createFloorSampler} from '@astra/engine/terrain'

test('stairs, reversed slope, stacked floors, vertical faces and open edges',()=>{
  const floor=createFloorSampler([
    [-1,0,0, -1,2,1, 1,0,0],
    [0,0,2, 1,0,2, 0,1,2],
    [0,0,7, 0,1,7, 0,1,10]
  ],{cell:.5})
  assert.equal(floor(0,1),2)
  assert.equal(floor(0,1,1),.5)
  assert.equal(floor(-1,0),0)
  assert.equal(floor(.6,.6),undefined)
  assert.equal(floor(0,1,.49),undefined)
  assert.throws(()=>floor(NaN,0))
  assert.throws(()=>createFloorSampler([[0,0,0, 2,0,0, 0,2,0]],{maxRefs:8}))
  assert.throws(()=>createFloorSampler([[0,0,1]]))
})
