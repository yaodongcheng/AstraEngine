import assert from 'node:assert/strict'
import {test} from 'node:test'
import {weldExact,auditTriangles} from './batch.js'
test('preserve every attribute and the element order through exact vertex sharing',()=>{
 const v=new Uint32Array(9*300),e=new Uint16Array(600)
 for(let i=0;i<300;i++){
  const j=i%100
  v[9*i+(j%9)]=j
  e[i]=i;e[i+300]=299-i
 }
 v[900]=0x80000000
 const p=weldExact(v,e)
 assert.equal(p.v.length,101*9)
 assert.equal(auditTriangles(v,e,p),200)
 assert.equal(p.e[0],p.e[200])
 assert.notEqual(p.e[0],p.e[100])
 p.v[8]=999
 assert.throws(()=>auditTriangles(v,e,p),/mismatch/)
})
test('retain large vertex buffers, convert index width only when all referenced IDs fit',()=>{
 const v=new Uint32Array(9*65539),e=new Uint32Array(65538)
 for(let i=0;i<e.length;i++){v[9*i]=i;e[i]=i}
 const p=weldExact(v,e)
 assert.equal(p.e.BYTES_PER_ELEMENT,4)
 for(let i=0;i<4;i++)v[i*9]=0
 const m=weldExact(v,e)
 assert.equal(m.e.BYTES_PER_ELEMENT,2)
 assert.equal(auditTriangles(v,e,m),21846)
})
