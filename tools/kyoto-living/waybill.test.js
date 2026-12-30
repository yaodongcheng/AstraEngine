import {walkingBill} from './waybill.js'
import test from 'node:test'
import assert from 'node:assert/strict'
const road={},shop=(x,y=1,r=road)=>({front:[x,y*4],turnIn:[x,y*8],door:[x,y*7],link:{center:[x,0],r}})
test('parcel direction and distance follow corners, facing, opposite storefront and arrival',()=>{
 const bill=walkingBill(shop(3),shop(66,-1))
 const heading=bill.guide([3,7],-Math.PI/2)
 assert.equal(heading.stage,'出店');assert.equal(heading.arrow,'↑')
 assert.equal(heading.distance,78)
 assert.equal(bill.guide([3,1.7],0).arrow,'→')
 const mid=bill.guide([23,0],0)
 assert.equal(mid.arrow,'↑');assert.equal(mid.stage,'沿街走')
 assert.equal(mid.distance,51)
 assert.equal(bill.guide([66,-2],Math.PI/2).arrow,'↓')
 assert.equal(bill.guide([66,-7.5],0).arrived,true)
 assert.equal(bill.guide([33,17],0).stage,'店门方向')
})
test('an unknown road supplies a bearing, never a route through a building',()=>{
 const bill=walkingBill(shop(6),shop(15,1,{}))
 assert.equal(bill.guide([6,7],0).stage,'店门方向')
 assert.deepEqual(bill.points[0],[15,4])
 assert.equal(bill.guide([15,8],0).arrived,true)
})
