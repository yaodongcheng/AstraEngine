import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as anim from '@astra/engine/animation'
import {humanoid,townRig} from '../tools/kyoto-actor/humanoid.js'
import adapter from '../tools/kyoto-actor/bind.cjs'
import cloth from '../tools/kyoto-actor/cloth.cjs'
import {streetWalk} from '../tools/kyoto-actor/cast-walk.js'
import {livingRig} from '../tools/kyoto-living/motion.js'
import {cityRigOrder} from '../tools/kyoto-living/rig-order.js'

test('street walk keeps the supporting leg through toe-off and releases the clip on steps',()=>{
 const h=cityRigOrder(humanoid()).human
 const data=h.rest.slice(),x=name=>h.index[name]*7
 for(const joint of ['foot_r','foot_l','spine_01'])data[x(joint)]+=.1
 const apply=streetWalk(anim,h,{frames:1,data:Buffer.from(data.buffer).toString('base64')})
 const a={phase:.2,speed:1.21,strength:1,greet:0,turnRate:3.5,lastTick:0}
 function sample(phase){
  const pose=h.rest.slice()
  a.phase=phase;a.lastTick+=1/60
  apply(a,pose)
  return name=>pose[x(name)]-h.rest[x(name)]
 }
 assert.equal(sample(.2)('foot_r'),0)
 a.turnRate=0
 sample(.21)
 for(let i=22;i<=85;i++)sample(i/100)
 const mid=sample(.86)
 assert(mid('foot_r')>.099&&mid('spine_01')>.099)
 assert.equal(mid('foot_l'),0)
 for(let i=87;i<=135;i++)sample(i/100)
 assert.equal(a.legWeight,1)
 a.contactL=.12
 for(let i=0;i<12;i++)sample(1.35+i/100)
 assert.equal(a.legWeight,0)
 assert.equal(a.captureWeight,1)
 a.streetWalk=false
 assert.equal(sample(1.47)('spine_01'),0)
 assert.equal(a.captureWeight,0)
})

test('stationary Kyoto pivot alternates the lifted foot while keeping one ankle planted',()=>{
 const h=cityRigOrder(humanoid()).human,flat=()=>0
 const a={id:1,x:0,y:0,z:0,phase:0,speed:0,strength:0,angle:0,greet:0,lod:0,turnRate:0}
 const rig=livingRig(anim,h,null,streetWalk(anim,h,{frames:1,data:Buffer.from(h.rest.buffer).toString('base64')}))
 rig.enableStride(true,true)
 let last
 const lifts=new Set()
 for(let i=0;i<=32;i++){
  a.lastTick=i/60;a.turnRate=i?-3.5:0;a.angle=-3.5*a.lastTick
  rig.contacts(a,flat)
  const m=rig.sample(a,a.lastTick),c=Math.cos(a.angle),s=Math.sin(a.angle)
  const feet=['r','l'].map((side,k)=>{
   const p=16*h.index['foot_'+side]
   const [x,y,z]=[0,1,2].map(n=>m[p+n+12]+m[p+n]*(k?-.103:.103)+m[p+n+8]*.095)
   if(z>.119)lifts.add(side)
   return [x*s+y*c,y*s-x*c]
  })
  if(last)assert(Math.min(...feet.map(([x,y],k)=>Math.hypot(x-last[k][0],y-last[k][1])))<.0002)
  last=feet
 }
 assert.equal(lifts.size,2)
})

test('shared human hierarchy survives JSON, rejects differing names, parents, axes, inverse bind or units',()=>{
 const rig=humanoid(),original=adapter.manifest(rig)
 const {parents,index,names,n,bind,rest}=rig
 assert.equal(n,68)
 assert.equal(new Set(names).size,n)
 assert.equal(names[0],'root')
 assert.equal(parents[index.neck_01],index.spine_03)
 assert.equal(parents[index.hand_l],index.lowerarm_l)
 assert.equal(parents[index.ik_hand_l],index.ik_hand_gun)
 assert.equal(parents[index.foot_r],index.calf_r)
 const output=new Float32Array(16*n)
 anim.createPoseWriter(parents,bind).write(output,0,rest)
 output.forEach((v,i)=>assert(Math.abs(v-+([0,5,10,15].includes(i%16)))<1e-6))
 const roundTrip=()=>JSON.parse(JSON.stringify(original))
 adapter.verify(roundTrip())
 for(const mutate of [s=>s.names[8]='arm',s=>s.parents[12]=0,s=>s.bind[12]=.001,s=>s.unit=.01,s=>s.forward='-Y']){
  const altered=roundTrip()
  mutate(altered)
  assert.throws(()=>adapter.verify(altered),/Retarget/)
 }
 const swapped=humanoid()
 ;[swapped.names[1],swapped.names[2]]=[swapped.names[2],swapped.names[1]]
 assert.notEqual(adapter.manifest(swapped).hash,original.hash)
})
test('body, cuffs and attached face use one palette over gait, slope and bow',()=>{
 const controller=townRig(anim),{human}=controller
 const binding=new Float32Array(24)
 binding.set([0,2,2,0],8)
 binding.set([0,9,10,.6],20)
 assert.deepEqual(adapter.link(Buffer.from(binding.buffer),12,human),['head','upperarm_l','lowerarm_l'])
 const a={look:.42,phase:0,strength:0,speed:0,greet:0,greetTime:0,slope:0}
 const previous=controller.sample(a,0).slice()
 for(const s of [-1,1])for(const speed of [0,1.2,3.1])for(let i=0;i<=30;i++){
  Object.assign(a,{phase:i/30,speed,strength:Math.min(1,speed),greet:speed?0:1,greetTime:i/15,slope:s*.14})
  const pose=controller.sample(a,i/15)
  assert.equal(pose.length,16*human.n)
  assert(pose.every(Number.isFinite))
  assert.notDeepEqual(pose,previous)
 }
 binding[9]=942
 assert.throws(()=>adapter.link(Buffer.from(binding.buffer),12,human),/Unmapped/)
})
test('cloth control sections preserve attachment endpoints and material partitions',()=>{
 const table=[[0,0,1],[.2,1,2],[1,0,3]]
 assert.deepEqual(cloth.curve(table,0),table[0])
 cloth.curve(table,1).forEach((x,i)=>assert(Math.abs(x-table[2][i])<1e-9))
 const panel=cloth.compile(({surface})=>surface('panel',3,2,0,(u,v)=>[[u,0,v],[u,v],[1,2,u]]),1,1)
 assert.equal(panel.pieces[0].triangles,12)
 assert.equal(panel.v.length,12*48)
 assert.equal(panel.i.length,12*12)
})
import {expressionController,faceShapes} from '../tools/kyoto-actor/expression.js'
import {columns} from '../tools/kyoto-actor/columns.js'

test('near face blends smoothly, acknowledges, blinks and clears outside the close view',()=>{
 const rig=expressionController()
 let time=0
 const tick=(mode=0,d=1,seen=true)=>rig.sample(mode,time+=.02,d,seen,.1,0,0)
 const first=Array.from({length:135},()=>({...tick()}))
 assert(first.some(s=>s.nod<-.08))
 assert(first.some(s=>s.blink>.9))
 for(const [mode,channel] of [[2,0],[3,1],[4,2]]){
  assert(tick(mode).weights[channel]<.7)
  for(let k=0;k<36;k++)tick(mode)
  assert(tick(mode).weights[channel]>.99)
 }
 assert.equal(tick(2,2.05).gain,1)
 assert(Math.abs(tick(2,2.675).gain-.5)<1e-6)
 for(const [d,vis] of [[3.3,true],[4,true],[1,false]]){
  for(let k=0;k<10;k++)tick(2)
  const s=tick(2,d,vis)
  assert(!s.near)
  assert.deepEqual([...s.weights,...s.gaze,s.gain,s.nod,s.tilt,s.blink],Array(10).fill(0))
 }
})
test('portrait displacements keep cranial seam still and lift corners and brows',()=>{
 const v=new Float32Array(469*18)
 for(let i=1;i<=468;i++)v[18*i+8]=16
 for(const [i,x,y] of [[61,-.026,1.504],[291,.026,1.504],[10,.026,1.504],[70,.029,1.599]]){
  v.set([x,0,y],(1+i)*18)
 }
 const rows=faceShapes(v,1)
 assert.equal(rows.byteLength,29952)
 assert(rows.slice(160,176).every(x=>x===0))
 assert(rows[61*16]<0&&rows[291*16]>0)
 assert(rows[61*16+2]>.005&&rows[70*16+6]>.005)
 v[26]=15
 assert.throws(()=>faceShapes(v,1),/topology/)
})
test('mesh columns preserve float bit patterns and descending indices exactly',()=>{
 for(const stride of [1,12,18]){
  const input=Uint32Array.from({length:stride*130},(_,i)=>Math.imul(i,0x9e3779b9))
  const packed=columns(input,stride)
  assert.deepEqual(columns(packed,stride,true),new Uint8Array(input.buffer))
 }
 assert.throws(()=>columns(new Uint8Array(3),1),/length/)
})

import {fitEyes} from '../tools/kyoto-actor/eyes.js'
import {fitPortrait} from '../tools/kyoto-actor/portrait-fit.js'

test('eye and mouth inserts share the exact animated rim positions and the head palette',()=>{
 const start=3
 const v=new Float32Array((start+801)*18)
 const indices=[0,1,2]
 const rim=(a,b)=>{
  for(let i=1;i<a.length;i++){
   if(i>1)indices.push(start+a[i-1],start+b[i-1],start+a[i])
   if(i<a.length-1)indices.push(start+a[i],start+b[i],start+b[i-1])
  }
 }
 rim([33,246,161,160,159,158,157,173,133],[33,7,163,144,145,153,154,155,133])
 rim([263,466,388,387,386,385,384,398,362],[263,249,390,373,374,380,381,382,362])
 rim([78,191,80,81,82,13,312,311,310,415,308],[78,95,88,178,87,14,317,402,318,324,308])
 for(let i=0;i<801;i++){
  const k=(start+i)*18
  v.set([.002*Math.sin(i),.082,1.58,0,1,0,0,0,16,4,6,1,1,1,1,.001,-.002,i%2?.002:-.004],k)
 }
 v[(start+13)*18+2]=1.5051
 v[(start+14)*18+2]=1.5047
 const e=fitEyes(v,indices,start)
 assert.equal(e.cut,28)
 assert.equal(e.added,238)
 const f=fitPortrait(e.vertices,e.indices,start)
 assert.equal(f.added-f.cut,54)
 assert(f.vertices.every(Number.isFinite))
 assert(f.indices.every(n=>n<f.vertices.length/18))
 assert.deepEqual([...f.indices.slice(0,3)],[0,1,2])
 let rimCount=0
 for(let i=v.length;i<f.vertices.length;i+=18){
  const r=f.vertices.subarray(i,i+18)
  assert.deepEqual([...r.slice(9,12)],[4,6,1])
  assert([17,18,19].includes(r[8]))
  if(r[8]===18||![0,1].includes(r[12]))continue
  const k=(start+r[6+r[12]])*18
  for(const j of [0,1,2,15,16,17])assert(Math.abs(r[j]-f.vertices[k+j])<1e-7)
  rimCount++
 }
 assert.equal(rimCount,58)
 assert(f.vertices[18*(start+13)+17]>0)
 assert(f.vertices[18*(start+14)+17]<-.006)
 assert.throws(()=>fitEyes(v,indices.slice(6),start),/topology/)
 assert.throws(()=>fitPortrait(v,[],start),/topology/)
})
test('jaw response is time bounded and respects the near visibility gate',()=>{
 const rig=expressionController()
 const at=(t,d=1,visible=true)=>rig.sample(0,t,d,visible,0,0,0,t).jaw
 assert.equal(at(0),0)
 assert(at(.22)>.65)
 assert.equal(at(.25,4),0)
 assert.equal(at(.27,1,false),0)
 assert(at(.85)>.8)
 // sin(pi) at the last sample can leave a sub-ulp residual.
 assert(Math.abs(at(1.5))<Number.EPSILON)
 assert.equal(rig.sample(0,1.51,1,true,0,0,0,-1).jaw,0)
})

import {createSpatialGrid} from '@astra/engine/navigation'
import {indexedRooms} from '../tools/kyoto-actor/floors.js'

test('floor broad phase retains first overlap and exact rotated interior/entry tests',()=>{
 const shops=Array.from({length:72},(_,i)=>({
  x:Math.sin(i*3.1)*33,y:Math.cos(i*1.7)*34,c:Math.cos(i),h:Math.sin(i),s:.32+i*.016
 }))
 shops.push({...shops[0]})
 const U=(r,x,y)=>((x-r.x)*r.c+(y-r.y)*r.h)/r.s
 const V=(r,x,y)=>((y-r.y)*r.c-(x-r.x)*r.h)/r.s
 const {room}=indexedRooms(shops,createSpatialGrid,U,V)
 assert.equal(room(shops[0].x,shops[0].y),shops[0])
 for(const m of [0,.6,.9]){
  function verify(x,y){
   assert.equal(room(x,y,m),shops.find(r=>Math.abs(U(r,x,y))<5.5+m&&Math.abs(V(r,x,y)-1)<5.6+m))
  }
  for(const r of shops)for(const k of [-1,1])for(const eps of [-1e-8,0,1e-8]){
   const u=k*(5.5+m+eps)*r.s,v=(1+k*(5.6+m+eps))*r.s
   verify(r.x+r.c*u-r.h*v,r.y+r.h*u+r.c*v)
  }
  for(let i=0;i<2400;i++)verify(i%60*1.55-42,Math.floor(i/60)*2-39)
 }
})
