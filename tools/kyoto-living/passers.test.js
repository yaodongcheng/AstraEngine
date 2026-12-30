import test from 'node:test'
import assert from 'node:assert/strict'
import {streetEncounter} from './passers.js'
import * as nav from '../../src/navigation.js'
import {marketLife} from './district.js'

function district(){
 const names=['米铺','座','大商家','绢铺','纸扇铺','药铺','旅宿','青物']
 const lots=names.map((n,i)=>({x:14*i-4.4,y:-185,c:1,v:0,s:.91,n,type:1,set:1}))
 const sim=marketLife(lots,nav,()=>true,()=>0,()=>false,()=>0)
 sim.reset()
 const anchor=sim.byId.get('R10000'),eye=[anchor.x-1.7,anchor.y,1.61]
 const run=(seconds=1,h=10.4,x=eye)=>{for(let j=0;j<seconds*30;j++)sim.tick(1/30,x,h,false)}
 run(.3)
 const actions=streetEncounter(sim,()=>true)
 const nearest=()=>{
  for(let j=0;j<20;j++){
   const yaw=Math.PI*j/10,a=actions.choose(eye,yaw)
   if(a&&a.path.length)return [a,yaw]
  }
  throw Error('No moving civilian in range')
 }
 return {sim,eye,run,actions,nearest}
}
test('a busy bundle holder finishes the knot before taking questions',()=>{
 const {sim,actions,eye,nearest}=district()
 const [a,yaw]=nearest()
 a.carry=false;a.cargo=null;a.destination=null
 a.journey={site:'街口'}
 for(const phase of ['fasten','unfasten','store']){
  a.pack={item:'细绢',phase}
  assert(!actions.begin(a,eye,yaw))
 }
 a.pack.phase='worn'
 assert(actions.begin(a,eye,yaw))
 assert.match(sim.chat.text,/细绢/)
 actions.end()
})
test('a guard gives the name of the current round and remains on duty',()=>{
 const {sim,actions,eye,nearest}=district()
 const [a,yaw]=nearest()
 a.state='patrol';a.postName='米铺';a.lantern=true
 assert(actions.begin(a,eye,yaw))
 assert.match(sim.chat.text,/值更.*米铺/)
 assert.equal(a.state,'patrol')
 actions.end()
 assert.equal(a.lantern,true)
})
test('a greeting pauses only a real visible resident, uses their contacts and returns to the existing trip',()=>{
 const {sim,run,eye,actions,nearest}=district()
 const [a,yaw]=nearest(),goal=a.path.at(-1),uid=a.uid
 assert(!streetEncounter(sim,()=>false).choose(eye,yaw))
 assert(!actions.begin(a,eye,yaw+Math.PI))
 assert(actions.begin(a,eye,yaw))
 run(.8)
 assert.equal(a.activity,'应答')
 assert.equal(a.speed,0);assert(a.greet>.95);assert(a.speech>0)
 const route=actions.ask('road')
 assert(sim.shops.includes(route))
 assert(sim.chat.text.includes(route.type))
 actions.ask('friend')
 assert(sim.chat.text.length>0)
 assert.deepEqual(a.path.at(-1),goal)
 actions.end()
 const xy=[a.x,a.y];run(.9)
 assert(Math.hypot(a.x-xy[0],a.y-xy[1])>.08)
 const save=sim.snapshot()
 sim.restore(save)
 assert.equal(sim.chat,null);assert.equal(sim.byId.get(uid).visits,1)
})
test('an active conversation breaks on danger, distance, closing and timeout',()=>{
 for(const why of ['distance','night','alarm','timeout']){
  const {sim,run,eye,actions,nearest}=district()
  const [a,yaw]=nearest()
  assert(actions.begin(a,eye,yaw))
  if(why==='alarm')sim.fire=[...eye]
  if(why==='timeout')sim.chat.end=sim.clock+.1
  run(.3,why==='night'?23:10.4,why==='distance'?[10,-240,1.61]:eye)
  assert(!sim.chat,why)
 }
})
test('neighbours exchange remarks only when actually talking in earshot',()=>{
 const {sim,run,actions}=district()
 const a=sim.byId.get('R10001')
 const x=actions.overhear(a)
 assert(x&&x.speaker&&x.text)
 run(7)
 assert.equal(actions.overhear(a),undefined)
})
