import test from 'node:test'
import assert from 'node:assert/strict'
import {createHeightField} from '@astra/engine/terrain'

test('terrain follows both rendered triangles, including corners and shared edges',()=>{
  const {positions,indices,heightAt}=createHeightField({
    columns:4, rows:3, origin:[-1,-2], spacing:.5, height:(x,y)=>x*y+2*x
  })
  assert.equal(indices.length,36)
  for(let t=0;t<indices.length;t+=3) {
    const [a,b,c]=indices.slice(t,t+3).map(i=>i*3)
    assert.ok((positions[b]-positions[a])*(positions[c+1]-positions[a+1])>
      (positions[b+1]-positions[a+1])*(positions[c]-positions[a]))
    for(const [u,v] of [[0,0],[1,0],[0,1],[.25,.75],[.25,.5]]) {
      const [x,y,z]=[0,1,2].map(k=>positions[a+k]*(1-u-v)+positions[b+k]*u+positions[c+k]*v)
      assert.equal(heightAt(x,y),z)
    }
  }
  for(const [x,y] of [[-1.01,-2],[0,.1],[NaN,-1],[.51,-1]]) assert.equal(heightAt(x,y),undefined)
})

test('terrain uses stored float coordinates even on a translated fractional grid',()=>{
  const {positions,heightAt}=createHeightField({columns:5,rows:7,origin:[1e5,-1e4],
    spacing:.1,height:(x,y)=>x+y})
  for(let i=0;i<positions.length;i+=3)
    assert.equal(heightAt(positions[i],positions[i+1]),positions[i+2])
})

test('terrain rejects invalid dimensions and collapsed or non-finite coordinates',()=>{
  for(const bad of [{rows:1},{columns:2.5},{origin:[0]},{origin:[1e15,1e15]},
    {spacing:0},{origin:null},{height:()=>NaN},{height:()=>null},{height:()=>1e40}])
    assert.throws(()=>createHeightField({columns:2,rows:2,height:()=>0,...bad}), RangeError)
})
