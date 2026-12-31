import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createWindField} from '@astra/engine/wind'
import {createCloth,clothGrid} from '@astra/engine/cloth'

const box={min:[-2,-2,0],max:[2,2,4]}
test('still air, shelter, roof clearance, crosswind, wake, reversed direction',()=>{
  const f=createWindField({velocity:[4,0,0],obstacles:[box]})
  assert.deepEqual(f.sample(0,[-4,0,1]),[4,0,0])
  assert.deepEqual(f.sample(1,[0,0,1]),[0,0,0])
  assert.deepEqual(f.sample(0,[3,3,1]),[4,0,0])
  assert.deepEqual(f.sample(0,[3,0,5]),[4,0,0])
  assert.ok(f.exposure([3,0,1])<f.exposure([6,0,1]))
  assert.equal(f.exposure([12,0,1]),1)
  assert.equal(createWindField({velocity:[-4,0,0],obstacles:[box]}).exposure([-3,0,1]),f.exposure([3,0,1]))
  assert.deepEqual(createWindField({velocity:[0,0,0],gust:1}).sample(9,[3,1,1]),[0,0,0])
})
test('Y-up gusts travel downstream and cached exposure is equivalent',()=>{
  const f=createWindField({up:1,velocity:[0,0,-4],gust:.7,period:4,wavelength:16,obstacles:[box]})
  const p=[3,1,0],q=[3,1,-4],out=new Float64Array(3)
  assert.deepEqual(f.sample(0,p),f.sample(1,q))
  assert.notEqual(f.sample(1,p)[2],f.sample(1,q)[2])
  assert.deepEqual([...f.sample(1,q,out,f.exposure(q))],f.sample(1,q))
  assert.throws(()=>createWindField({velocity:[0,0,1]}))
  assert.throws(()=>f.sample(NaN,p))
  assert.throws(()=>createWindField({velocity:[0,1,0],obstacles:[{min:[0,0,0],max:[0,0,1]}]}))
})
const rest=[-.3,0,1,0,0,1,.3,0,1,-.3,0,.7,0,0,.7,.3,0,.7,-.3,0,.4,0,0,.4,.3,0,.4]
function cape(flow,fps=60,airDrag=1,motion=0){
  const c=createCloth({...clothGrid(rest,3),limits:[0,0,0,.3,.3,.3,.6,.6,.6],airDrag,follow:18,drag:4})
  c.reset(rest)
  let p
  for(let i=1;i<=fps;i++){
    const goal=rest.map((v,k)=>k%3===1?v+i*motion/fps:v)
    p=c.step(1/fps,goal,[],flow)
    assert.deepEqual([...p.slice(0,9)],goal.slice(0,9))
    assert.ok(p.every(Number.isFinite))
  }
  return p[22]-motion
}
test('two-sided pressure on a shoulder-pinned cape, motion relative to still air and frame subdivision',()=>{
  const normal=cape([0,4,0])
  assert.ok(normal>.13)
  assert.ok(Math.abs(normal+cape([0,-4,0]))<1e-9)
  assert.ok(Math.abs(normal-cape([0,4,0],30))<1e-8)
  assert.equal(cape([0,4,0],60,0),0)
  assert.ok(cape([0,0,0],60,1,2)<cape([0,2,0],60,1,2))
  assert.ok(Math.abs(cape([0,100,0]))<=.6)
})
test('grid wraps both sides, rejects incomplete rows, invalid airflow and topology',()=>{
  const grid=clothGrid(new Float32Array(30),5,{wrap:true})
  assert.equal(grid.triangles.length,30)
  assert.ok(grid.links.some(([i,j])=>i===0&&j===4))
  assert.throws(()=>clothGrid(rest,4))
  assert.throws(()=>createCloth({limits:[1],triangles:[0,0,1]}))
  assert.throws(()=>createCloth({limits:[1],airDrag:1}).step(.01,[0,0,0],[],[1,NaN,0]))
})
