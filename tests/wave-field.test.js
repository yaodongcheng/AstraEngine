import test from 'node:test'
import assert from 'node:assert/strict'
import {waveSpectrum,createWaveField,waterSurfaceGLSL} from '@astra/engine/water'

test('two periodic wave bands have independent phases, directional spread and dispersion',()=>{
  const a=waveSpectrum()
  assert.deepEqual(a,waveSpectrum())
  assert.notDeepEqual(a,waveSpectrum({seed:3}))
  assert.equal(a.length,256)
  assert.ok(waterSurfaceGLSL.includes('astraWaterNormal'))
  for(let b of [0,128]){
    const angles=new Set(),modes=new Set()
    for(let i=b;i<b+128;i+=4){
      const [x,y,phase,hz]=a.slice(i,i+4)
      assert.ok(Number.isInteger(x)&&Number.isInteger(y)&&x>0)
      assert.ok(phase>=0&&phase<=1)
      assert.ok(Math.abs(hz*2.9-Math.sqrt(Math.hypot(x,y)/8))<1e-6)
      angles.add(Math.round(Math.atan2(y,x)*10))
      modes.add(x+','+y)
    }
    assert.equal(modes.size,32)
    assert.ok(angles.size>10)
  }
  for(const o of [{spread:0},{seed:NaN},{period:Infinity},{period:0}])
    assert.throws(()=>waveSpectrum(o),RangeError)
})

test('wave texture is cached at rest, repeatable, and releases its framebuffer',()=>{
  const calls=[],live=new Set()
  const gl=new Proxy({getParameter:()=>4096,checkFramebufferStatus:()=>1,FRAMEBUFFER_COMPLETE:1},{
    get(t,k){
      if(k in t)return t[k]
      if(k===k.toUpperCase())return 1
      if(k.startsWith('create'))return ()=>{const o={};live.add(o);return o}
      if(k.startsWith('delete'))return o=>assert.ok(live.delete(o))
      return (...args)=>{if(k==='uniform4fv')calls.push(new Float32Array(args[1]))}
    }
  })
  const make=()=>gl.createProgram()
  assert.throws(()=>createWaveField(gl,make,{resolution:88}),RangeError)
  assert.throws(()=>createWaveField(gl,()=>{throw Error('compile')}),/compile/)
  assert.equal(live.size,0)
  const f=createWaveField(gl,make)
  assert.throws(()=>f.update(NaN),RangeError)
  for(const t of [1,1,2,1])assert.equal(f.update(t),f.texture)
  assert.equal(calls.length,4)
  assert.deepEqual(calls[1],calls[3])
  assert.notDeepEqual(calls[1],calls[2])
  f.dispose();f.dispose()
  assert.equal(live.size,0)
  assert.throws(()=>f.update(0),/disposed/)
})