import test from 'node:test'
import assert from 'node:assert/strict'
import {cityReach} from './reach.js'
test('same ordered main and reflection reach for offset parts, walks, jumps, heights and cache edges',()=>{
 let seed=312
 const number=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const groups=Array.from({length:378},(_,id)=>({id,items:Array.from({length:1+id%6},()=>{
  const x=number()*1800-900,y=number()*1200-600
  return {center:[x,y,number()*19],radius:1+12*number(),reach:[56,110,365,940,635,197,589][id%7],
    parts:Array.from({length:2},()=>({test:{center:[x+number()*74-37,y+number()*89-43,number()*26],half:[number()*7,number()*8,number()*10]}}))}
 })}))
 const pick=cityReach(groups,o=>o.reach)
 for(let i=0;i<475;i++){
  const eye=[Math.floor(i/11)*35-860+12*(i%2),Math.sin(i*.023)*610,i%25===0?200:1.6]
  const possible=pick(eye),keep=o=>Math.hypot(eye[0]-o.center[0],eye[1]-o.center[1])-o.radius<o.reach||
   o.parts.some(({test:p})=>Math.hypot(...p.center.map((x,j)=>Math.max(0,Math.abs(x-eye[j])-p.half[j])))<o.reach)
  const ids=rows=>rows.filter(c=>c.items.some(keep)).map(c=>c.id)
  assert.deepEqual(ids(possible),ids(groups))
 }
})
test('no missing part exactly at a cache boundary even with a small radius',()=>{
 const one={items:[{center:[23,1,9],radius:.5,parts:[{test:{center:[17,0,0],half:[3,1,1]}}]}]}
 const pick=cityReach([one],()=>2.01)
 assert.deepEqual(pick([0,0]),[one]);assert.deepEqual(pick([12,0]),[one])
 assert.deepEqual(pick([120,0]),[])
})
