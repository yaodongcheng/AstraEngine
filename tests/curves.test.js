import test from 'node:test'
import assert from 'node:assert/strict'
import {compileCurve} from '@astra/engine/curves'

test('right-continuous steps, linear ramps and detached key data',()=>{
  const keys=[[0,-2],[.25,2],[1,0]]
  const linear=compileCurve({keys}),step=compileCurve({mode:'step',keys})
  keys[1][1]=99
  assert.equal(linear(-1),-2)
  assert.equal(linear(.125),0)
  assert.equal(step(.2499),-2)
  assert.equal(step(.25),2)
  assert.equal(step(1),0)
  assert.equal(linear(1.2),0)
  assert.throws(()=>step(NaN))
})
test('smooth keys on uneven intervals stay inside each local range in both directions',()=>{
  const keys=[[0,0],[.015,.52],[.47,1],[.5,1],[.51,.7],[.95,.13],[1,.6]]
  const f=compileCurve({mode:'smooth',keys})
  for(let i=1;i<keys.length;i++){
    const [a,x]=keys[i-1],[b,y]=keys[i]
    assert.equal(f(a),x);assert.equal(f(b),y)
    let prev=x
    for(let j=1;j<101;j++){
      const v=f(a+(b-a)*j/100)
      assert.ok(v>=Math.min(x,y)-1e-12&&v<=Math.max(x,y)+1e-12)
      assert.ok((v-prev)*(y-x)>=-1e-12)
      prev=v
    }
  }
})
test('invalid edits fail at compile time',()=>{
  const keys=[[0,0],[1,1]]
  for(const invalid of [null,{}, {mode:'spline',keys},{key:keys,keys},{keys:keys.slice(1)},
    {keys:[[0,1],[.9,1]]},{keys:[[0,1],[.4,2],[.4,1],[1,1]]},{keys:[[0,Infinity],[1,0]]},
    {keys:[[0,0],[.9,2],[.5,0],[1,0]]},{keys:[[0,0],[1,0,0]]}])
    assert.throws(()=>compileCurve(invalid))
})
