import {test} from 'node:test'
import assert from 'node:assert/strict'
import {relatedResidents,encounterLabel} from './visitors.js'
test('settled item and direction take priority over a standing relationship',()=>{
 const a={uid:'a',name:'甲',rank:1,relation:'b'},b={uid:'b',name:'乙'},c={uid:'c',name:'丙'}
 const sim={byId:new Map([a,b,c].map(a=>[a.uid,a])),social:()=>({peer:b,kind:'熟人'}),
  contacts:()=>[{uid:'b',kind:'收货方',item:'白米',count:2},{uid:'gone',kind:'熟人'}]}
 a.biz={owner:c}
 const r=relatedResidents(sim,a)
 assert.deepEqual(r.map(x=>x.uid),['b','c'])
 assert.equal(encounterLabel(r[0]),'收货方 · 乙　白米　往来 2 次')
 assert.equal(encounterLabel(r[1]),'所属店主 · 丙')
 sim.byId.set('a',{...a})
 assert.deepEqual(relatedResidents(sim,a),[])
})
test('a shop with an open order has no delivery yet',()=>{
 const a={uid:'owner',transaction:'送货',destination:{id:'work'},relation:'owner'}
 const sim={byId:new Map([['owner',a]]),contacts:()=>[]}
 assert.deepEqual(relatedResidents(sim,a),[])
})
