import assert from 'node:assert/strict'
import test from 'node:test'
import {shutterClear,shojiLeaf} from './shutters.js'
test('the sliding leaf, fixed leaf and inner grip lie inside the measured set 28 jambs',()=>{
 for(const fixed of [true,false]){
  const {i,v}=shojiLeaf(fixed)
  assert.equal(v.length%18,0)
  const vs=Array.from({length:v.length/18},(_,j)=>v.subarray(j*18,j*18+18))
  assert(v.every(Number.isFinite))
  assert(vs.filter(p=>p[8]===48).length>1200)
  assert(!vs.some(p=>p[8]>=45&&p[8]<=47))
  assert(i.length>1000&&i.every(n=>n<vs.length))
  const grip=vs.filter(p=>p[8]===35)
  assert.equal(grip.length,fixed?0:48)
  for(let p of grip)assert(Math.abs(Math.hypot(p[0]+2.005,p[1]+4.285)-.016)<1e-6)
  for(let open of [0,.2,.5,.875,1])for(let p of vs){
   const x=p[0]+(fixed?0:1.42*open)
   assert(x>=-2.171875&&x<=.734375&&p[2]>.01&&p[2]<2.976)
   assert(-p[1]>4.1875&&-p[1]<4.5625)
  }
  for(let j=0;j<i.length;j+=3){
   const [p,q,r]=[vs[i[j]],vs[i[j+1]],vs[i[j+2]]]
   const a=q.map((x,k)=>x-p[k]),b=r.map((x,k)=>x-p[k])
   const dot=(a[1]*b[2]-a[2]*b[1])*p[3]+(a[2]*b[0]-a[0]*b[2])*p[4]+(a[0]*b[1]-a[1]*b[0])*p[5]
   assert(dot>1e-8)
  }
 }
})
test('closed threshold rejects passage, partially open and rotated frames allow only clear width',()=>{
 for(const angle of [0,.35,Math.PI,2.18])for(const s of [.79,.84,.9516]){
  const c=Math.cos(angle),v=Math.sin(angle)
  const b={x:80,y:-140,s,c,v,shutter:{open:0}}
  const walk=(u,d)=>shutterClear([b],b.x+s*(c*u-v*d),b.y-s*(v*u+c*d))
  for(let o=0;o<=1;o+=.25){
   b.shutter.open=o
   assert(walk(-1.5,4.04)&&walk(-1.5,4.83))
   assert(!walk(-.44,4.38))
   assert.equal(walk(-1.5,4.45),o>=.75)
   assert.equal(walk(-1.84,4.45),o>=.5)
  }
 }
 assert(shutterClear(undefined,33,19))
})
