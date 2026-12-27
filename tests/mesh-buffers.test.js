import test from 'node:test'
import assert from 'node:assert/strict'
import {compactIndexedTriangles as compact} from '../src/mesh-buffers.js'

test('indexed repack keeps winding, duplicate seam positions, ordered corner bits and offsets',()=>{
  const xyz=new Uint32Array([12,1,2,3,4,5,6,1,2,3,0x80000000,0x7fc01234,0,17])
  const pos=new Float32Array(xyz.buffer,4,12)
  const uv=new Uint16Array([10,11,20,21,30,31,40,41])
  const input={position:{array:pos,itemSize:3},uv:{array:uv,itemSize:2}}
  for(const Type of [Uint8Array,Uint16Array,Uint32Array]){
    const ix=new Type([2,0,3,3,0,2])
    const r=compact(ix,input)
    assert.equal(r.count,3)
    assert.equal(r.changed,true)
    assert.deepEqual(r.indices,new Type([1,0,2,2,0,1]))
    assert.deepEqual([...new Uint32Array(r.attributes.position.array.buffer)],[1,2,3,1,2,3,0x80000000,0x7fc01234,0])
    assert.deepEqual([...r.attributes.uv.array],[10,11,30,31,40,41])
    assert.deepEqual([...ix],[2,0,3,3,0,2])
    assert.equal(xyz[4],4)
  }
})
test('fully referenced identity and empty referenced set',()=>{
  const attr={id:{array:new Uint8Array([3,4]),itemSize:1}}
  const indices=new Uint16Array([1,0,1])
  const r=compact(indices,attr)
  assert.equal(r.indices,indices)
  assert.equal(r.attributes,attr)
  assert.equal(r.changed,false)
  assert.equal(compact(new Uint16Array(),attr).attributes.id.array.byteLength,0)
})
test('invalid layouts and out-of-range references cannot silently truncate',()=>{
  const indices=new Uint32Array([0,1,2])
  const a={array:new Float32Array(6),itemSize:2}
  for(const attr of [{},{a,b:{...a,itemSize:3}},{a:{...a,itemSize:0}},{a:{...a,isInterleavedBufferAttribute:true}},{a:{...a,itemSize:4}}])
    assert.throws(()=>compact(indices,attr),RangeError)
  for(const ix of [new Int32Array(indices),new Uint8Array(2),new Uint32Array([0,1,3])])
    assert.throws(()=>compact(ix,{a}),RangeError)
})
