import {test} from 'node:test'
import assert from 'node:assert/strict'
import {composeShift} from './shift-lens.js'
const site={owner:{height:.98},worker:{height:1.04},b:{x:0,y:0,s:1,c:1,v:0,floorZ:1,
 worksite:{top:[0,1.6,1.91],yaw:Math.PI/2}},spot:[0,1],meet:[1.24,1.18],seat:[.43,-.68]}
const before=JSON.stringify(site)
test('a free camera sees the worker, handover, work surface and resting proprietor',()=>{
 const seen=[]
 const c=composeShift(site,()=>true,()=>({clear:(eye,target)=>{seen.push(target);return eye[0]>1.7},triangles:450}))
 assert(c.eye[0]>1.7)
 assert.equal(c.hit.length,7)
 assert(c.hit.every(Boolean))
 assert(c.checked>10)
 assert(c.focal>=15&&c.focal<=28)
 assert.equal(JSON.stringify(site),before)
 assert(seen.every(t=>t.length===3&&t.every(Number.isFinite)))
})
test('do not step outside the room to get around a narrow curtain',()=>{
 assert.equal(composeShift(site,(x,y)=>Math.abs(x)>4.14,()=>({clear:()=>true})),null)
 const c=composeShift(site,()=>true,()=>({clear:(eye,t)=>t[0]!==site.meet[0]}))
 assert.equal(c.hit[1],false)
 assert.equal(c.hit[5],false)
})
