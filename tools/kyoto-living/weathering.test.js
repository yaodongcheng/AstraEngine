import assert from 'node:assert/strict'
import {test} from 'node:test'
import {dampen,muddyStep,packWeathering,weatheringGLSL} from './weathering.js'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const local=createRequire(import.meta.url)
function expose(a,s,rain=true,hz=60){
 for(let i=0;i<s*hz;i++)dampen(a,1/hz,rain)
 return a
}
test('weather history respects real shelter, not a roof reservation en route',()=>{
 const wet=expose({shelter:{},speed:1},12)
 const dry=expose({shelter:{},underCover:true},12)
 const paper=expose({parasol:{open:1}},12)
 const b=expose({inside:{},speed:1},12)
 assert(wet.wetCoat>.84&&wet.wetHem>.50)
 assert.equal(dry.wetCoat,0);assert.equal(b.wetHem,0)
 assert(paper.wetCoat<.05&&paper.wetHem>.26)
 const old=wet.wetCoat
 wet.underCover=true;expose(wet,1)
 assert(wet.wetCoat<old&&wet.wetCoat>old*.94)
 expose(wet,140,false)
 assert(wet.wetCoat<.021)
})
test('stationary owner stays dry inside and gets wet outside the shop',()=>{
 const a={x:-7,y:21,biz:{x:-7,y:18,c:0,v:1,s:1},rank:0}
 expose(a,12);assert.equal(a.wetCoat,0)
 a.x-=7;expose(a,12);assert(a.wetCoat>.8)
})
test('coarse offscreen time steps and save/resume keep the same water history',()=>{
 for(const hz of [3,5,8,12,24]){
  const a=expose({speed:1.2},8,true,hz),b=expose({speed:1.2},8)
  for(const v of [a,b])assert(muddyStep(v,.02,9,-4))
  const c=expose(JSON.parse(JSON.stringify(a)),17,false,hz)
  expose(b,17,false)
  for(const k of ['wetCoat','wetHem','mudHem'])assert(Math.abs(c[k]-b[k])<1e-12,k)
 }
})
test('standing, ice-level dry ground, indoor and bridge contacts cannot dirty a hem',()=>{
 const v={speed:1.6}
 for(const args of [[v,.016,9,.21],[v,.016,2,-4],[v,0,10,-4],[{...v,inside:{}},.015,9,-4],[{speed:0},.015,9,-4]])assert(!muddyStep(...args))
 assert(!('wetHem' in v))
 for(let i=0;i<22000;i++)muddyStep(v,.025,10,-4)
 assert(v.wetHem<=1&&v.wetHem>.99&&v.mudHem<=1&&v.mudHem>.99)
 assert.equal(v.wetCoat,undefined)
})
test('24-bit weather value keeps portrait number and three independent 7-bit channels',()=>{
 for(let i=0;i<256;i++){
  const a=i%128,b=(i*83)%128,c=(255-i)%128
  for(let f=0;f<8;f++){
   const code=Math.fround(packWeathering(f,{wetCoat:a/127,wetHem:b/127,mudHem:c/127}))
   assert.deepEqual([code&7,code>>3&127,code>>10&127,code>>17&127],[f,a,b,c])
  }
 }
 assert.equal(Math.fround(packWeathering(7,{wetCoat:1,wetHem:1,mudHem:1})),16777215)
 assert.equal(packWeathering(7,{wetCoat:NaN,mudHem:-1}),7)
})
test('both original and woven materials share the wet treatment and keep the cornea',()=>{
 const text=readFileSync(new URL('../kyoto-actor/render.js',import.meta.url),'utf8')
 const source=text.slice(text.indexOf('in vec3 P,N,dyed;'),text.indexOf('`),depth=program'))
 const light=local('./complexion.cjs')(local('./material.cjs')(source))
 for(const shader of [light,local('./wardrobe-material.cjs')(light,2)]){
  const splash=weatheringGLSL(shader,true)
  assert.match(splash,/in vec2 bindXY;/)
  assert.match(splash,/clothFibre=\(part==1\|\|part==2\|\|part==6\|\|/)
  assert.doesNotMatch(splash,/float spatter=/)
  const code=weatheringGLSL(shader)
  assert.match(code,/in vec4 soak;/);assert.match(code,/waterFilm/);assert.match(code,/cornea/)
 }
})
