import {test} from 'node:test'
import assert from 'node:assert/strict'
import {indexedSpans,createPassPages} from '../tools/street-lab/pages.js'
import {createResourcePool} from '../src/resources.js'
import {inspectStudies} from '../tools/studies.js'
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

test('footfall water uses sub-grid depth at the clipped water plane and respects the cell diagonal',()=>{
 const src=readFileSync(new URL('../tools/street-lab/depression.js',import.meta.url),'utf8')
 const wet=runInNewContext(`
  const origin=[-1,0],columns=2,rows=2,spacing=1,water=-.012,field={heightAt:()=>water}
  const weights=new Float32Array([0,0,0, 0,0,0, 0,0,0, .34,0,0])
  ${src}
  submerged`)
 assert.equal(wet(0,1,-.012),true)
 assert.equal(wet(0,1,-.076),false)
 assert.equal(wet(-.5,.5,-.012),false)
 assert.equal(wet(-.5,.6,-.012),false)
 assert.equal(wet(-.5,.8,-.012),true)
 assert.equal(wet(.01,1,-.012),false)
 assert.equal(wet(-1,0,-.012),false)
})

test('windrows, shingle and root collars follow ground samples without disconnected indices',()=>{
 const source=['shingle','windrow','roots'].map(key=>readFileSync(new URL('../tools/street-lab/'+key+'.js',import.meta.url),'utf8')).join('\n')
 function sample(h){
   return runInNewContext(`
     let seed=0
     const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
     const {sin,cos}=Math,stats={},bed={height:()=>h},v=[],idx=[]
     function put(...args){v.push(...args);return v.length/9-1}
     ${source}
     ;({counts:stats.windrow,z:v[2],valid:v.every(Number.isFinite)&&idx.every(i=>Number.isInteger(i)&&i>=0&&i<v.length/9),
        total:idx.length/3})`,{h})
 }
 const a=sample(.02),b=sample(.32),water=sample(-.012)
 assert.ok(a.valid&&b.valid&&water.valid)
 assert.equal(a.total,a.counts.leafTriangles+a.counts.edgeTriangles+a.counts.roots)
 assert.ok(a.counts.leafTriangles>0&&a.counts.edgeTriangles>0)
 assert.equal(a.counts.roots,22*18*8*2)
 assert.equal(water.total,water.counts.roots)
 assert.deepEqual({...a.counts},{...b.counts})
 assert.ok(Math.abs(b.z-a.z-.30)<1e-7)
})

test('road fragments follow grade, preserve the scatter stream and have no degenerate caps',()=>{
 const src=readFileSync(new URL('../tools/street-lab/shingle.js',import.meta.url),'utf8')
 const run=(h)=>runInNewContext(`
  const {sin,cos}=Math,v=[],idx=[],bed={height:(x,y)=>h+.1*x-.2*y}
  let calls=0
  const rand=()=>.2+.07*calls++
  const put=(...args)=>v.push(args)
  ${src}
  stone(0,0,h,.04)
  ;({v,idx,calls})`,{h})
 const a=run(.01),b=run(.4)
 assert.equal(a.calls,9)
 assert.equal(a.v.length,12)
 assert.equal(a.idx.length,48)
 for(const [i,p] of a.v.entries()){
   assert.ok(p.every(Number.isFinite))
   assert.ok(Math.abs(b.v[i][2]-p[2]-.39)<1e-7)
   const gap=p[2]-(.01+.1*p[0]-.2*p[1])
   assert.ok(i%2===0?gap>0:gap<0)
 }
 for(let j=0;j<a.idx.length;j+=3){
   const [p,q,r]=a.idx.slice(j,j+3).map(i=>a.v[i])
   const area=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
   assert.ok(area>0)
 }
})

test('washed gravel and broken stalks stay out of submerged deposits',()=>{
 const source=readFileSync(new URL('../tools/street-lab/wash.js',import.meta.url),'utf8')
 function run(h){
   return runInNewContext(`
    let seed=0,stones=0,vertices=0
    const {sin,cos}=Math,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const v=[],idx=[],stats={},bed={height:()=>h},stone=()=>stones++
    const put=(...row)=>{v.push(...row);vertices++}
    ${source}
    ;({stones,vertices,triangles:stats.wash.triangles,valid:idx.every(i=>i>=0&&i<vertices)})`,{h})
 }
 const wet=run(-.012),dry=run(.03)
 assert.equal(wet.stones+wet.vertices+wet.triangles,0)
 assert.ok(dry.valid&&dry.stones>0&&dry.vertices>0)
 assert.equal(dry.triangles*3,dry.vertices*2)
 assert.deepEqual({...dry},{...run(.03)})
})

test('room diffuse transfer is bounded and admits reflected colour without creating light',()=>{
 const source=readFileSync(new URL('../tools/street-lab/room-light.js',import.meta.url),'utf8')
 const {roomTransfer,shopLighting}=runInNewContext(source+'\n;({roomTransfer,shopLighting})')
 const {solve,form}=roomTransfer()
 for(const [i,row] of form.entries()){
   assert.equal(row[i],0)
   assert.ok(row.every(x=>x>=0)&&row.reduce((a,b)=>a+b,0)<=.860001)
 }
 const direct=new Float64Array(18),out=new Float64Array(36)
 solve(direct,out,18)
 assert.ok(out.every(x=>x===0))
 direct.fill(1,0,3)
 solve(direct,out,18,1)
 assert.ok(out[18]>out[19]&&out[19]>out[20])
 assert.ok(out.slice(21).every(x=>x===0))
 const multi=new Float64Array(36)
 solve(direct,multi,18)
 assert.ok(multi.slice(0,18).every(x=>x===0))
 assert.ok(multi[18]>out[18]&&multi[33]>multi[35]&&multi[35]>0)
 let count=0,obstacle=false
 const cache=shopLighting([{x:0,y:0,z:0,c:1,h:0,s:1}],{prepare(){},cast(){count++;return obstacle}})
 cache.update([0,.8,.6],1,1)
 const first=cache.field[0]
 assert.equal(count,6)
 cache.update([0,.8,.6],1,1)
 assert.equal(count,6)
 obstacle=true
 cache.update([0,.6,.8],1,1)
 assert.ok(cache.field[0]<first)
 assert.equal(count,12)
})

test('raising the main roof preserves the canopy, adjacent groups and shared vertices',()=>{
 const src=readFileSync(new URL('../tools/street-lab/lift.js',import.meta.url),'utf8')
 const lift=runInNewContext(src+'\nliftUpperStorey')
 const p=new Float32Array(36)
 for(const [i,y,z] of [[0,0,7.8],[1,4.8,5.03],[2,2,3.1],[3,0,8]])p.set([0,y,z,0,0,1,0,0,7840],i*9)
 const original=p.slice()
 const groups={m:[0,6,[-1,-1,0],[1,1,7.8]]},models={m:[{center:[0,0,3.9],half:[1,1,3.9]}]}
 assert.equal(lift(p,[0,1,2,0,2,1,3,2,1],groups,models),1)
 assert.deepEqual(p.slice(3),original.slice(3))
 assert.ok(Math.abs(p[2]-9.76)<1e-5)
 assert.ok(models.m[0].center[2]+models.m[0].half[2]>=p[2])
})

for(const district of [false,true])test((district?'district':'merchant')+' bays keep original mesh spans and follow shop transforms',t=>{
 let house
 try{house=readFileSync(new URL('../ResourceLibrary/architecture/jp-sengoku/studies/pc-town/src/house.js',import.meta.url),'utf8')}
 catch(e){if(e.code==='ENOENT')return t.skip('local PC workshop unavailable');throw e}
 let src=readFileSync(new URL('../tools/street-lab/stock.js',import.meta.url),'utf8')
 if(district){
   const bays=readFileSync(new URL('../tools/street-lab/bays.js',import.meta.url),'utf8')
   src=src.replace(' const {v,idx}=kit.stock()',s=>bays+'\n'+s)
 }
 const {workshop,furnish}=runInNewContext(house.replace('return {joinStaves:',
   'return {stock:()=>({v:v.subarray(0,nv*9),idx:idx.subarray(0,ni)}),joinStaves:')+
   '\n'+src+'\n;({workshop:modules["./house.js"].workshop,furnish})',{modules:{},lean:false})
 const placements=Array.from({length:11},(_,i)=>Object.freeze([i%2?'c':'m',10,20,90,2,.5]))
 const original=new ArrayBuffer(8+108+12),groups={},models={}
 new Uint32Array(original,0,2).set([3,3])
 new Float32Array(original,8,27).fill(.125)
 new Uint32Array(original,116).set([0,1,2])
 const before=original.slice(0),base=placements.slice()
 const {data,trade}=furnish(original,workshop,placements,groups,models)
 assert.deepEqual(original,before)
 assert.deepEqual(placements.slice(0,11),base)
 assert.equal(placements.length,district?71:36)
 assert.equal(trade.triangles,district?387460:300112)
 assert.equal(trade.uniqueTriangles,district?86870:66068)
 assert.equal(Object.keys(groups).length,district?15:7)
 if(district){
   for(const [key,x] of trade.added.filter(([k])=>k.endsWith('Shade'))){
     const localY=(10-x)*2
     assert.ok(localY+groups[key][2][1]>6.25,'lantern clearance')
   }
   for(const [key,,y] of trade.added.filter(([k])=>k==='streetPaper')){
     const jamb=Math.abs(y-20)*2-Math.max(Math.abs(groups[key][2][0]),groups[key][3][0])
     assert.ok(jamb>2.3,'window clear of threshold approach')
   }
 }
 assert.deepEqual([...placements[11]],['boltRack',11.895,20.975,90,2.2109375,.5])
 const [nv,ni]=new Uint32Array(data,0,2),idx=new Uint32Array(data,8+36*nv,ni)
 assert.deepEqual(new Uint8Array(data,8,108),new Uint8Array(original,8,108))
 assert.deepEqual([...idx.slice(0,3)],[0,1,2])
 assert.ok(idx.subarray(3).every(i=>i>=3&&i<nv))
 assert.ok(new Float32Array(data,8,nv*9).every(Number.isFinite))
 let offset=3
 for(const [key,[start,count,lo,hi]] of Object.entries(groups)){
   assert.equal(start,offset)
   assert.ok(count>0&&count%3===0&&lo.every((v,i)=>v<hi[i]))
   assert.deepEqual([...models[key][0].ranges[0]],[start,count])
   offset+=count
 }
 assert.equal(offset,ni)
})

test('sole lighting transforms both feet and releases a lifted toe without moving the rig',()=>{
 const src=readFileSync(new URL('../tools/street-lab/sole-light.js',import.meta.url),'utf8')
 const sample=runInNewContext(src+'\nsampleSoles')
 const world=[]
 for(const side of [0,1]){
   world[7+side]={12:side*.3,14:0}
   world[23+side]={12:side*.3,14:.16}
 }
 const rig={world,sole:(i,emit)=>{
   emit(i*.3,0,.01);emit(i*.3,0,.0);emit(i*.3,.08,0)
   emit(i*.3,.19,i*.2)
 }}
 const a=Object.freeze({x:2,y:3,z:.5,angle:Math.PI/2})
 const before=structuredClone(world)
 const p=sample(a,rig,()=>.5,new Float32Array(24))
 assert.deepEqual(world,before)
 assert.ok(p.every(Number.isFinite))
 assert.ok(Math.abs(p[12]-1.7)<1e-5&&Math.abs(p[21]-3.175)<1e-5)
 assert.equal(p[3],1)
 assert.equal(p[11],1)
 assert.ok(p[23]<.03)
})

test('verge geometry is repeatable, indexed, and respects the sampled bed height',()=>{
 const src=readFileSync(new URL('../tools/street-lab/verge.js',import.meta.url),'utf8')
 const stats={}
 const place=runInNewContext(src+'\nstreetVerge',{
   stats,upload:(v,i)=>({v,i,byteLength:v.byteLength+i.byteLength})
 })
 const bed=height=>place({height})[0][1]
 const a=bed(()=>0),b=bed(()=>0)
 assert.deepEqual(a,b)
 assert.ok(a.i.length>0&&a.i.length%3===0&&a.v.length%9===0)
 assert.ok(a.v.every(Number.isFinite)&&a.i.every(i=>i<a.v.length/9))
 assert.equal(stats.verge.triangles,a.i.length/3)
 assert.equal(stats.verge.bytes,a.byteLength)
 const up=bed(()=>1)
 assert.ok(up.v.every((x,i)=>Math.abs(x-a.v[i]-(i%9===2?1:0))<1e-6))
 assert.equal(bed(()=>-.02).i.length,0)
})

test('district plants follow terrain, avoid submerged sites and preserve the original verge prefix',()=>{
 const source=name=>readFileSync(new URL('../tools/street-lab/'+name,import.meta.url),'utf8')
 const base=source('verge.js'),layer=source('grove.js')
 function build(src,height){
   const stats={}
   const place=runInNewContext(src+'\nstreetVerge',{stats,Float32Array,Uint32Array,upload:(v,i)=>({v,i,byteLength:v.byteLength+i.byteLength})})
   const page=place({height})[0][1]
   return {...page,...stats}
 }
 const all=base.replace(' const page=upload',s=>layer+'\n'+s)
 const grade=(x,y)=>.075+.018*Math.cos(y)+.005*Math.sin(x)
 const a=build(base,grade),b=build(all,grade)
 assert.deepEqual(b.v.slice(0,a.v.length),a.v)
 assert.deepEqual(b.i.slice(0,a.i.length),a.i)
 assert.ok(b.grove.triangles>0)
 assert.equal(b.grove.triangles*3,b.i.length-a.i.length)
 assert.ok(b.v.every(Number.isFinite)&&b.i.every(k=>k<b.v.length/9))
 const high=build(all,(x,y)=>grade(x,y)+1)
 assert.deepEqual(high.i,b.i)
 assert.ok(high.v.every((x,i)=>Math.abs(x-b.v[i]-(i%9===2?1:0))<1e-6))
 assert.equal(build(all,()=>-.012).grove.triangles,0)
})

test('model pages preserve bit patterns, crossed ranges and wide indices',()=>{
 const nv=65538, buf=new ArrayBuffer(8+36*nv+24)
 new Uint32Array(buf,0,2).set([nv,6])
 const vertices=new Uint32Array(buf,8,nv*9)
 vertices[9]=0x7fc00003
 const indices=new Uint32Array(buf,8+36*nv)
 indices.set([7,1,4,1,65537,2])
 const before=buf.slice(0)
 const pages=indexedSpans(buf,{a:[0,3],b:[3,3]})
 assert.equal(new Uint32Array(pages.get('a').vertices.buffer,pages.get('a').vertices.byteOffset,1)[0],0x7fc00003)
 assert.ok(pages.get('a').indices() instanceof Uint16Array)
 assert.ok(pages.get('b').indices() instanceof Uint32Array)
 for(const {min,first,count,indices:read} of pages.values())
   assert.deepEqual(Array.from(read(),n=>n+min),Array.from(indices.slice(first,first+count)))
 assert.deepEqual(buf,before)
 for(const pair of [[-1,3],[0,1],[0,0],[1,6]])assert.throws(()=>indexedSpans(buf,{x:pair}),RangeError)
 indices[1]=nv
 assert.throws(()=>indexedSpans(buf,{x:[0,3]}),RangeError)
})

test('overlapping temporary and live passes release only after use, retry failed loads',async()=>{
 const destroyed=[],loads=[]
 const pool=createResourcePool({load:key=>{
   loads.push(key)
   if(key==='lost')throw Error('lost')
   return {key,byteLength:10}
 },dispose:p=>destroyed.push(p.key)})
 const pages=createPassPages(pool)
 await pages.update(['a','a','b'])
 await assert.rejects(pages.temporary(['c','a'],get=>{
   assert.equal(get('a'),pages.get('a'))
   assert.equal(get('c').key,'c')
   throw Error('draw')
 }),/draw/)
 assert.deepEqual(destroyed,['c'])
 await assert.rejects(pages.update(['a','d','lost']),/lost/)
 assert.equal(pages.get('b').key,'b')
 await pages.update(['b','a'])
 assert.deepEqual(loads,['a','b','c','d','lost'])
 assert.equal(pool.stats().bytes,20)
 await pages.update(['b'])
 pages.close()
 assert.deepEqual(destroyed,['c','d','a','b'])
 assert.equal(pool.stats().bytes,0)
})
test('daylight study fails with missing or changed local evidence',()=>{
 const root=mkdtempSync(join(tmpdir(),'astra-bay-'))
 try{
   const [s]=inspectStudies(root,['pc-daylight'],undefined,{exact:true})
   assert.ok(s.missing.includes(s.candidate))
   assert.equal(s.approved,undefined)
   const fake={...s,entry:'test.html',candidate:'test.html',files:[],views:[],
     fingerprints:{'test.html':s.fingerprints[s.candidate]}}
   writeFileSync(join(root,'test.html'),'wrong')
   assert.equal(inspectStudies(root,[],[fake])[0].changed.length,1)
 }finally{rmSync(root,{recursive:true,force:true})}
})
