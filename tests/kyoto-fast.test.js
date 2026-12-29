import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'

const code=readFileSync(new URL('../tools/kyoto-soil/buffers.js',import.meta.url),'utf8')
function mesh(n,raw,add=[]){
 const data=new ArrayBuffer(8+n*36+raw.length*4)
 const v=new Uint32Array(data,8,9*n)
 for(let i=0;i<v.length;i++)v[i]=Math.imul(i+1,0x7ff10000)^i
 new Uint32Array(data,8+n*36).set(raw)
 const ranges=[[0,raw.length]]
 if(add.length)ranges.unshift([raw.length,add.length])
 const models={m:[{levels:ranges}]}
 const active=new Set(),upload=[],stats={frames:0}
 function make(){const o={};active.add(o);return o}
 function del(o){assert.ok(active.delete(o))}
 const gl={createVertexArray:make,createBuffer:make,deleteVertexArray:del,deleteBuffer:del,
   bindVertexArray(){},bindBuffer(){},enableVertexAttribArray(){},vertexAttribPointer(){},
   bufferData(t,a){upload.push(a)},UNSIGNED_SHORT:5123,UNSIGNED_INT:5125}
 const run=Function('data','nv','ni','extraIndices','models','gl','stats',code)
 const gpu=run(data,n,raw.length,add,models,gl,stats)
 return {v,ranges,stats,active,upload,gpu}
}
test('Kyoto level remapping preserves triangle order, seams and all nine vertex words',()=>{
 const indices=[70000,14,310,310,2,70000],lod=[310,14,2]
 const {gpu,ranges,v,upload,active,stats}=mesh(70001,indices,lod)
 assert.equal(gpu.byteLength,0)
 assert.equal(active.size,0)
 for(const [i,r] of ranges.entries()){
   const source=[lod,indices][i]
   assert.ok(r.e instanceof Uint16Array)
   for(const [j,id] of source.entries()){
     const k=r.e[j]
     assert.deepEqual(r.v.subarray(9*k,9*k+9),v.subarray(9*id,9*id+9))
   }
   gpu.bind(r)
   gpu.bind(r)
 }
 assert.equal(gpu.byteLength,gpu.host)
 assert.equal(upload.length,4)
 assert.equal(active.size,6)
 stats.frames=95
 gpu.trim(96)
 assert.equal(active.size,6)
 gpu.bind(ranges[1])
 stats.frames++
 gpu.trim(96)
 assert.equal(active.size,3)
 gpu.bind(ranges[0])
 assert.equal(upload.length,6)
 assert.equal(gpu.host,gpu.byteLength)
 gpu.dispose()
 assert.equal(active.size,0)
 assert.equal(gpu.byteLength,0)
})
test('Kyoto retains 32-bit indices before reserved primitive restart values collide',()=>{
 for(const n of [65535,65538]){
   const {ranges:[r]}=mesh(n,Array.from({length:n},(_,i)=>i))
   assert.equal(r.e.BYTES_PER_ELEMENT,n<=65535?2:4)
   assert.equal(r.e.at(-1),n-1)
 }
})

const built=new URL('../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r18f/\u4eac\u4e4b\u753a\u9ad8\u6e05.html',import.meta.url)
test('Kyoto solid occlusion keeps openings, edge overlaps, proxies and overhead angles', {skip:!existsSync(built)},()=>{
 const html=readFileSync(built,'utf8')
 const start=html.indexOf('function makeKeepCover()'),end=html.indexOf('function models(meta,bed)',start)
 assert.ok(start>0&&end>start)
 const cover=Function('const {sin,cos,max,min,abs}=Math;'+html.slice(start,end)+';return makeKeepCover()')()
 const row=[{k:'m',pose:[16,0,0,1],rotation:[1,0]},null,[0,70068],256]
 cover.collect([row],[0,0,1.6],0)
 assert.equal(cover.blocked(30,0,1.6,1,1,1),true)
 for(const q of [[8,0,1.6],[30,12,1.6],[30,0,12]])assert.equal(cover.blocked(...q,1,1,1),false)
 cover.collect([row],[0,0,10],0)
 assert.equal(cover.blocked(30,0,1.6,1,1,1),false)
 row[0].rotation=[0,1]
 cover.collect([row],[0,0,1.6],0)
 assert.equal(cover.blocked(30,0,1.6,1,1,1),false)
 row[0].rotation=[1,0]
 row[2]=[0,8829]
 cover.collect([row],[0,0,1.6],0)
 assert.equal(cover.blocked(30,0,1.6,1,1,1),false)
})
