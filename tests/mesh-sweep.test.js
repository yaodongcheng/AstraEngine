import test from 'node:test'
import assert from 'node:assert/strict'
import {sweepCylinderPath} from '@astra/engine/mesh-sweep'

const run=(path,faces,r=.25,h=1.5)=>[...sweepCylinderPath(path,r,h,faces)]
const pin=(x,y,z)=>[x,y,z,x,y,z,x,y,z]
const wall=[0,-3,-1,0,3,-1,0,0,4]

test('swept cylinder intercepts an upright wall between clear endpoints',()=>{
  const a=[-1,0,0],b=[1,0,0]
  assert.deepEqual(run([a],wall),[-1])
  assert.deepEqual(run([b],wall),[-1])
  assert.deepEqual(run([a,b,b,a],wall),[0,-1,0])
  assert.deepEqual(run([a,b],wall.slice(6).concat(wall.slice(3,6),wall.slice(0,3))),[0])
  assert.deepEqual(run([[-.25,0,0]],wall),[0])
  assert.deepEqual(run([[-.2501,0,0]],wall),[-1])
})
test('flat caps, large covering face, edge distance and first source witness',()=>{
  const pos=[[0,0,0]], top=[-4,-3,1.5,4,-3,1.5,0,4,1.5]
  assert.deepEqual(run(pos,top),[0])
  assert.deepEqual(run(pos,top,.4,1.499),[-1])
  assert.deepEqual(run(pos,[...pin(1,1,.3),...pin(.25,0,0),...wall]),[1])
  assert.deepEqual(run(pos,[-1,.25,1,1,.25,1,0,1,1]),[0])
  assert.deepEqual(run(pos,[0,.42,1,.42,0,1,.42,.42,1]),[-1])
  assert.deepEqual(run(pos,[0,.34,1,.34,0,1,.34,.34,1]),[0])
})
test('height and lateral position are evaluated at the same instant',()=>{
  const path=[[0,0,0],[10,0,10]]
  assert.deepEqual(run(path,pin(5,0,3)),[-1])
  assert.deepEqual(run(path,pin(5,0,4.75)),[0])
  assert.deepEqual(run(path,pin(5,0,6.76)),[-1])
  assert.deepEqual(run(path,pin(5,0,6.75)),[0])
  assert.deepEqual(run([[0,0,3],[0,0,-1]],[-1,-1,0,1,-1,0,0,1,0]),[0])
})
test('continuous projection against independent point obstacle intervals',()=>{
  let seed=657
  const n=()=>((seed=seed*16807%2147483647)/2147483647-.5)*4
  const path=Array.from({length:42},()=>[n(),n(),n()])
  for(let i=0;i<200;i++){
    const x=n(),y=n(),z=n()
    const expected=path.slice(1).map(([a,b,c],j)=>{
      const [u,v,w]=path[j],dx=a-u,dy=b-v,dz=c-w
      const ends=[(z-w)/dz,(z-1.5-w)/dz]
      const lo=Math.max(0,Math.min(...ends)),hi=Math.min(1,Math.max(...ends))
      if(hi<lo)return -1
      const t=Math.max(lo,Math.min(hi,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy)))
      return Math.hypot(u+t*dx-x,v+t*dy-y)<=.25?0:-1
    })
    assert.deepEqual(run(path,pin(x,y,z)),expected)
  }
})
test('invalid routes and malformed faces fail even after an earlier collision',()=>{
  const pos=[[0,0,0]]
  for(const args of [[[],wall],[pos,wall,0],[pos,wall,.1,Infinity],[pos,[1,2]],[[[0,0]],wall],[pos,[...wall,...pin(0,0,NaN)]]])
    assert.throws(()=>run(...args),RangeError)
  assert.deepEqual(run(pos,[]),[-1])
})
