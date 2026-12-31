import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCloth} from '@astra/engine/cloth'

const strip={limits:[0,2,2],links:[[0,1,1,0],[1,2,1,0],[0,2,2,.001]]}
const at=x=>[x,0,0, x+1,0,0, x+2,0,0]
test('moving seam, gravity, bend and stretch with small substeps',()=>{
  const c=createCloth(strip)
  c.reset(at(0))
  let p
  for(let i=1;i<=240;i++){
    const x=Math.min(i/60,1)
    p=c.step(1/60,at(x))
    assert.deepEqual([...p.slice(0,3)],[x,0,0])
    assert.ok(Math.abs(Math.hypot(p[3]-x,p[4],p[5])-1)<.01)
    assert.ok(Math.hypot(p[6]-x-2,p[7],p[8])<=2.000001)
  }
  assert.ok(p[8]<-1)
})
test('30 and 120 Hz linear animation agree, pause and discontinuity do not launch particles',()=>{
  function run(fps){
    const c=createCloth({...strip,follow:45})
    let p=c.reset(at(0))
    for(let i=1;i<=fps;i++)p=c.step(1/fps,at(i/fps))
    const saved=p.slice()
    assert.deepEqual(c.step(0,at(4)),saved)
    assert.deepEqual([...c.step(.5,at(40))],at(40))
    assert.deepEqual([...c.reset(at(0))],at(0))
    return saved
  }
  const a=run(30),b=run(120)
  assert.ok(a.every((v,i)=>Math.abs(v-b[i])<1e-8))
})
test('moving capsule, sphere, on-axis projection, and incompatible limits',()=>{
  const c=createCloth({limits:[0,1,.05],gravity:[0,0,0]})
  const p=[0,1,0,0,1,0,0,1,0]
  for(const y of [2,0]){
    const cap=[0,0,0,0,y,0,.2]
    if(!y)cap[1]=cap[4]=1
    c.reset(p,cap)
    const r=c.step(1/120,p,cap)
    assert.deepEqual([...r.slice(0,3)],p.slice(0,3))
    assert.ok(Math.abs(Math.hypot(r[3],r[4]-1,r[5])-.2)<1e-7)
    assert.ok(Math.abs(Math.hypot(r[6],r[7]-1,r[8])-.05)<1e-7)
    cap[0]=cap[3]=.1
    assert.ok(c.step(1/30,p,cap).every(Number.isFinite))
  }
})
test('reject invalid input, including degenerate link indices',()=>{
  assert.throws(()=>createCloth({...strip,links:[[0,3,1,0]]}),RangeError)
  assert.throws(()=>createCloth({limits:[-1]}),RangeError)
  const c=createCloth(strip)
  assert.throws(()=>c.step(-1,at(0)),RangeError)
  assert.throws(()=>c.step(.02,at(NaN)),RangeError)
  assert.throws(()=>c.step(.02,at(0),[1]),RangeError)
})
