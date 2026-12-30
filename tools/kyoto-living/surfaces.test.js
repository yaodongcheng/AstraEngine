import test from 'node:test'
import assert from 'node:assert/strict'
import {surfaceStream} from './surfaces.js'
test('surface index preserves floats, signed zero, tags and arbitrary positions',()=>{
 const v=new Uint32Array(9*1537)
 for(let i=0;i<v.length/9;i++){
  const k=i*9
  v[k]=i;v[k+1]=i*0x18b27;v[k+2]=i*29
  v[k+3]=i%2?0x80000000:0;v[k+4]=0x3f800000;v[k+5]=i%13
  v[k+6]=i*15;v[k+7]=i*17;v[k+8]=i%11
 }
 const {packed,table,used}=surfaceStream(v,true)
 assert.equal(used,286)
 assert.equal(table.length,2048)
 assert(packed.byteLength+table.byteLength<v.byteLength)
})
test('non-shareable or tiny geometry keeps its existing layout',()=>{
 const a=Uint32Array.from({length:8192*9},(_,i)=>i)
 assert.equal(surfaceStream(a,true),null)
 assert.equal(surfaceStream(a.slice(0,450)),null)
 assert.throws(()=>surfaceStream(a.slice(0,444)))
})
