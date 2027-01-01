import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {streetFaceTier,streetShadowReach} from '../tools/kyoto-actor/shijo-lod.js'
import {shijoWorn} from '../tools/kyoto-actor/shijo-roster.js'
import {detailLevel} from '../src/detail.js'

test('Projected faces retain the finer level across both return bands',()=>{
 let level=0
 const choose=x=>level=streetFaceTier(detailLevel,x,level)
 assert.deepEqual([10,25,23,19,24,65,60,54,53,22,20].map(choose),[0,1,1,0,0,2,2,2,1,1,0])
 assert.equal(streetFaceTier(detailLevel,5,0,true),2)
})

function scene(split=false){
 const calls=[],slots=[],pointers=[]
 const gl=new Proxy({drawingBufferWidth:1000,drawingBufferHeight:640,
  bufferData:(target,data)=>{slots.length=0;slots.push(...data)},
  vertexAttribIPointer:(attr,n,type,stride,offset)=>pointers.push(offset/4),
  drawElementsInstanced:(type,n,format,offset,instances)=>calls.push([n,offset,instances])
 },{get:(t,k)=>t[k]??(()=>{})})
 const file=new URL('../tools/kyoto-actor/street-render.js',import.meta.url)
 const eye=[0,0,1.5]
 const batch=runInNewContext(readFileSync(file,'utf8')+'\nstreetBatch',
  {gl,performance,eye,streetFaceTier,streetShadowReach,detailLevel,shijoWorn,hypot:Math.hypot,cos:Math.cos,sin:Math.sin,
   faceDetail:()=>0,focal:36,visible:(fr,box)=>Array.isArray(fr)?box.center[0]<=3:fr,packAffine(){},bind(){}})
 const skin={model:0,count:30,ranges:[{count:3,offset:0},{count:12,offset:6},{count:30,offset:30}]}
 const teeth={model:0,count:9,ranges:[{count:0,offset:0},{count:3,offset:0},{count:9,offset:6}]}
 const hat={wear:[0,'a'],count:9}
 if(split)Object.assign(hat,{part:6,bodyLod:true,ranges:skin.ranges,count:skin.count})
 const stats={draws:0,triangles:0}
 const actor={x:12,y:0,z:0,angle:0,scale:1,kind:0,faceId:0,gear:['a','b','c','d'],suit:[1,1,1],
  coat:[1,1,1,0],trousers:[1,1,1,0]}
 const sim={actors:[actor],clock:0,camera:'street'}
 const b=batch({n:1,sample:()=>new Float32Array(16)},[skin,teeth,hat],stats,0,()=>{},null,[0,0,0])
 return {b,sim,skin,teeth,hat,calls,actor,stats,slots,pointers}
}

test('Main and shadow share the real index range. Switching clothing invalidates the cache',()=>{
 const {b,sim,skin,teeth,hat,calls,actor,stats}=scene()
 b.prepare(sim,true)
 assert.equal(b.active(hat,'pass'),true)
 b.draw(skin,'pass');b.draw(skin,'depth');b.draw(teeth,'depth')
 assert.deepEqual(calls,[[3,0,1],[3,0,1]])
 assert.equal(stats.faceDrawn,2)
 assert.equal(stats.faceFull,23)
 actor.gear[0]='e'
 actor.x=5
 b.prepare(sim,true)
 assert.equal(b.active(hat,'pass'),false)
 b.draw(skin,'pass')
 assert.deepEqual(calls.at(-1),[12,6,1])
 actor.gear[0]='a'
 actor.x=14
 sim.camera='portrait'
 b.prepare(sim,true)
 assert.equal(b.active(hat,'pass'),true)
 b.draw(skin,'pass')
 assert.deepEqual(calls.at(-1),[30,30,1])
})

test('Nearest shared instance wins even if a farther instance is submitted last',()=>{
 const {b,sim,skin,calls,actor}=scene()
 sim.actors.unshift({...actor,x:2})
 b.prepare(sim,true)
 b.draw(skin,'depth')
 assert.deepEqual(calls,[[30,30,2]])
 sim.actors.shift()
 b.prepare(sim,false)
 assert.equal(b.active(skin,'pass'),false)
 b.draw(skin,'depth')
 assert.deepEqual(calls.at(-1),[3,0,1])
})

test('A conversation keeps background shadow casters at distance LOD',()=>{
 const {b,sim,actor,stats}=scene()
 sim.camera='pair'
 sim.actors.push({...actor,faceId:1,x:2})
 b.prepare(sim,true)
 assert.deepEqual([...stats.tiers],[1,0,1])
})

test('Shared equipment uses independent instance lists per range in scene and shadow',()=>{
 const {b,sim,hat,calls,actor,stats,slots,pointers}=scene(true)
 sim.actors.push(...[2,6,15,32].map(x=>({...actor,x})))
 b.prepare(sim,true)
 b.draw(hat,'pass');b.draw(hat,'depth')
 assert.deepEqual(calls,[[3,0,3],[12,6,1],[30,30,1],[3,0,2],[12,6,1],[30,30,1]])
 assert.deepEqual(pointers.map((p,i)=>slots.slice(p,p+calls[i][2])),[[0,3,4],[2],[1],[0,3],[2],[1]])
 assert.deepEqual([stats.bodyExtra,stats.bodyFull,stats.bodyDrawn,stats.sceneTriangles],[4,90,33,17])
 assert.deepEqual([...stats.savedByGroup],[57,0,0,0])
 assert.equal(stats.faceDrawn,0)
 sim.actors[1].gear=['e','b','c','d']
 b.prepare(sim,false)
 assert.equal(b.active(hat,'pass'),false)
 b.draw(hat,'depth')
 assert.deepEqual(calls.slice(-2),[[3,0,2],[12,6,1]])
 assert.equal(stats.bodyExtra,1)
})

test('An unchanged middle range shares the full batch, including wardrobe inspections',()=>{
 const {b,sim,hat,actor,calls,stats}=scene(true)
 hat.ranges[1]=hat.ranges[2]
 actor.x=5
 sim.actors.push({...actor,x:2})
 b.prepare(sim,true)
 b.draw(hat,'pass')
 assert.deepEqual(calls,[[30,30,2]])
 actor.x=18
 sim.camera='wardrobe'
 b.prepare(sim,true)
 b.draw(hat,'depth')
 assert.deepEqual(calls.at(-1),[30,30,2])
 assert.equal(stats.bodyExtra,0)
 assert.equal(stats.bodyFull,stats.bodyDrawn)
})

test('Outfits reach full detail before faces and keep their own return bands',()=>{
 const {b,sim,hat,skin,actor,calls}=scene(true)
 for(const pixels of [15,22,42,36,32,19,16]){
  actor.x=200/pixels
  b.prepare(sim,true)
  b.draw(hat,'pass')
  b.draw(skin,'pass')
 }
 assert.deepEqual(calls.map(x=>x[0]),[3,3, 12,3, 30,12, 30,12, 12,12, 12,3, 3,3])
})

test('A shadow must reach all receiver planes at a common ray distance',()=>{
 const fr=[[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1]]
 assert(streetShadowReach(fr,[8,0,0],1,[1,0,1]))
 assert(!streetShadowReach(fr,[8,0,0],1,[-1,0,1]))
 assert(!streetShadowReach(fr,[8,0,0],1,[0,1,1]))
 assert(!streetShadowReach(fr,[8,0,0],1,[1,1,1]))
 assert(streetShadowReach(fr,[2.1,0,0],1,[0,1,1]))
})

test('Reflections select their own indices and preserve review detail',()=>{
 const {b,sim,actor,skin,hat,teeth,calls}=scene(true)
 actor.x=3
 const views={scale:1/3,mask:{intersects:()=>true}}
 b.prepare(sim,true,null,views)
 for(const pass of ['pass','mirror','depth'])for(const m of [skin,hat,teeth])b.draw(m,pass)
 assert.deepEqual(calls.map(c=>c[0]),[30,30,9,3,12,30,30,9])
 sim.camera='pair'
 b.prepare(sim,true,null,views)
 b.draw(skin,'mirror')
 assert.equal(calls.at(-1)[0],30)
})

test('An invisible, non-casting actor still exits the high detail band',()=>{
 const {b,sim,actor,skin,calls}=scene(true)
 const fr=[[-1,0,0,3]],views={mf:fr,scale:1/3,sun:[-1,0,1],mask:{intersects:()=>true}}
 actor.x=2
 b.prepare(sim,fr,null,views)
 actor.x=15
 b.prepare(sim,fr,null,views)
 assert.equal(actor.paletteSlot,-1)
 actor.x=200/60
 b.prepare(sim,true,null,views)
 b.draw(skin,'pass')
 assert.equal(calls.at(-1)[0],12)
})

test('Water lists and off-screen shadows share a palette without changing simulation',()=>{
 const {b,sim,hat,actor,calls,stats,pointers,slots}=scene(true)
 const fr=[[-1,0,0,3]],views={mf:fr,scale:1/3,sun:[-1,0,1],mask:{intersects:p=>p.center[0]<2}}
 sim.actors.push({...actor,x:1},{...actor,x:3})
 b.prepare(sim,fr,null,views)
 assert.deepEqual([stats.logic,stats.visible,stats.reflected,stats.casters,stats.submitted],[3,2,1,2,2])
 assert.equal(actor.paletteSlot,-1)
 b.draw(hat,'pass');b.draw(hat,'mirror');b.draw(hat,'depth')
 assert.deepEqual(pointers.map((p,i)=>slots.slice(p,p+calls[i][2])),[[0,1],[0],[0,1]])
 assert.equal(stats.mirrorTriangles,10)
 views.sun=[1,0,1]
 views.mask.intersects=()=>false
 b.prepare(sim,fr,null,views)
 assert.equal(stats.casters,3)
 assert.equal(b.active(hat,'mirror'),false)
 views.sun=[-1,0,1]
 views.mf=[[1,0,0,-8]]
 b.prepare(sim,fr,null,views)
 assert.equal(stats.casters,3)
 sim.camera='wardrobe'
 b.prepare(sim,fr,null,views)
 assert.equal(stats.reflected,stats.visible)
})
