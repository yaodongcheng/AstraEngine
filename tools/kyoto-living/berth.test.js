import test from 'node:test'
import assert from 'node:assert/strict'
import {sleepingRooms} from './berth.js'
const base=()=>({biz:{c:1,v:0},home:[0,0],x:0,y:0,angle:0,width:1,restStyle:'正坐',sleep:0,restPhase:1,restWeight:1,id:2})
test('reserve only an unoccupied level floor with perimeter clearance',()=>{
 const a=base(),world={actors:[a]}
 const flat=()=>0,open=()=>true
 assert.equal(sleepingRooms(world,()=>false,flat).select(a),null)
 assert.equal(sleepingRooms(world,open,(x,y)=>x*.3+y*.1).select(a),null)
 const choose=sleepingRooms(world,open,flat).select
 assert(Number.isFinite(choose(a)))
 world.actors.push({rank:1,biz:a.biz,home:[.5,0]})
 assert.equal(choose(a),null)
})
test('spread before lying, keep both rolls still during sleep, then sit up before stowing',()=>{
 const a=base(),world={actors:[a]}
 const tick=sleepingRooms(world,()=>true,()=>0)
 for(let i=0;i<190;i++){
  tick(a,true,true,false,.05)
  if(Number.isFinite(a.bedAngle))a.angle=a.bedAngle
  if(a.bedRoll<1)assert(!a.lying&&!a.sleep)
 }
 assert.equal(a.sleep,1);assert.equal(a.lying,1);assert.equal(a.bedRoll,1)
 for(let i=0;i<83;i++){
  tick(a,false,false,false,.05)
  if(a.lying)assert.equal(a.bedRoll,1)
 }
 assert(!a.sleep&&!a.lying&&!a.bedding&&!a.bedRoll)
 a.restStyle='盘坐'
 for(let i=0;i<90;i++)tick(a,true,true,false,.1)
 assert(!a.bedding&&!a.lying)
})
