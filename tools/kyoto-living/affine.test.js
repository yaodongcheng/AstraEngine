import test from 'node:test'
import assert from 'node:assert/strict'
import {packAffine,affineBones} from './affine.js'
import {wardrobeDrapeGLSL} from './wardrobe.js'
test('pose upload is safe with overlapping rows, arbitrary joint scale and a partial frame',()=>{
 for(const count of [0,1,2,173,1024]){
  const src=Float32Array.from({length:count*1116+12},(_,k)=>.001*k+Math.sin(k))
  const data=src.slice(),end=packAffine(data,count,68)
  assert.equal(end,844*count)
  for(let r=0;r<count;r++){
   let s=1116*r,d=844*r
   assert.deepEqual(data.subarray(d,d+28),src.subarray(s,s+28))
   s+=28;d+=28
   for(let j=0;j<68;j++,s+=16,d+=12){
    for(let k=0;k<12;k++)assert.equal(data[d+k],src[s+(k%4===3?12+(k>>2):k)])
   }
  }
  assert.deepEqual(data.subarray(end),src.subarray(end))
 }
 assert(affineBones().includes('vec4(x.w,y.w,z.w,1.)'))
})
test('knee drape reads pelvis pivot and shin axes only when enabled',()=>{
 for(const lap of [false,true]){
  const a=wardrobeDrapeGLSL(lap),b=wardrobeDrapeGLSL(lap,true)
  assert.equal(a.includes('readRow(13).z'),lap)
  assert.equal(a.replace('readRow(13).z','readRow(12).z').replace('readRow(14).z','readRow(12).w').replace('readRow(233).x','readRow(177).x').replace('readRow(125).x','readRow(96).x'),b)
 }
})
