import test from 'node:test'
import assert from 'node:assert/strict'
import {createSampleTarget,sampleStorageBytes} from '@astra/engine/stability'

function context({fail=0,incomplete=false,depth=[4,2]}={}){
 const gl={draw:'oldD',read:'oldR',buffer:'oldB',clip:true,freed:[],n:0,stores:[],
   getParameter(k){return ({DRAW_FRAMEBUFFER_BINDING:this.draw,READ_FRAMEBUFFER_BINDING:this.read,
     RENDERBUFFER_BINDING:this.buffer,MAX_RENDERBUFFER_SIZE:4096})[k]},
   getInternalformatParameter(t,k){return new Int32Array(k===this.RGBA8?[2,8,4]:depth)},
   createFramebuffer(){return 'frame'},
   createRenderbuffer(){return ++this.n===fail?null:this.n},
   bindRenderbuffer(t,r){this.buffer=r},
   bindFramebuffer(t,v){this[t===this.DRAW_FRAMEBUFFER?'draw':'read']=v},
   renderbufferStorageMultisample(t,n,k,w,h){this.stores.push([n,k,w,h])},
   framebufferRenderbuffer(){},
   checkFramebufferStatus(){return incomplete?0:this.FRAMEBUFFER_COMPLETE},
   deleteFramebuffer(v){this.freed.push(v)},deleteRenderbuffer(v){this.freed.push(v)},
   isEnabled(){return this.clip},enable(){this.clip=true},disable(){this.clip=false},
   blitFramebuffer(...args){this.last=[this.read,this.draw,this.clip,...args]},
   COLOR_BUFFER_BIT:4,DEPTH_BUFFER_BIT:8}
 for(const k of 'DRAW_FRAMEBUFFER_BINDING READ_FRAMEBUFFER_BINDING RENDERBUFFER_BINDING MAX_RENDERBUFFER_SIZE RGBA8 RENDERBUFFER DRAW_FRAMEBUFFER READ_FRAMEBUFFER FRAMEBUFFER_COMPLETE SAMPLES DEPTH_COMPONENT24 COLOR_ATTACHMENT0 DEPTH_ATTACHMENT SCISSOR_TEST NEAREST'.split(' '))gl[k]=k
 return gl
}
function restored(gl){assert.deepEqual([gl.draw,gl.read,gl.buffer,gl.clip],['oldD','oldR','oldB',true])}
test('common sample count, budget, bindings, scissor, resolve and release',()=>{
 const gl=context(),t=createSampleTarget(gl,128,64,{samples:8})
 assert.equal(t.samples,4)
 assert.equal(t.bytes,262144)
 assert.deepEqual(gl.stores,[[4,'RGBA8',128,64],[4,'DEPTH_COMPONENT24',128,64]])
 restored(gl)
 t.resolve('dest')
 assert.deepEqual(gl.last,['frame','dest',false,0,0,128,64,0,0,128,64,12,'NEAREST'])
 restored(gl)
 assert.throws(()=>t.resolve(t.fb))
 gl.blitFramebuffer=()=>{throw Error('blit')}
 assert.throws(()=>t.resolve('dest'),/blit/)
 restored(gl)
 t.dispose();t.dispose()
 assert.deepEqual(gl.freed,['frame',1,2])
 assert.throws(()=>t.resolve('dest'))
 const small=createSampleTarget(gl,128,64,{budget:131072})
 assert.equal(small.samples,2)
 small.dispose()
})
test('fallback leaves no partial attachments or changed bindings',()=>{
 for(const [o,expected] of [[{depth:[16]},[]],[{fail:2},['frame',1]],[{incomplete:true},['frame',1,2]]]){
   const gl=context(o)
   assert.equal(createSampleTarget(gl,30,17),null)
   assert.deepEqual(gl.freed,expected)
   restored(gl)
 }
 const gl=context()
 for(const opts of [{samples:0},{samples:1},{budget:1}])assert.equal(createSampleTarget(gl,10,20,opts),null)
 assert.equal(createSampleTarget(gl,4097,2),null)
 assert.equal(gl.n,0)
 assert.equal(sampleStorageBytes(1440,900,4),41472000)
 for(const args of [[0,1,1],[4,4,-1],[3,2,1.2],[Number.MAX_SAFE_INTEGER,5,2]])assert.throws(()=>sampleStorageBytes(...args),RangeError)
 assert.throws(()=>createSampleTarget(gl,30,17,{budget:NaN}),RangeError)
})
