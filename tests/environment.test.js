import test from 'node:test'
import assert from 'node:assert/strict'
import {createEnvironmentMesh,sunShadowMatrix,surfaces} from '@astra/engine/environment'
import {ship,hall} from '../examples/environment/craft.js'

const rgb=[.12,.35,.46]
test('indexed ground and cutout layers survive buffer growth and snapshots',()=>{
  const mesh=createEnvironmentMesh()
  mesh.quad([0,0,0],[1,0,0],[1,1,0],[0,1,0],rgb,surfaces.foliage,2)
  const first=mesh.finish()
  for(let i=0;i<101;i++)mesh.box([i,0,0],[1,.25,1],rgb,surfaces.timber,Math.PI/4)
  const result=mesh.finish()
  assert.equal(first.vertices.length,40)
  assert.deepEqual([...first.indices],[0,1,2,0,2,3])
  assert.deepEqual(result.vertices.slice(0,40),first.vertices)
  for(let i=0;i<4;i++)assert.deepEqual([...first.vertices.slice(i*10+8,i*10+10)],[7,2])
  assert.equal(result.indices.length,6+36*101)
  assert.ok(result.indices.every(i=>i<result.vertices.length/10))
})
test('tapered rods have nondegenerate caps and sides in axial and oblique orientations',()=>{
  for(const end of [[0,0,2],[3,0,0],[2,-1,1]])for(const radius of [0,.2]){
    const m=createEnvironmentMesh()
    m.rod([0,0,0],end,.23,radius,rgb,0,7)
    const {indices,vertices}=m.finish()
    assert.equal(indices.length,(radius?12:6)*7)
    for(let i=0;i<indices.length;i+=3){
      const [a,b,c]=indices.slice(i,i+3).map(x=>x*10)
      const edge=j=>[0,1,2].map(k=>vertices[j+k]-vertices[a+k])
      const [x,y,z]=edge(b),[u,v,w]=edge(c)
      assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-7)
    }
  }
})
test('directional shadow volume centers the focus and places sunward points nearer',()=>{
  const center=[14,23,-7]
  for(const sun of [[0,0,1],[0,0,-1],[1,0,0],new Int32Array([2,3,1])]){
    const m=sunShadowMatrix(sun,center,12)
    const transform=p=>[0,1,2].map(i=>p.reduce((a,x,j)=>a+x*m[j*4+i],m[12+i]))
    assert.ok(Math.hypot(...transform(center))<1e-8)
    const [x,y,z]=transform(center.map((v,i)=>v+sun[i]))
    assert.ok(Math.hypot(x,y)<1e-8 && z<0)
  }
})
test('invalid material, geometry, indices and sun are rejected',()=>{
  const m=createEnvironmentMesh()
  for(const fn of [()=>m.box([0,0,0],[0,2,1],rgb),()=>m.vertex([0,0,0],rgb,19),
    ()=>m.rod(rgb,rgb,1,1,rgb),()=>m.triangle(0,0,0),
    ()=>sunShadowMatrix([0,0,0],rgb,2),()=>sunShadowMatrix(rgb,rgb,-1)])assert.throws(fn,RangeError)
  m.vertex([Infinity,0,0],rgb)
  assert.throws(m.finish,RangeError)
})
test('deck and interior use the same mesh layout with water and local emitters',()=>{
  const deck=ship(),room=hall()
  const materials=s=>new Set(s.mesh.finish().vertices.filter((_,i)=>i%10===8))
  assert.ok(materials(deck).has(surfaces.water))
  assert.ok(materials(room).has(surfaces.flame))
  assert.equal(room.lights.length,3)
  assert.deepEqual(deck.mesh.finish(),ship().mesh.finish())
})
