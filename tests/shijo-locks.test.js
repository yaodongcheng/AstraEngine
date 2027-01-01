import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import build from '../tools/kyoto-actor/shijo-locks.cjs'
import comb from '../tools/kyoto-actor/shijo-comb.cjs'

for(const style of [undefined,comb])test('Shijo portrait hair, independent cord and tail: '+(style?'crown':'fringe'),()=>{
 const m=build(style)
 assert.deepEqual(m,build(style))
 const decode=(key,type)=>{
  const data=gunzipSync(Buffer.from(m[key],'base64'))
  return new type(data.buffer,data.byteOffset,data.byteLength/type.BYTES_PER_ELEMENT)
 }
 const points=decode('v',Float32Array),indices=decode('i',Uint16Array)
 const joints=decode('j',Uint8Array),weights=decode('w',Float32Array)
 assert.equal(m.width,4)
 assert.equal(points.length,12*m.count)
 assert.equal(joints.length,4*m.count)
 assert.equal(weights.length,4*m.count)
 assert.equal(indices.length%3,0)
 const groups=new Set(),partDirections=new Set()
 const crown=new Set()
 for(let i=0;i<m.count;i++){
  const p=12*i
  assert.equal(joints[4*i],48)
  assert.equal(weights[4*i],1)
  assert.equal(weights[4*i+1]+weights[4*i+2]+weights[4*i+3],0)
  for(const k of [p+3,p+8])assert.ok(Math.abs(Math.hypot(points[k],points[k+1],points[k+2])-1)<1e-5)
  const material=points[p+11]
  if(points[p+2]>1.65&&material===0){
   const side=points[p]<0?'L':'R'
   crown.add(side+(points[p+1]>.055?'front':'back'))
  }
  assert.ok(material<2.975||Number.isInteger(material))
  groups.add(Math.floor(material))
  if(material>0&&material<1){
   // Inner locks must originate on the head side of the fitted skin.
   // Around x=-22 mm, z=1597 mm the forehead reaches y=100 mm.
   if(points[p+7]===0){
    assert.ok(Math.abs(points[p]+.022)<.005)
    assert.ok(points[p+1]<.099&&points[p+1]>.094)
    assert.ok(points[p+2]>1.591&&points[p+2]<1.607)
   }
   if(points[p+7]>.4&&points[p+1]>.102){
    if(points[p]>-.01)partDirections.add('left')
    if(points[p]<-.033)partDirections.add('right')
   }
  }
  // At the level of the eyes leave the central eye sockets clear.
  if(points[p+1]>.07&&Math.abs(points[p+2]-1.541)<.007)assert.ok(Math.abs(points[p])>.047)
 }
 assert.deepEqual([...groups].sort(),[0,1,2,3,4,5,6])
 assert.deepEqual([...partDirections].sort(),['left','right'])
 if(style)assert.equal(crown.size,4)
 for(let k=0;k<indices.length;k++){
  const id=indices[k]
  assert.ok(id<m.count)
  assert.equal(points[12*id+11],points[12*indices[k-k%3]+11])
 }
})
