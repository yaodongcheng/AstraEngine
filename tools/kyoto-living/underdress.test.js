import test from 'node:test'
import assert from 'node:assert/strict'
import {garmentLists,panelBit,garmentSpans} from './underdress.js'
import {wardrobeHideGLSL} from './wardrobe.js'
test('panel bit belongs to the same side and accessory as the actual clip test',()=>{
 const bits=[0,64,64,4,4,256,256,0,1,1,1,1,2,2,2,8,128,8,128,32,32,16,16,0,0,0,0,0,0,8,128,8,128,32,32,16,16]
 assert.deepEqual(Array.from(bits,(_,i)=>panelBit(i)),bits)
 assert.match(wardrobeHideGLSL(),/int\(size.w\)&bit/)
})
test('all 1024 outfit flags preserve original order, mixed corners and every exposed panel',()=>{
 const regions=Uint8Array.from({length:44},(_,i)=>i)
 const e=[]
 for(let i=0;i<44;i++)e.push(i,i,i,i,(i+1)%44,(i+3)%44)
 const indices=Uint32Array.from(e)
 const a=garmentLists(indices,regions,true),b=garmentLists(indices,regions)
 for(let mask=0;mask<1024;mask++){
  const selection=mask&511
  const g=a.ranges[a.lookup[selection]],f=b.ranges[b.lookup[selection]]
  assert.equal(g.mask,f.mask)
  assert.equal(g.mask&mask,g.mask)
  const keep=[],omit=[]
  for(let i=0;i<e.length;i+=3){
   const tri=e.slice(i,i+3)
   if(tri.every(k=>panelBit(regions[k])&g.mask)){
    assert(tri.every(k=>panelBit(regions[k])&mask))
    omit.push(...tri)
   }else keep.push(...tri)
  }
  for(const [x,r] of [[a,g],[b,f]]){
   assert.deepEqual(Array.from(x.elements.slice(r.start/2,r.start/2+r.count)),keep)
  }
  if(omit.length)assert.deepEqual(Array.from(a.elements.subarray(g.probe/2,g.probe/2+g.hidden)),omit)
 }
 assert.deepEqual(Array.from(indices),e)
 assert.throws(()=>garmentLists(Uint32Array.of(45,2,0),regions))
 assert.equal(garmentLists(indices,new Uint8Array(65535)),null)
})

test('one element buffer preserves all original triplets and winding for every wardrobe mask',()=>{
 const regions=Uint8Array.from({length:48},(_,i)=>i)
 const list=[]
 for(let i=0;i<48;i++)list.push(i,i,i,i,(i+23)%48,(i+1)%48)
 for(let i=0;i<37;i++)for(let j=0;j<37;j++)list.push(i,j,i)
 const src=Uint32Array.from(list)
 const a=garmentSpans(src,regions,true),b=garmentSpans(src,regions)
 assert.equal(b.elements.byteLength,src.byteLength/2)
 const triples=x=>Array.from({length:x.length/3},(_,i)=>x.slice(i*3,i*3+3).join('/')).sort()
 const all=triples(src)
 for(let m=0;m<512;m++){
  const r=a.ranges[a.lookup[m]],s=b.ranges[b.lookup[m]]
  assert.equal(r.mask&m,r.mask)
  assert.equal(r.start,s.start)
  assert.equal(r.count,s.count)
  assert(r.start%6===0&&r.count%3===0)
 }
 for(const r of a.ranges){
  const visible=a.elements.slice(r.start/2,r.start/2+r.count)
  const hidden=r.hidden?a.elements.slice(r.probe/2,r.probe/2+r.hidden):[]
  assert.deepEqual(visible,b.elements.slice(r.start/2,r.start/2+r.count))
  assert(hidden.every(i=>panelBit(regions[i])&r.mask))
  assert.deepEqual(triples([...visible,...hidden]),all)
 }
 assert.deepEqual([...src],list)
 assert.throws(()=>garmentSpans(Uint32Array.of(99,2,1),regions))
 assert.equal(garmentSpans(src,new Uint8Array(65535)),null)
})
