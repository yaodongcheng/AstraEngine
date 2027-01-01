import assert from 'node:assert/strict'
import test from 'node:test'
import refine from '../tools/kyoto-actor/shijo-contour.cjs'

test('portrait curvature preserves UV splits, signed fits, occlusion and weights',()=>{
 const vertices=[],joints=[],weights=[]
 for(const [x,y,u] of [[.03,.08,0],[.04,.08,1],[.04,.09,0],[.03,.08,.4],[.04,.08,.8],[.03,.07,.4]]){
  vertices.push(x,y,1.47,(x-.035)*40,.98,0,u,.4,0,0,0,0)
  joints.push(x===.03?48:47,0,0,0)
  weights.push(1,0,0,0)
 }
 const fit=new Int8Array(24),occlusion=new Uint8Array(6)
 fit[0]=-100;occlusion[1]=240
 const m=refine({verts:Float32Array.from(vertices).buffer,joints:Uint8Array.from(joints).buffer,
  weights:Float32Array.from(weights).buffer,indices:Uint16Array.from([0,1,2,4,3,5]).buffer,
  fields:new Uint8Array(48).buffer,fit:fit.buffer,cavity:occlusion.buffer,count:6})
 assert.equal(m.count,12)
 const p=new Float32Array(m.verts),w=new Float32Array(m.weights)
 assert.deepEqual(p.slice(72,75),p.slice(108,111))
 assert.notEqual(p[78],p[114])
 assert.equal(new Int8Array(m.fit)[24],-50)
 assert.equal(new Uint8Array(m.cavity)[6],120)
 assert.equal(new Uint16Array(m.indices).length,24)
 for(let i=0;i<m.count;i++)assert.equal(w.slice(4*i,4*i+4).reduce((a,b)=>a+b),1)
})
