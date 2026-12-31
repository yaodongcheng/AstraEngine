import test from 'node:test'
import assert from 'node:assert/strict'
import {smoothRoute} from '@astra/engine/navigation'

test('continuous open route retains original timing and endpoints',()=>{
  const p=[[0,0],[1,1],[2,1],[3,2],[4,2]]
  assert.deepEqual(smoothRoute(p,()=>true),[[0,0],[1,.5],[2,1],[3,1.5],[4,2]])
  assert.deepEqual(p[1],[1,1])
  assert.deepEqual(smoothRoute([],()=>true),[])
  assert.throws(()=>smoothRoute([[NaN,1]],()=>true))
})
test('both sides of a rounded corner respect host clearance and event anchors',()=>{
  const p=[[0,0],[0,1],[1,2],[2,2],[3,2],[4,1],[4,0]]
  const safe=(a,b,i)=>(i!==3||b[1]===2)&&!(Math.min(a[0],b[0])<2.5&&Math.max(a[0],b[0])>1.5&&Math.min(a[1],b[1])<1.45)
  const q=smoothRoute(p,safe)
  assert.equal(q[3][1],2)
  q.slice(1).forEach((b,i)=>assert.ok(safe(q[i],b,i+1)))
  assert.deepEqual(smoothRoute(p,()=>false),p)
})
