import test from 'node:test'
import assert from 'node:assert/strict'
import {encodePoseClip,decodePoseClip} from '@astra/engine/pose-codec'
import {samplePose} from '@astra/engine/animation'

test('moving roots, unchanged bones and quaternion signs survive offset buffers',()=>{
  const values=[]
  for(let i=0;i<120;i++){
    const angle=i/26, sign=i%2?-1:1
    values.push(i/7,0,i/10,0,0,sign*Math.sin(angle),sign*Math.cos(angle),
      0,2,-0,.6,0,0,.8)
  }
  const src=Float32Array.from(values), packed=encodePoseClip(src,2)
  assert.ok(packed.length<src.byteLength/3)
  const padded=new Uint8Array(packed.length+11)
  padded.set(packed,7)
  const {data,frames,bones}=decodePoseClip(padded.subarray(7,7+packed.length))
  assert.deepEqual([frames,bones],[120,2])
  for(let i=0;i<src.length;i++){
    if(i%14<3||i%14>=7) assert.equal(data[i],src[i])
    else assert.ok(Math.abs(data[i]-src[i])<.00004)
  }
  for(let t=0;t<120;t+=.5){
    const sample=d=>samplePose(new Float32Array(14),d,frames,t,true)
    const a=sample(data),b=sample(src)
    assert.ok(a.every((x,i)=>Math.abs(x-b[i])<.00005))
  }
})

test('one frame, malformed tracks and allocation limits',()=>{
  const pose=new Float32Array([1,2,3,0,0,0,1])
  const bytes=encodePoseClip(pose,1)
  assert.deepEqual(decodePoseClip(bytes).data,pose)
  assert.throws(()=>encodePoseClip(pose,2))
  assert.throws(()=>encodePoseClip(new Float32Array(7),1))
  assert.throws(()=>encodePoseClip(pose.with(1,NaN),1))
  assert.throws(()=>decodePoseClip(bytes,{maxBytes:27}))
  for(const bad of [bytes.slice(0,-1),bytes.with(0,0),bytes.with(12,24),
    bytes.with(11,255),bytes.with(-1,0),new Uint8Array([...bytes,0])])
    assert.throws(()=>decodePoseClip(bad))
  const dynamic=encodePoseClip(new Float32Array([...pose,...pose.with(6,-1)]),1)
  dynamic.fill(0,-8)
  assert.throws(()=>decodePoseClip(dynamic))
})

test('a near half turn keeps the same interpolation arc even at a loop seam',()=>{
  const a=[0,0,0,0,0,0,1],b=[0,0,0,0,0,1,-.000004],c=[0,0,0,0,0,.6,.8]
  for(const frames of [[a,b,c],[a,c,b]]){
    const src=Float32Array.from(frames.flat())
    const packed=encodePoseClip(src,1)
    const decoded=decodePoseClip(packed).data
    for(const f of [.25,.5,.75,2.5]){
      const sample=d=>samplePose(new Float32Array(7),d,3,f,true)
      assert.deepEqual(sample(decoded),sample(src))
    }
    assert.throws(()=>decodePoseClip(packed.with(-1,127)))
  }
})
