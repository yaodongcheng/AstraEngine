import test from 'node:test'
import assert from 'node:assert/strict'
import {humanoid} from '../kyoto-actor/humanoid.js'
import binding from '../kyoto-actor/bind.cjs'
import {cityRigOrder} from './rig-order.js'
import {skinGLSL,bindSkin} from './skin-stream.js'
import pack from './skin-pack.cjs'
import probe from './skin-probe.cjs'
import jaw from '../kyoto-actor/jaw-audit.cjs'

const h=cityRigOrder(humanoid()).human,hash=binding.manifest(h).hash
const {skinStream}=pack
test('packed joint indices follow the city order without throwing out the second set',()=>{
 for(const width of [4,8]){
  const src=probe.fixture(h,hash,width),stream=skinStream(h,src,hash)
  assert.equal(stream.width,width)
  assert.equal(stream.over4,width===8?68:0)
  for(let i=0;i<h.n;i++)for(let j=0;j<width;j++){
   const k=i*4+j%4,s=src.sets[j>>2]
   assert.equal(h.names[stream.joints[i*width+j]],src.jointNames[s.joints[k]])
   assert.equal(stream.weights[i*width+j],Math.fround(s.weights[k]))
  }
  assert.equal((skinGLSL(width).match(/bone\(/g)||[]).length,width)
 }
})
test('merge duplicate influences before choosing the layout of the whole primitive',()=>{
 const sets=[
  {joints:[0,1,2,3, 1,0,0,0],weights:[.1,.1,.1,.1, 1,0,0,0]},
  {joints:[0,2,3,1, 0,0,0,0],weights:[.15,.15,.15,.15, 0,0,0,0]}]
 const src={hash,jointNames:h.names,sets},stream=skinStream(h,src,hash)
 assert.equal(stream.width,4)
 assert.deepEqual([...stream.weights],[.25,.25,.25,.25,1,0,0,0])
 sets[1].joints[0]=4
 const wide=skinStream(h,src,hash)
 assert.equal(wide.width,8)
 assert.equal(wide.over4,1)
 assert.equal(wide.joints[4],4)
 assert.equal(wide.joints[8],1)
})
test('no unverified binding, missing joints, zero sums or invalid extra sets',()=>{
 const src=probe.fixture(h,hash,8)
 assert.throws(()=>skinStream(h,src,binding.manifest(humanoid()).hash),/binding/)
 assert.throws(()=>skinStream(humanoid(),src,hash),/binding/)
 const legacy=humanoid(),old=binding.manifest(legacy).hash
 assert.throws(()=>skinStream(legacy,{...src,hash:old},old),/joint table/)
 for(const change of [{jointNames:['head','head']},{jointNames:['unknown']},{sets:[]},
  {sets:[...src.sets,...src.sets]},{sets:[{weights:[1],joints:[2]}]}])
  assert.throws(()=>skinStream(h,{...src,...change},hash))
 for(const value of [-1,NaN,1.1,Infinity]){
  const bad=structuredClone(src)
  bad.sets[1].weights[0]=value
  assert.throws(()=>skinStream(h,bad,hash))
 }
 src.sets.forEach(s=>s.weights.fill(0))
 assert.throws(()=>skinStream(h,src,hash),/sum/)
 assert.throws(()=>skinGLSL(6))
 assert.throws(()=>bindSkin(null,{width:4}),/Invalid GPU/)
})
test('fold angles weld split UVs, ignore winding and expose nearly reversed geometry',()=>{
 const sample=(vertex,rev=false)=>jaw.folds(
  [[0,0,0],[1,0,0],[0,1,0],[1,0,0],[0,0,0],vertex],
  [0,1,2,...(rev?[4,3,5]:[3,4,5])],()=>true)
 for(const rev of [false,true]){
  assert.equal(sample([0,-1,0],rev).max,0)
  assert.equal(sample([0,0,1],rev).max,90)
  const f=sample([0,.8,.001],rev)
  assert(f.max>179&&f.over140===1&&f.open===4)
  assert.equal(sample([.25,0,0],rev).degenerate,1)
 }
})
test('GLB read-only audit measures a region and reports the weight loss independently',()=>{
 const blocks=[],bufferViews=[],accessors=[]
 function block(type,componentType,values,count){
  const index=blocks.length,buf=Buffer.from(values.buffer)
  bufferViews.push({buffer:0,byteOffset:blocks.reduce((n,b)=>n+b.length,0),byteLength:buf.length})
  blocks.push(buf);accessors.push({bufferView:index,componentType,type,count})
  return index
 }
 const attributes={POSITION:block('VEC3',5126,Float32Array.of(0,0,0, 1,0,0, 0,1,0, 0,.8,.01),4)}
 for(let i=0;i<2;i++){
  attributes['JOINTS_'+i]=block('VEC4',5121,Uint8Array.from({length:16},(_,j)=>4*i+j%4),4)
  attributes['WEIGHTS_'+i]=block('VEC4',5126,new Float32Array(16).fill(.125),4)
 }
 const indices=block('SCALAR',5125,Uint32Array.of(0,1,2,1,0,3),6),body=Buffer.concat(blocks)
 const data={nodes:[{mesh:0,skin:0}],skins:[{joints:[0,1,2,3,4,5,6,7]}],
  buffers:[{byteLength:body.length}],accessors,bufferViews,meshes:[{primitives:[{attributes,indices}]}]}
 function encode(){
  const raw=JSON.stringify(data),json=Buffer.from(raw.padEnd(Math.ceil(raw.length/4)*4))
  return Buffer.concat([Buffer.from(Uint32Array.of(0x46546c67,2,28+json.length+body.length,json.length,0x4e4f534a).buffer),
   json,Buffer.from(Uint32Array.of(body.length,0x004e4942).buffer),body])
 }
 const box=[-1,-1,-1,2,2,2],r=jaw.inspect(encode(),0,box)
 assert.equal(r.region.over140,1)
 assert.deepEqual(r.local,{vertices:4,over4:4,maxInfluences:8,maxLoss:.5})
 assert.throws(()=>jaw.inspect(encode(),0,[3,3,3,5,5,5]),/No adjacent/)
 bufferViews[0].byteLength=4
 assert.throws(()=>jaw.inspect(encode(),0,box),/Invalid/)
})
