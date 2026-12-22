import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createViewRig} from '@astra/engine/controls'
const o=[0,0,0]
test('view switching preserves independent orientation, camera distance and normalized movement',()=>{
  const v=createViewRig()
  v.look(Math.PI/2,.22)
  assert.deepEqual(v.move(0,1),[1,0])
  v.zoom(1.2)
  const p=v.step(1,o)
  v.setMode('overhead')
  v.look(1,1)
  assert.equal(v.move(1,0)[0],1)
  assert.ok(Math.abs(Math.hypot(...v.move(1,1))-1)<1e-10)
  assert.ok(v.step(.02,o).eye[2]>8)
  v.setMode('follow')
  assert.deepEqual(v.step(1,o).eye,p.eye)
})
test('selection cycles by angle, falls back after target loss and allows empty lists',()=>{
  const v=createViewRig()
  const pool=[[-1,3,0],[0,3,0],[2,2,0]].map((position,id)=>({id,position}))
  assert.equal(v.select(o,pool).id,1)
  assert.equal(v.select(o,pool,1,1).id,2)
  assert.equal(v.select(o,pool,0,-1).id,2)
  assert.equal(v.select(o,pool,3,1).id,1)
  assert.equal(v.select(o,[]),null)
})
test('boom contracts immediately, recovers smoothly and bypasses walls in overhead mode',()=>{
  let cap=.6
  const v=createViewRig({obstruction:()=>cap})
  const first=v.step(.016,o,[1,4,0])
  assert.ok(first.shortening>3)
  cap=7
  assert.ok(v.step(.016,o).shortening>2)
  v.setMode('overhead')
  assert.equal(v.step(.016,o).shortening,0)
  assert.throws(()=>v.step(-1,o))
  assert.throws(()=>v.look(NaN,1))
  assert.throws(()=>v.setMode('other'))
})
