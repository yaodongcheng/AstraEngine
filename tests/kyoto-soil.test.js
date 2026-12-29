import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { roadNetwork, soilChunk, soilStore } from '../tools/kyoto-soil/tiles.js'

const network=roadNetwork({roads:[[8,[[180,260],[300,260]]]],alleys:[],shopdoors:[]})
const bed={height:()=>.2}

function edge({data},x){
  const [n,t]=new Uint32Array(data,0,2)
  const verts=new Float32Array(data,8,9*n)
  assert.ok(verts.every(Number.isFinite))
  assert.equal(data.byteLength,8+36*n+t*4)
  assert.ok(new Uint32Array(data,8+36*n).every(i=>i<n))
  const seam=new Map()
  for(let k=0;k<verts.length;k+=9){
    if(verts[k]===x&&verts[k+8]===3)seam.set(verts[k+1],verts.slice(k+2,k+9))
  }
  return seam
}

test('Kyoto soil repeats after streaming and adjacent raised shoulders agree',()=>{
  const left=soilChunk(0,0,network,bed),right=soilChunk(1,0,network,bed)
  assert.deepEqual(left,soilChunk(0,0,network,bed))
  assert.ok(left.rocks&&left.leaves&&left.ridge)
  const a=edge(left,4),b=edge(right,4)
  let matched=0
  for(const [y,v] of a)if(b.has(y)){assert.deepEqual(v,b.get(y));matched++}
  assert.ok(matched>2)
})

test('No loose debris in river, bridge exclusion, or saturated margin',()=>{
  for(const props of [{height:()=>-.1},{blocked:()=>true},{wetAt:()=>.04}]){
    const tile=soilChunk(0,4,network,{...bed,...props})
    assert.equal(tile.ni,0)
    assert.equal(tile.rocks+tile.leaves,0)
  }
})

test('Page cache balances buffer creation and disposal across revisits and altitude change',()=>{
  let bytes=0
  const stats={},store=soilStore(network,bed,buffer=>{
    let open=true
    bytes+=buffer.byteLength
    return {byteLength:buffer.byteLength,dispose(){assert.ok(open);open=false;bytes-=this.byteLength}}
  },stats)
  const m=stats.soilTiles
  for(let i=0;i<42;i++){
    const pages=store.update([Math.min(i,41-i)*3,1,2])
    assert.equal(m.bytes,bytes)
    assert.equal(pages.size,m.made-m.deleted)
    assert.ok(pages.size<=121)
  }
  assert.ok(m.deleted&&m.bytes)
  store.update([0,0,40])
  assert.equal(m.made,m.deleted)
  assert.equal(bytes,0)
  assert.equal(m.bytes,0)
})

test('A sprint releases every planted contact even if strides are shorter than stance time',()=>{
  const code=readFileSync(new URL('../tools/kyoto-soil/contact.js',import.meta.url),'utf8')
  const stats={},eye=[0,0,1.6],events=[]
  const contact=runInNewContext(code+'\ncontact',{
    Float32Array,Math,eye,stats,air:false,roadOn:true,hypot:Math.hypot,level:0,
    weather:{s:{water:6,ice:0,snow:0}},ground:()=>.1,
    bed:{height:()=>.1,wetAt:()=>.5,blocked:()=>false},
    shoeWater:()=>({hit:x=>events.push(['hit',x]),release:x=>events.push(['lift',x]),advance(){}})
  })
  contact(.016)
  for(let i=0;i<100;i++){eye[0]+=.08;contact(1/60)}
  for(let i=0;i<20;i++)contact(1/60)
  assert.equal(stats.wake.impacts,10)
  assert.equal(stats.wake.lifts,10)
  for(let i=0;i<events.length;i+=2)assert.deepEqual(events[i+1],['lift',events[i][1]])
  eye[0]+=20
  contact(.016)
  assert.equal(events.length,20)
})

test('Packed soil keeps material channels aligned across overlaps and reflected normals',()=>{
  const code=readFileSync(new URL('../tools/kyoto-soil/expand.js',import.meta.url),'utf8')
  const unpack=runInNewContext(code+'\nunpackSoil',{atob,Math,Uint8Array,Float32Array})
  const bytes=Buffer.alloc(2048+4*124**2)
  bytes.set([15,54,88,170,127,128,67,224])
  const [albedo,normal]=unpack(bytes.toString('base64'),7537)
  assert.equal(albedo.length,4*1024**2)
  assert.equal(normal.length,albedo.length)
  for(let i=0;i<albedo.length;i+=4){
    if(albedo[i]!==15||albedo[i+1]!==54||albedo[i+2]!==88||albedo[i+3]!==170||
       normal[i+2]!==67||normal[i+3]!==224||Math.abs(normal[i]-127.5)>.5||
       Math.abs(normal[i+1]-127.5)>.5)assert.fail('bad texel '+i/4)
  }
})
