import test from 'node:test'
import assert from 'node:assert/strict'
import {createFlipbook} from '@astra/engine/flipbook'
const layout={columns:3,rows:2,frames:5,fps:4,width:24,height:16,padding:1}
test('flipbook ignores spare tiles, holds the final frame and samples padded texel centres',()=>{
  const clip=createFlipbook(layout),out={}
  assert.equal(clip.sample(.125,out),out)
  assert.deepEqual(out,{a:0,b:1,mix:.5,done:false})
  assert.deepEqual(clip.sample(1.1),{a:4,b:4,mix:0,done:false})
  assert.deepEqual(clip.sample(clip.duration),{a:4,b:4,mix:0,done:true})
  assert.deepEqual(clip.rect(4,[0,0,0,0]),[9.5/24,9.5/16,5/24,5/16])
  assert.throws(()=>clip.rect(5))
  assert.throws(()=>clip.sample(-1))
})
test('loop has an intro, exclusive end and interpolated wrap',()=>{
  const loop=[1,4],clip=createFlipbook({...layout,loop})
  loop[0]=0
  assert.equal(clip.sample(0).a,0)
  assert.deepEqual(clip.sample(.875),{a:3,b:1,mix:.5,done:false})
  assert.equal(clip.sample(1).a,1)
  assert.equal(clip.sample(61).a,1)
  assert.equal(clip.duration,Infinity)
})
test('bad layouts and loops fail before playback',()=>{
  for(const item of [{frames:7},{padding:4},{width:25},{rows:0},{fps:Infinity},{frames:1.1},
    {loop:[2,2]},{loop:[0,6]},{loop:[-1,4]},{loop:[0.1,3]}])
    assert.throws(()=>createFlipbook({...layout,...item}))
})
