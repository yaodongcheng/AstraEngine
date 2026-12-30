import {test} from 'node:test'
import assert from 'node:assert/strict'
import {humanoid} from '../kyoto-actor/humanoid.js'
import {wardrobe} from './wardrobe.js'
import {shopWares} from './wares.js'
const h=humanoid(),kit=wardrobe(h,true,true,true,true,true,true,shopWares)
for(const [item,name] of [['香囊','scentTray'],['草鞋','shoeTray'],['折扇','fanTray']]){
 test(item+' · supported on cabinet across LODs, rigid carry bone',()=>{
  const {base,prop,tool}=kit.exchange(item)
  assert.equal(tool,'crate');assert.equal(prop,name)
  const {lods}=kit.parts.find(p=>p.id===name)
  assert.equal(lods.length,3)
  let count=Infinity
  for(const {v,i} of lods){
   let bottom=Infinity,left=0,right=0
   for(let j=0;j<v.length;j+=18){
    assert.equal(v[j+9],h.index.ik_hand_gun)
    assert.equal(v[j+11],0)
    assert(Math.abs(v[j+1]-.37)<.165)
    assert(Math.abs(v[j])<.22)
    assert(v[j+2]<1.18)
    if(Math.abs(v[j+2]-1.02)<.065&&v[j+1]<.25){
     if(v[j]<-.21)left++
     if(v[j]>.21)right++
    }
    bottom=Math.min(bottom,v[j+2])
   }
   assert(left&&right)
   assert(Math.abs(bottom+base-1.02)<1e-6)
   assert(i.length<count);count=i.length
  }
 })
 test(item+' · only one owner keeps the tray on a handover',()=>{
  for(const holder of ['give','desk','receive']){
   const suits=[true,false].map(giver=>kit.dress({uid:'K7',id:7,age:47,rank:1,sex:'男',role:'行商',exchange:{holder,item,giver}}))
   assert(suits.every(s=>s.exchangeProp===name&&s.exchangeTool==='crate'))
   assert.deepEqual(suits.map(s=>s.items.includes(name)),[holder!=='receive',holder==='receive'])
  }
 })
}
test('unrelated parcel routes and earlier wardrobe use original mesh',()=>{
 const old=wardrobe(h)
 assert.equal(old.exchange('香囊').prop,'parcel')
 assert.equal(kit.exchange('木勺').prop,'parcel')
 assert.equal(kit.exchange('青菜').prop,'greens')
 assert.equal(kit.exchange('白米').prop,'sack')
})
