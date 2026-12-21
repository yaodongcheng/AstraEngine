import test from 'node:test'
import assert from 'node:assert/strict'
import { waterPass, noiseTexture } from '@astra/engine/webgl'

// No DOM, no game assets. Exercise texture ownership, allocation and reuse.
function context(complete=true) {
  let id=0
  const live=new Set(), calls=[]
  const gl=new Proxy({
    calls, live, getParameter:k=>k==='UNPACK_ALIGNMENT'?4:4096,
    getShaderParameter:()=>true, getProgramParameter:()=>true,
    getAttachedShaders:()=>[], checkFramebufferStatus:()=>complete?'FRAMEBUFFER_COMPLETE':0
  },{get(obj,k){
    if(k in obj)return obj[k]
    if(k===k.toUpperCase())return k
    if(k.startsWith('create'))return ()=>{live.add(++id);return id}
    if(k.startsWith('delete'))return handle=>{if(handle)assert.ok(live.delete(handle))}
    return (...args)=>{calls.push([k,...args]);return args.at(-1)}
  }})
  return gl
}
const view={matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],sun:[0,0,1]}
test('reject invalid dimensions, field sizes, units and wave scales without allocating',()=>{
  const gl=context()
  for(const opt of [{width:0},{height:2},{width:1.2},{unit:-1},{unit:4094},
                    {bounds:[0,0,0,1]},{waveSize:0},{shoreScale:NaN},{field:new Uint16Array(3)}])
    assert.throws(()=>waterPass(gl,opt), RangeError)
  assert.equal(gl.live.size,0)
})
test('odd row size, cached water animation, resize and borrowed noise lifetime',()=>{
  const gl=context(), grain=gl.createTexture()
  const water=waterPass(gl,{width:3,field:new Uint8Array(9),bounds:[-1,1,2,-2],grain})
  assert.deepEqual(gl.calls.filter(c=>c[0]==='pixelStorei').map(c=>c[2]),[1,4])
  const beforeAttach=gl.calls.slice(0,gl.calls.findIndex(c=>c[0]==='framebufferRenderbuffer'))
  assert.ok(beforeAttach.some(c=>c[0]==='bindRenderbuffer'&&c[2]))
  assert.throws(()=>water.draw(view),/begin/)
  assert.throws(()=>water.begin(0,2),RangeError)
  water.begin(32,18)
  water.draw(view)
  water.draw({...view,time:1})
  water.begin(32,18)
  water.begin(8,8)
  assert.throws(()=>water.draw({...view,time:NaN}),RangeError)
  assert.equal(gl.calls.filter(c=>c[0]==='renderbufferStorage').length,2)
  assert.equal(gl.calls.filter(c=>c[0]==='drawArrays').length,2)
  water.dispose(); water.dispose()
  assert.throws(()=>water.begin(1,1),/disposed/)
  assert.throws(()=>water.draw(view),/disposed/)
  assert.deepEqual([...gl.live],[grain])
})
test('incomplete target and internally generated grain can be released',()=>{
  const gl=context(false)
  assert.throws(()=>noiseTexture(gl,NaN))
  const water=waterPass(gl)
  assert.throws(()=>water.begin(64,64),/Incomplete/)
  water.dispose()
  assert.equal(gl.live.size,0)
})
