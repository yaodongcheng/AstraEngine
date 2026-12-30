import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as anim from '@astra/engine/animation'
import {humanoid} from '../kyoto-actor/humanoid.js'
import {cityRigOrder} from './rig-order.js'
import {livingRig} from './motion.js'
import {wardrobe,wardrobeHideGLSL,wardrobeDrapeGLSL} from './wardrobe.js'
import {shopWares} from './wares.js'
import {draperyApron} from './drapery.js'

const original=humanoid(),{human,reindex}=cityRigOrder(original)
const from=human.names.map(name=>original.index[name])
test('city order preserves parents, local rest and inverse bind by name',()=>{
 assert.equal(new Set(from).size,68)
 assert.equal(from.filter((i,j)=>i!==j).length,54)
 assert.deepEqual(['clavicle_l','hand_r','neck_01','head','calf_l','foot_r','ik_hand_gun'].map(k=>human.index[k]),[5,29,47,48,50,58,65])
 for(const [j,i] of from.entries()){
  assert.equal(human.names[human.parents[j]],original.names[original.parents[i]])
  for(const [a,n] of [['bind',16],['rest',7]])
   assert.deepEqual(human[a].slice(j*n,j*n+n),original[a].slice(i*n,i*n+n))
 }
 const bad=humanoid()
 bad.names[6]='unknown'
 assert.throws(()=>cityRigOrder(bad),/Missing/)
})
test('remap both N joint channels only, reject unknown layouts and joint IDs',()=>{
 for(const stride of [12,18]){
  const v=Float32Array.from({length:stride*68},(_,i)=>i/256)
  for(let i=0;i<68;i++){v[i*stride+9]=i;v[i*stride+10]=67-i}
  const old=v.slice()
  assert(reindex(v,stride)>0)
  for(let i=0;i<v.length;i++){
   if([9,10].includes(i%stride))assert.equal(human.names[v[i]],original.names[old[i]])
   else assert.equal(v[i],old[i])
  }
  for(const j of [-1,68,1.5,NaN]){
   v[10]=j
   assert.throws(()=>reindex(v,stride),/joint/)
  }
 }
 assert.throws(()=>reindex(new Float32Array(12),6),/layout/)
})
test('drape omits twist joints and reads both shins in either GPU layout',()=>{
 assert.match(wardrobeHideGLSL(human),/int\(joint.y\)==48/)
 for(const affine of [false,true]){
  const shader=wardrobeDrapeGLSL(true,affine,human)
  assert(!/legJoint==(51|54|57|60)\b/.test(shader))
  for(const i of [49,50,52,53,55,56,58,59])assert(shader.includes('legJoint=='+i))
  for(const i of affine?[159,177]:[209,233])assert(shader.includes('readRow('+i+').x'))
 }
})
test('unchanged wearable meshes and skin matrices for all presets and LODs',t=>{
 function compile(h){
  const w=wardrobe(h,true,true,true,true,true,true,shopWares)
  const rig=livingRig(anim,h)
  rig.bindTools(w.parts);rig.enableRites();rig.enableParasols()
  assert.equal(rig.compactLOD(),23)
  return {parts:[...w.parts,draperyApron(w,h)],rig}
 }
 const a=compile(original),b=compile(human)
 assert.deepEqual(a.parts.map(p=>p.id),b.parts.map(p=>p.id))
 let vertices=0,samples=0
 for(const [i,p] of a.parts.entries())for(const [level,mesh] of p.lods.entries()){
  const q=b.parts[i].lods[level],v=mesh.v.slice()
  reindex(v,18)
  vertices+=v.length/18
  for(const [x,y] of [[v,q.v],[mesh.i,q.i]]){
   assert.equal(x.length,y.length)
   const k=x.findIndex((n,j)=>n!==y[j])
   assert.equal(k,-1,p.id+' L'+level+' offset '+k)
  }
 }
 assert.deepEqual(a.rig.presets,b.rig.presets)
 for(const motion of a.rig.presets)for(const lod of [0,1,2,3])for(let i=0;i<12;i++){
  const actor={motion,lod,id:51,height:1.03,width:.94}
  const p=a.rig.sample({...actor},i/4),q=b.rig.sample({...actor},i/4)
  for(const [j,k] of from.entries())for(let c=0;c<16;c++){
   if(p[k*16+c]!==q[j*16+c])assert.fail([motion,lod,i,human.names[j],c,p[k*16+c],q[j*16+c]].join(' '))
  }
  samples++
 }
 t.diagnostic(JSON.stringify({parts:a.parts.length,vertices,presets:a.rig.presets.length,samples}))
})
