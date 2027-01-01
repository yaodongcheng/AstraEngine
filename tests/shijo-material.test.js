import test from 'node:test'
import assert from 'node:assert/strict'
import {createMeshQuery} from '@astra/engine/mesh-query'
import {fitShijoCap,shijoFabric} from '../tools/kyoto-actor/shijo-material.js'
import masks from '../tools/kyoto-actor/shijo-occlusion.cjs'

test('black cap clears the brow without moving the hair, rear edge or other hats',()=>{
 const vertices=new Float32Array([0,.112,1.593,0,1,0,.3,.7,0,0,0,0,
  0,-.104,1.56,0,-1,0,.6,.1,0,0,0,0])
 const before=vertices.slice(),donor='npc311_00'
 assert.equal(fitShijoCap({part:0,donor},vertices),false)
 assert.equal(fitShijoCap({part:6,donor:'npc304_60'},vertices),false)
 assert.deepEqual(vertices,before)
 assert.equal(fitShijoCap({part:6,donor},vertices),true)
 assert.ok(Math.abs(vertices[1]-.121)<1e-6)
 assert.deepEqual(vertices.slice(2),before.slice(2))
})

test('fitted robes, head scarves, sashes and footwear use separate finishes',()=>{
 const get=(part,model,slot)=>shijoFabric({part,model,slot})
 assert.deepEqual([0,1,2,3,4,5].map(k=>get(13,k,0)),[2,2,1,1,2,3])
 for(const k of [0,1,2,3,4,5])assert.equal(get(13,k,2),3)
 assert.deepEqual([5,6,9,10,11,15].map(p=>get(p,1)),[4,2,1,1,3,4])
 for(const p of [0,1,2,3,7,8,12,14])assert.equal(get(p,0),0)
})
test('surface visibility is one-sided, independent of mesh position and limited to local folds',()=>{
 function visibility(z,offset=0){
  const q=createMeshQuery([-1+offset,-1,z,1+offset,-1,z,1+offset,1,z,-1+offset,1,z],[0,1,2,0,2,3])
  const v=new Float32Array(24)
  v[0]=v[12]=offset
  v[5]=1;v[17]=-1
  return [...masks.visibility(q,v,.06)]
 }
 const close=visibility(.01)
 assert.ok(close[0]<120)
 assert.equal(close[1],255)
 assert.deepEqual(visibility(.01,10),close)
 assert.ok(visibility(.033)[0]>close[0])
 assert.deepEqual(visibility(.07),[255,255])
 assert.deepEqual(visibility(0),[255,255])
})
