import test from 'node:test'
import assert from 'node:assert/strict'
import {createPoseWriter} from '@astra/engine/animation'
import {humanoid} from '../kyoto-actor/humanoid.js'
import binding from '../kyoto-actor/bind.cjs'
import audit from '../kyoto-actor/ue4-audit.cjs'
import converter from './motion-retarget.cjs'
import capacity from './pose-capacity.cjs'

// Own fixture only. Reorder siblings and rotate both the root and child axes.
// A bind with identity rotations cannot expose the original target-axis bug.
function fixture(){
 const h=humanoid(),order=h.names.map((_,i)=>i)
 const a=h.index.clavicle_l,b=h.index.clavicle_r,c=h.index.ik_foot_root
 order.splice(a,c-a,...order.slice(b,c),...order.slice(a,b))
 const names=order.map(i=>h.names[i]),parents=order.map(i=>order.indexOf(h.parents[i]))
 const rest=new Float32Array(h.rest.length),bind=new Float32Array(h.bind.length)
 for(const [j,i] of order.entries()){
  rest.set(h.rest.subarray(i*7,i*7+7),7*j)
  bind.set([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],16*j)
 }
 const s=Math.SQRT1_2
 rest.set([0,0,s,s],3)
 rest.set([s,0,0,s],7*names.indexOf('upperarm_r')+3)
 rest.set([0,s,0,s],7*names.indexOf('hand_r')+3)
 const writer=createPoseWriter(parents,bind)
 writer.write(new Float32Array(bind.length),0,rest)
 writer.matrices.forEach((m,i)=>{
  for(let k=0;k<3;k++){
   for(let l=0;l<3;l++)bind[16*i+k*4+l]=m[l*4+k]
   bind[16*i+12+k]=-m.slice(k*4,k*4+3).reduce((sum,x,l)=>sum+x*m[12+l],0)
  }
 })
 return {names,parents,rest,bind,up:'Z',unit:1,forward:'+Y'}
}
const near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' != '+b)
test('a single pinned target keeps its reference rotations, bone order, root travel and both wrist sockets',()=>{
 const t=fixture(),manifest=binding.manifest(t),run=converter.importBatch(t,manifest.hash)
 const h=humanoid(),step=h.rest.slice()
 step[1]=.42;step[2]=.06;step[7]=.03
 step.set([0,0,Math.SQRT1_2,Math.SQRT1_2],7*h.index.upperarm_r+3)
 step.set([Math.SQRT1_2,0,0,Math.SQRT1_2],7*h.index.hand_r+3)
 const src={...h,basis:[1,2,3],poses:[...h.rest,...step]}
 const clip=run(src)
 assert.equal(clip.method,'world')
 assert.deepEqual(clip.target,manifest)
 assert.deepEqual(run({...src,poses:h.rest}).target,manifest)
 const size=h.rest.length
 t.rest.forEach((v,i)=>near(clip.pose[i],v))
 near(clip.root[3],.42);near(clip.pose[size+1],0);near(clip.pose[size+2],.06)
 near(clip.pose[size+7],0);near(clip.pose[size+8],-.03)
 const wrists=['hand_l','hand_r'].map(n=>t.names.indexOf(n))
 const writer=createPoseWriter(t.parents,t.bind,wrists),rows=new Float32Array(2*writer.stride)
 writer.write(rows,0,clip.pose);writer.write(rows,1,clip.pose,size)
 const srcWriter=createPoseWriter(h.parents,h.bind),exact=new Float32Array(srcWriter.stride)
 srcWriter.write(exact,0,step)
 // Compare model-space rotation deltas independently for every child and twist.
 for(const [i,n] of t.names.entries()){
  for(const k of [0,1,2,4,5,6,8,9,10])near(rows[writer.stride+i*16+k],exact[16*h.index[n]+k])
 }
 for(const [i,w] of wrists.entries()){
  const dest=writer.stride+16*(h.n+i)
  writer.matrices[w].forEach((v,j)=>near(rows[dest+j],v))
 }
 const roundTrip=run({...t,basis:[1,2,3],poses:clip.pose})
 roundTrip.pose.forEach((v,i)=>near(v,clip.pose[i]))
})
test('no silent fallback on a bind, name, parent, pin or unit change',()=>{
 const t=fixture(),{hash}=binding.manifest(t)
 const invalid=t.rest.slice();invalid[8]+=.01
 const names=t.names.slice();names[3]=names[4]
 const parents=t.parents.slice();parents[2]=0
 for(const change of [{rest:invalid},{names},{parents},{unit:.01},{forward:'+X'},{scale:[1,1,1]}])
  assert.throws(()=>converter.importBatch({...t,...change},hash))
 assert.throws(()=>converter.importBatch(t,'f'.repeat(64)),/Wrong destination/)
})
test('audit separates index changes, missing helpers, different parents and local offsets',()=>{
 const a=[{name:'root',length:0},{name:'left',parent:'root',length:1},{name:'right',parent:'root',length:1},{name:'helper',parent:'root',length:1}]
 const b=[a[0],a[2],{name:'left',parent:'right',length:.9}]
 assert.deepEqual(audit.compare(a,b),{missing:['helper'],extra:[],parentMismatch:['left'],differentIndex:2,lengthDeltaOver1mm:1})
})
test('reference check accepts quaternion sign equivalence and rejects wrong offsets or mirrored axes',()=>{
 const bones=[{name:'root',translation:[5,10,20],rotation:[0,0,.6,.8]}]
 const t={names:['root'],parents:[-1],rest:[.1,.05,.2,0,0,.6,-.8]}
 audit.checkTarget(bones,t,[2,1,3])
 assert.throws(()=>audit.checkTarget(bones,t,[1,2,3]))
 t.rest[5]=-.6
 assert.throws(()=>audit.checkTarget(bones,t,[2,1,3]),/Reference axis/)
 t.rest[5]=.6;t.rest[2]=20
 assert.throws(()=>audit.checkTarget(bones,t,[2,1,3]),/Reference translation/)
})
test('exact frame reuse does not alias independent hands, actor offsets or prop slots',()=>{
 const {plan}=capacity
 const mixed=plan([0,null,0,1,null,1],2,2,8)
 assert.deepEqual(mixed.indices,[0,1,0,2,3,2,4,5])
 assert.deepEqual(mixed.sources,[0,null,1,null])
 assert.equal(mixed.rows,6)
 const people=Array(1000).fill(null)
 assert.equal(plan(people,24,60,1024).rows,1024)
 assert.throws(()=>plan(people,25,60,1024),/height/)
 assert.throws(()=>plan(Array(1000).fill(0),25,60,1024),/height/)
 const full=plan(people,64,60,2048)
 assert.equal(new Set(full.indices).size,1064)
 assert.equal(full.indices[1024],1024)
 for(const i of [-1,60,.5,NaN])assert.throws(()=>plan([i],0,60,8),/Invalid frame/)
})
test('a reflected centimetre source and an SI source share the exact same target and movement',()=>{
 const t=fixture(),run=converter.importBatch(t,binding.manifest(t).hash)
 const source=(unit,basis,x,y,z,turn)=>{
  const rest=[0,0,0,0,0,0,1,0,0,.9/unit,0,0,0,1]
  return run({unit,basis,names:['root','pelvis'],parents:[-1,0],rest,
   poses:[...rest,x,y,z,0,0,turn,Math.SQRT1_2,0,0,.87/unit,0,0,0,1]})
 }
 const a=source(1,[1,2,3],.2,.6,.05,Math.SQRT1_2)
 const b=source(.01,[2,1,3],60,20,5,-Math.SQRT1_2)
 assert.deepEqual(a.target,b.target)
 assert.deepEqual(a.root,b.root)
 a.pose.forEach((v,k)=>near(v,b.pose[k]))
})
