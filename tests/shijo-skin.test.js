import {test} from 'node:test'
import assert from 'node:assert/strict'
import {trimStreetSkin,expandStreetSkin} from '../tools/kyoto-actor/shijo-skin.js'

test('Street skin keeps float precision, empty interior channels and the last used lane',()=>{
 for(const width of [4,8]){
  for(let n=1;n<=width;n++){
   const ids=Uint8Array.from({length:width*3},(_,i)=>i+7)
   const weights=new Float32Array(ids.length)
   weights[0]=1
   weights[width]=.91234567
   weights[width+n-1]=.08765433
   weights[2*width]=.99999994
   const packed=trimStreetSkin(width,ids,weights)
   assert.equal(packed.lanes,n)
   assert.equal(packed.weights.length,n*3)
   const restored=expandStreetSkin(width,n,packed.joints,packed.weights,3)
   assert.deepEqual(restored.weights,weights)
   assert(weights.every((x,i)=>!x||restored.joints[i]===ids[i]))
  }
 }
})

test('Only exactly rigid four-lane skin can use the constant weight attribute',()=>{
 const packed=trimStreetSkin(4,new Uint8Array([3,4,5,6,9,2,1,0]),new Float32Array([1,0,0,0,1,0,0,0]))
 const restored=expandStreetSkin(4,packed.lanes,packed.joints,packed.weights,2)
 assert.equal(restored.weights,null)
 assert.deepEqual([...restored.joints],[3,0,0,0,9,0,0,0])
 packed.weights[1]=.99999994
 assert.notEqual(expandStreetSkin(4,1,packed.joints,packed.weights,2).weights,null)
 assert.notEqual(expandStreetSkin(8,1,new Uint8Array([1]),new Float32Array([1]),1).weights,null)
})

test('Invalid skin streams are rejected before uploading',()=>{
 assert.throws(()=>trimStreetSkin(4,new Uint8Array(4),new Float32Array([NaN,0,0,0])),/weight/)
 assert.throws(()=>trimStreetSkin(4,new Uint8Array(5),new Float32Array(5)),/skin/)
 assert.throws(()=>expandStreetSkin(4,5,new Uint8Array(5),new Float32Array(5),1),/skin/)
 assert.throws(()=>expandStreetSkin(4,2,new Uint8Array(3),new Float32Array(3),2),/skin/)
})
