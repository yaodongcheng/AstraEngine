import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pondDistance } from '../tools/kyoto-soil/banks.js'
import { shoreLitter } from '../tools/kyoto-soil/strand.js'

test('Pond distances use the closest boundary in metres, regardless of polygon winding',()=>{
  const a=[[0,0],[8,0],[8,10],[0,10],[0,0]]
  const b=[[12,0],[15,0],[18,4],[12,4]]
  for(const p of [a,a.slice().reverse()]){
    const d=pondDistance([p,b])
    assert.equal(d(3,4),-3)
    assert.equal(Math.abs(d(0,5)),0)
    assert.equal(d(0,-2),2)
    assert.equal(d(11,2),1)
    assert.equal(d(-3,-4),5)
    assert.equal(d(15.5,2),-.8)
    assert.equal(d(200,-50),16)
    for(let x=7;x<=10;x+=.125)assert.equal(d(x,5),x-8)
  }
})

test('A concave shore keeps the inlet dry and the nearby region continuous',()=>{
  const d=pondDistance([[[0,0],[4,0],[4,2],[2,2],[2,4],[0,4]]])
  assert.equal(d(3,3),1)
  assert.equal(d(1,3),-1)
  assert.equal(d(3,1),-1)
  assert.equal(d(1,1),-1)
  for(let t=-18;t<=18;t+=.125)assert.ok(Math.abs(d(1,t+.125)-d(1,t))<=.1250001)
})

function sample(x,y,props){
  const vertices=[],indices=[]
  const bed={height:(u,v)=>.07+.01*u-.02*v,blocked:()=>false,bank:(u,v)=>v,...props}
  const counts=shoreLitter(x,y,bed,(...v)=>vertices.push(v)-1,indices)
  return {vertices,indices,...counts}
}

test('Revisiting the waterline reproduces all curved grass and gravel triangles',()=>{
  const data=sample(0,0)
  assert.deepEqual(data,sample(0,0))
  assert.ok(data.stones>0&&data.blades>0)
  assert.equal(data.indices.length,data.stones*72+data.blades*9)
  assert.equal(data.vertices.length,data.stones*17+data.blades*5)
  assert.ok(data.vertices.every(v=>v.length===9&&v.every(Number.isFinite)&&v[1]>0))
  assert.ok(data.indices.every(i=>i>=0&&i<data.vertices.length))
  for(const props of [{bank:()=>-2},{bank:()=>0},{bank:()=>16},{blocked:()=>true}]){
    assert.equal(sample(-4,0,props).indices.length,0)
  }
})
