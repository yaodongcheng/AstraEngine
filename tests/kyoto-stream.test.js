import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'

const require=createRequire(import.meta.url)
const local=f=>readFileSync(new URL('../tools/kyoto-soil/'+f,import.meta.url),'utf8').replaceAll('\r','')

// Assemble the production ground module without the restricted city assets.
function assemble(){
 let src=local('tiles.js').replaceAll('export function','function')+'\n'+local('relief.glsl')+
  '\nsilhouettes.push([obj,base,pickRange(p)])\n'
 const change=(a,b)=>{src=src.replace(a,()=>b)}
 const before=(a,b)=>change(a,b+'\n'+a)
 const ctx={local,change,before,text:()=>src}
 const load=name=>require('../tools/kyoto-soil/'+name+'.cjs')(ctx)
 before('function soilChunk(i,j,network,bed){',local('strand.js').replace('export function','function'))
 before(' const nv=v.length/9,ni=idx.length',' const shore=shoreLitter(X,Y,bed,add,idx)\n rocks+=shore.stones')
 change('return {data,ni,ridge,leaves,rocks}', 'return {data,ni,ridge,leaves,rocks,blades:shore.blades,shingle:shore.stones}')
 load('traffic');load('cart');load('stream')
 const i=src.indexOf('// Two R12')
 assert.ok(i>0)
 return {ground:Function(src.slice(0,i)+';return {soilChunk,roadNetwork}')(),
         mirror:src.slice(src.lastIndexOf('let r=pickRange(p)'),src.lastIndexOf('silhouettes.push('))}
}
const {ground,mirror}=assemble()
const bed={blocked:()=>false,bank:()=>19,height:()=>.06,wetAt:()=>0}
const axis=[10,[[181,260],[241,260]]]
const network=ground.roadNetwork({roads:[axis,[6,[[211,290],[211,230]]]],alleys:[],shopdoors:[]})
function sample(x,y){
 const q=[]
 network.profile(x,y,network.bins.get(Math.floor(x/4)+4096*Math.floor(y/4)),q)
 return q
}
test('moist shoulders respect the street centre, corners and intersections',()=>{
 assert.equal(sample(0,0)[7],0)
 assert.equal(sample(0,4.5)[7],0)
 assert.equal(sample(2.5,0)[7],0)
 assert.ok(sample(-10,4.5)[7]>.95)
})
test('mesh bounds cover every vertex after adding curved blades and debris',()=>{
 let n=0
 for(let i=-6;i<6;i++){
   const {data,ni,grit}=ground.soilChunk(i,1,network,bed)
   n+=grit.tufts
   assert.deepEqual(grit,ground.soilChunk(i,1,network,bed).grit)
   assert.ok(ni>0&&grit.traces.length===64*64*4)
   const count=new Uint32Array(data,0,2)[0]
   const v=new Float32Array(data,8,count*9)
   const {center,half}=grit.box
   for(let j=0;j<v.length;j+=9)for(let k=0;k<3;k++){
     assert.ok(Math.abs(v[j+k]-center[k])<=half[k])
   }
   assert.ok(new Uint32Array(data,8+count*36,ni).every(j=>j<count))
 }
 assert.ok(n>0)
 assert.equal(ground.soilChunk(3,1,network,{...bed,blocked:()=>true}).grit.tufts,0)
})
test('reflections keep near geometry, open water and non-shop models intact',()=>{
 assert.match(mirror,/mask\.river/)
 const choose=Function('obj','mask','meta','pickRange','p','eye','hypot',mirror+';return r')
 const check=(k,x,river=false)=>choose({k,radius:8,center:[x,0,0]},{river},
   {catalog:{models:{D:[{ranges:['distant']}]}}},()=>'original',{},[0,0,0],Math.hypot)
 assert.equal(check('c',152),'original')
 assert.equal(check('c',153),'distant')
 assert.equal(check('m',250),'distant')
 assert.equal(check('m',250,true),'original')
 assert.equal(check('tower',250),'original')
})
