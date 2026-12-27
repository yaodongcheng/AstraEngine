import test from 'node:test'
import assert from 'node:assert/strict'
import {createMeshQuery} from '@astra/engine/mesh-query'

function walls(rects){
  const v=[],f=[]
  for(const [y,l,r,b,t] of rects){
    const a=v.length/4
    for(const [x,z] of [[l,b],[r,b],[r,t],[l,t]])v.push(x,y,z,999)
    f.push(a,a+1,a+2,a,a+2,a+3)
  }
  return [v,f]
}

test('mesh segments see above low surfaces and through openings, both directions',()=>{
  const [v,f]=walls([[1,-2,2,0,.8],[2,-2,-.5,0,3],[2,.5,2,0,3],[2,-.5,.5,2,3]])
  const q=createMeshQuery(v,f,{stride:4})
  v.fill(0);f.fill(0)
  assert.equal(q.triangles,8)
  assert.equal(q.cast([0,0,1.6],[0,4,1.6]),null)
  assert.equal(q.cast([0,0,.4],[0,4,.4]).t,.25)
  assert.equal(q.cast([0,0,2.2],[0,4,2.2]).t,.5)
  assert.equal(q.cast([1,3,1],[1,0,1]).t,1/3)
  assert.equal(q.cast([1,0,1],[1,4,1],.45),null)
  assert.equal(q.cast([.5,0,1],[.5,2,1]).t,1)
  assert.equal(q.cast([.5,2,1],[.5,3,1]).t,0)
})

test('nearest hit stays correct across BVH branches, input ranges and filtering',()=>{
  const [v,f]=walls(Array.from({length:70},(_,k)=>[70-k,-1,1,0,2]))
  const q=createMeshQuery(v,f,{stride:4,first:6,count:6*68,include:k=>k<6*63})
  assert.equal(q.triangles,124)
  assert.deepEqual(q.cast([0,0,1],[0,80,1]),{t:.1,offset:6*62})
  assert.equal(q.cast([0,80,1],[0,0,1]).t,11/80)
  assert.equal(q.cast([2,0,1],[2,80,1]),null)
  assert.equal(q.cast([0,0,1],[0,0,1]),null)
  assert.equal(q.cast([0,10,1],[0,10,2]),null)
  assert(q.bytes>0)
})

test('finite inputs, invalid indices, filtered or degenerate triangles',()=>{
  assert.throws(()=>createMeshQuery([],[-1,2,3]),RangeError)
  assert.throws(()=>createMeshQuery([0,0,NaN],[0,0,0]),RangeError)
  assert.throws(()=>createMeshQuery([0,0,0],[0,0]),RangeError)
  const mesh=createMeshQuery([0,0,0],[0,0,0])
  assert.throws(()=>mesh.cast([0,0,0],[0,Infinity,0]),RangeError)
  assert.throws(()=>mesh.cast([0,0,0],[1,1,1],1.1),RangeError)
  assert.equal(mesh.cast([0,0,0],[1,1,1]),null)
  assert.equal(createMeshQuery([],[]).cast([0,0,0],[1,1,1]),null)
})
