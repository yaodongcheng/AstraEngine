import test from 'node:test'
import assert from 'node:assert/strict'
import {frontPatch} from './wet-projection.js'
test('signed depth crossing a flat puddle cannot mark the upper half of the sky',()=>{
 const m=[1,0,0,0,0,0,0,1,0,1,0,0,0,-1.6,0,0]
 const [x0,x1,y0,y1]=frontPatch(m,-1,1,-1,5,-.012,.05)
 assert(x0<0&&x1>1&&y0<0&&y1<.35)
 assert.equal(frontPatch(m,-1,1,-4,-.1,0,0)[0],Infinity)
})
test('projected convex hull includes every sampled point with positive camera depth',()=>{
 let k=17
 const rand=()=>((k=Math.imul(1664525,k)+1013904223)>>>0)/4294967296
 for(let j=0;j<375;j++){
  const m=Array.from({length:16},()=>rand()*2-1)
  const b=frontPatch(m,-4,2,-1,3,-.2,.13)
  for(let i=0;i<140;i++){
   const x=rand()*6-4,y=rand()*4-1,z=rand()*.33-.2
   const dot=n=>x*m[n]+y*m[n+4]+z*m[n+8]+m[n+12]
   const w=dot(3)
   if(w<.002)continue
   const u=.5+.5*dot(0)/w,v=.5+.5*dot(1)/w
   assert(b[0]<=u&&u<=b[1]&&b[2]<=v&&v<=b[3])
  }
 }
})
