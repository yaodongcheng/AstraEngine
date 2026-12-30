import test from 'node:test'
import assert from 'node:assert/strict'
import {solePair} from './sole-occlusion.js'
import {followParcel} from './bundle-follow.js'
import {orbitCamera} from '../../src/core.js'

test('two foot markers preserve scale, handedness, sole height and ball weighting',()=>{
 const m=new Float32Array(64)
 for(let i=0;i<64;i+=16)m[i]=m[i+5]=m[i+10]=m[i+15]=1
 m[16+14]=.1
 const a={x:-970,y:-320,z:.34,width:1.12,height:.93,angle:Math.PI/2,palette:m}
 const out=new Float32Array(16),idx={foot_l:0,ball_l:1,foot_r:2,ball_r:3}
 const eye=[-972,-320,.39]
 for(let side of [-1,1])solePair(out,side===1?8:0,a,idx,side,.02,eye)
 for(let i=0;i<16;i+=4){
  assert(Math.abs(out[i]-(2+(i<8?-1:1)*.103*1.12))<1e-6)
  assert(Math.abs(out[i+1]-(i%8?.114:-.048)*1.12)<1e-6)
  assert(Math.abs(out[i+2]-(-.03+(i===4?.1*.211*.93:0)))<1e-6)
 }
})
test('depth reconstruction at curb level follows the R19e camera at both sizes',()=>{
 for(const width of [1280,1920])for(const pitch of [-.53,-.04,.12]){
  const {position,matrix:m}=orbitCamera({center:[-971,-339,1],yaw:2.12,pitch,radius:2.33,
    near:.08,far:1250,aspect:width/720,frame:width/720,focal:38})
  const r=[m[0],m[4],m[8]],u=[m[1],m[5],m[9]],f=[m[3],m[7],m[11]]
  for(const dist of [.41,2.58,7,11.8]){
   const p=position.map((x,i)=>x+f[i]*dist+.18*r[i]-.023*u[i])
   const component=k=>m[k]*p[0]+m[k+4]*p[1]+m[k+8]*p[2]+m[k+12]
   const ndc=k=>component(k)/component(3)
   const d=(ndc(2)+1)*.5
   const z=.08/(1-d*(1-.08/1250))
   const q=f.map((v,i)=>position[i]+z*(v+r[i]*ndc(0)/Math.hypot(...r)**2+u[i]*ndc(1)/Math.hypot(...u)**2))
   assert(Math.hypot(...p.map((x,i)=>x-q[i]))<1e-7)
  }
 }
})
test('the parcel view takes the open side and leaves pursuit alone in a doorway',()=>{
 const follow=followParcel(),a={x:0,y:0,biz:{door:[10,8]},angle:0,parasol:{},pack:{phase:'worn'}}
 const eye=[-2.28,0,1.6],free=(x,y)=>y<=.15
 for(let i=0;i<170;i++){
  const prev=eye.slice()
  assert(follow(a,eye,1/60,free,()=>true,()=>0))
  assert(free(...eye))
  assert(Math.hypot(prev[0]-eye[0],prev[1]-eye[1])<.052)
 }
 assert(eye[0]>.6&&eye[1]<-1.15)
 a.biz.door=[1,0]
 assert.equal(follow(a,eye,1/60,free,()=>true,()=>0),null)
})
