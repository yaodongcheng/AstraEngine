import {test} from 'node:test'
import assert from 'node:assert/strict'
import {deskGeometry,frameDesk} from './desk-lens.js'
for(const keyed of [false,true])test('Station screen in a scaled / rotated shop, keyed surfaces '+keyed,()=>{
 const n=keyed?6:9,arr=new Float32Array(n*3+1)
 arr.set([-1,0,0],1);arr.set([1,0,0],1+n);arr.set([0,0,1],1+2*n)
 const mesh={v:new Uint32Array(arr.buffer,4,n*3),e:new Uint16Array([0,1,2]),table:keyed?{}:null}
 const part={test:{center:[12,5,1],half:[.1,2,1]},q:{ranges:[mesh]}}
 const house={center:[12,5,1],radius:5,pose:[12,5,0,2],rotation:[0,1],parts:[part]}
 const groups=[{items:[house]}],at=[11,5,1]
 const d=deskGeometry(groups,at)
 assert.equal(d.triangles,1)
 assert(!d.clear(at,[13,5,1]))
 assert(!d.clear([13,5,1],at))
 assert(d.clear([12.5,5,1],[14,5,1]))
 assert(d.clear(at,[11.95,5,1]))
 assert(d.clear(at,[13,8,1]))
 const b={set:1,worksite:{top:at,spot:[10.4,5],yaw:0},floorZ:0,owner:{height:1}}
 const view=frameDesk(groups,b,(x,y)=>x<12)
 assert(view.hit.every(Boolean))
 assert.equal(frameDesk(groups,b,()=>false),null)
})
