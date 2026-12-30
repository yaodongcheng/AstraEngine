import {test} from 'node:test'
import assert from 'node:assert/strict'
import {wardrobe} from './wardrobe.js'
import {humanoid} from '../kyoto-actor/humanoid.js'
import {boltLot,boltColors} from './textiles.js'
test('seven tint variants share the original bolt assembly at all three mesh levels',()=>{
 const kit=wardrobe(humanoid(),true,true,true,true,true)
 const {lods}=kit.parts.find(p=>p.id==='bolt')
 for(const {v} of lods){
  const original=v.slice(),variants=new Set()
  for(const item of ['靛布','蓝染布','茜染布','素绢','细绢','细麻布','绢带']){
   assert.equal(kit.exchange(item).prop,'bolt')
   const t=boltColors(v,item)
   assert.equal(t.length,3*v.length/18)
   variants.add(t.join(','))
   for(let k=0;k<v.length;k+=18){
    const rgb=Array.from(t.slice(k/6,k/6+3))
    if(v[k+8]!==30||Math.round(v[k+12]*255)===184)assert.deepEqual(rgb,Array.from(v.slice(k+12,k+15),x=>Math.round(x*255)))
    else if(item==='靛布')assert(rgb[2]>rgb[1]&&rgb[1]>rgb[0])
   }
  }
  assert.equal(variants.size,7)
  assert.deepEqual(v,original)
 }
})
test('handoffs own the current lot, on the way home use the purchased lot',()=>{
 const a={cargo:'靛布',rank:1,carry:true,purchaseItem:'细绢'}
 assert.equal(boltLot(a),'靛布')
 assert.equal(boltLot(a,{item:'茜染布'}),'茜染布')
 assert.equal(boltLot({...a,carry:false}),'细绢')
 assert.equal(boltLot({rank:0,biz:{showItem:()=>'绢带'}}),'绢带')
 assert.equal(boltLot({motion:'整理货物'}),null)
})
