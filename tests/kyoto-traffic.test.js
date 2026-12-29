import test from 'node:test'
import assert from 'node:assert/strict'
import {printBed} from '../tools/kyoto-soil/printbed.js'
import {deposits} from '../tools/kyoto-soil/litter.js'

test('world-space contact at page corners wraps in both directions and clears on eviction',()=>{
 const pages=new Map(),atlas=new Map(),scratch=new Set()
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)pages.set(i+4096*j,{marks:[]})
 pages.get(0).marks=[0,0,.14,190]
 const update=printBed((x,y,p)=>{scratch.add(p);atlas.set(x+y*4,p.slice())})
 assert.equal(update(pages,[0,0]),9)
 assert.equal(update(pages,[0,0]),0)
 for(const x of [0,768])for(const y of [0,768]){
   const p=atlas.get(x+4*y)
   assert.equal(p[4*((x?255:0)+(y?255:0)*256)],atlas.get(0)[0])
   assert.ok(p[0]!==0||x+y>0)
 }
 pages.clear()
 assert.equal(update(pages,[16,0]),9)
 for(const p of atlas.values())assert.ok(!p.some(Boolean))
 assert.equal(scratch.size,1)
})

function scatter(overrides={},group=[{a:-20,b:0,dx:1,dy:0,width:6,length:55}]){
 const vertices=[],idx=[],marks=[]
 const network={profile(x,y,g,s){s.splice(0,s.length,1,0,1,0,1,1,0)}}
 const bed={height:()=>.1,blocked:()=>false,wetAt:()=>0,...overrides}
 const result=deposits(0,0,group,network,bed,(...v)=>vertices.push(v)-1,idx,marks)
 return {result,vertices,idx,marks}
}
test('road deposits reconstruct after release with valid mesh indices and contact samples',()=>{
 const a=scatter()
 assert.deepEqual(a,scatter())
 const {chips,straw,curbs}=a.result
 assert.ok(chips>0&&straw>0&&curbs>0)
 assert.equal(a.marks.length,4*(chips+3*curbs))
 assert.equal(a.idx.length,18*chips+12*straw+72*curbs)
 assert.ok(a.idx.every(i=>Number.isInteger(i)&&i>=0&&i<a.vertices.length))
 assert.ok(a.vertices.every(v=>v.length===9&&v.every(Number.isFinite)))
 assert.ok(a.marks.every(Number.isFinite))
})
test('wet, submerged and excluded surfaces stay clear, road intersections skip edging',()=>{
 for(const rule of [{wetAt:()=>1},{blocked:()=>true},{height:()=>-.1}]){
   assert.deepEqual(scatter(rule),{result:{chips:0,straw:0,curbs:0},vertices:[],idx:[],marks:[]})
 }
 assert.equal(scatter({},[{a:-20,b:0,dx:1,dy:0,width:6,length:55},
   {a:2,b:-20,dx:0,dy:1,width:6,length:55}]).result.curbs,0)
})
