import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bindFaceRows,hiddenHeadOffsets} from './head-ranges.js'
test('explicit portrait rows preserve skin weights and every non-face attribute',()=>{
 const v=new Float32Array(18*490).fill(.25)
 for(let i=4;i<472;i++)v[i*18+8]=16
 v[18+8]=13;v[480*18+8]=20
 const old=v.slice()
 assert.equal(bindFaceRows(v,4),468)
 for(let i=0;i<v.length;i++)assert.equal(v[i],i%18===6&&i>=4*18&&i<472*18?Math.floor(i/18)-4:old[i])
 assert.throws(()=>bindFaceRows(v,3),/index/)
 v[18*300+8]=20
 assert.throws(()=>bindFaceRows(v,4),/Missing/)
})
function sample(parts){
 const v=new Float32Array(parts.length*18)
 parts.forEach((m,i)=>v[i*18+8]=m)
 return hiddenHeadOffsets(v,Uint32Array.from(parts,(_,i)=>i))
}
test('head prefix uses every vertex of each triangle and preserves all later indices',()=>{
 assert.deepEqual(sample([10,11,12,12,12,12,13,13,13,16,16,16]),[0,6,0,9])
 assert.deepEqual(sample([13,13,13,11,12,13,17,17,17]),[0,0,3,6])
 assert.deepEqual(sample([10,10,16,11,11,11]),[0,0,0,0])
 assert.deepEqual(sample([]),[0,0,0,0])
})
test('all four combinations preserve vertices outside the exact shader mask',()=>{
 let seed=54
 for(let trial=0;trial<400;trial++){
  const random=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const parts=Array.from({length:3*(random()%100)},()=>10+random()%5)
  const start=sample(parts)
  for(let m=0;m<4;m++){
   const hidden=p=>p===13?m&2:p<=12?m&1:0
   assert.equal(start[m]%3,0)
   assert(parts.slice(0,start[m]).every(hidden))
   if(start[m]<parts.length)assert(!parts.slice(start[m],start[m]+3).every(hidden))
  }
 }
})
