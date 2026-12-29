import test from 'node:test'
import assert from 'node:assert/strict'
import {cartSpans,cartLine,cartAtlas} from '../tools/kyoto-soil/axles.js'
import {roadNetwork} from '../tools/kyoto-soil/tiles.js'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'

const street={a:-143,b:-198,width:10,length:632}
test('cart paths keep their individual gauge through bends and survive page regeneration',()=>{
 const spans=cartSpans(street)
 assert.deepEqual(spans,cartSpans(street))
 assert.equal(cartSpans({...street,width:2.3}),undefined)
 const passes=[...new Set(spans.flat())]
 assert.deepEqual([...new Set(passes.map(f=>2*f.g))].sort((a,b)=>a-b),[.85,1.09,1.31,1.61])
 assert.ok(passes.some(f=>Math.abs(f.b-f.a)>1.7))
 assert.ok(spans.some(group=>group.length>=3))
 for(const f of passes)for(let i=0;i<=100;i++){
   const t=f.t+f.L*i/100
   if(t<0||i===100)continue
   assert.ok(spans[Math.floor(t)].includes(f))
   const center=cartLine(f,i/100)
   assert.ok(Math.abs(center)+f.g<street.width/2)
 }
})
test('cart field clears a recycled mip slot, including at negative indices',()=>{
 const log=[],patch=new Uint8Array(16384).fill(7)
 const draw=cartAtlas((x,y,data)=>log.push([x,y,data[0]]))
 const pages=new Map([[-4097,{grit:{traces:patch}}]])
 draw(pages,[0,0]);draw(pages,[0,0]);draw(pages,[32,0]);draw(pages,[0,0])
 assert.deepEqual(log,[[448,448,7],[448,448,0],[448,448,7]])
})
// Exercise the same generated profile used by the standalone page, including
// the prior R15 replacements. No local scene assets are required.
test('road profile breaks up on hard patches, joins across tiles and leaves alleys clear',()=>{
 const require=createRequire(import.meta.url)
 const local=f=>readFileSync(new URL('../tools/kyoto-soil/'+f,import.meta.url),'utf8').replaceAll('\r','')
 let source=roadNetwork.toString().replaceAll('\r','')
 const change=(a,b)=>{source=source.replace(a,()=>b)}
 const before=(a,b)=>change(a,b+'\n'+a)
 const options={local,change,before,text:()=>source}
 // The standalone patch also touches other shaders. Supply their anchors.
 source+='\n'+local('relief.glsl')+'\n'+local('traffic.glsl')
 require('../tools/kyoto-soil/traffic.cjs')(options)
 require('../tools/kyoto-soil/cart.cjs')(options)
 const create=Function(source.split('// Two R12')[0]+';return roadNetwork')()
 const road=create({roads:[[10,[[68,458],[700,458]]]],alleys:[[[68,495],[700,495]]],shopdoors:[]})
 function point(x,y,i=Math.floor(x/4)){
   const s=[]
   road.profile(x,y,road.bins.get(i+4096*Math.floor(y/4))||[],s)
   assert.ok(s.every(Number.isFinite))
   return s
 }
 let bare=0,overlap=0
 for(let i=-320;i<640;i++){
   let peaks=0,high=false
   for(let j=-64;j<=64;j++){
     const x=i/16,y=-198+j/16,s=point(x,y)
     if(i%64===0)assert.deepEqual(s,point(x,y,x/4-1))
     if(s[3]>.25&&!high)peaks++
     high=s[3]>.25
   }
   if(!peaks)bare++
   if(peaks>2)overlap++
   const alley=point(i/16,-235)
   assert.equal(alley[1]+alley[3],0)
 }
 assert.ok(bare>0&&overlap>0)
})
