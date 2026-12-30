import test from 'node:test'
import assert from 'node:assert/strict'
import * as nav from '../../src/navigation.js'
import {marketLife} from './district.js'

const baseEye=[-19,-198,1.61]
function demo({clear=()=>true,depth=()=>0,well=true,desk=false}={}){
 const entries=['米铺','座','大商家','绢铺','纸扇铺','药铺','旅宿','青物','马店','医师宅','民家 · 井院','']
 const lots=entries.map((n,i)=>({x:i===8?-115:i?-64+17*i:-4.4,y:i===8?-147:-185,c:1,v:0,s:.91,n,type:n?1:3,set:i?[1,8,28,56,60][i%5]:1}))
 if(desk)Object.assign(lots[0],{lamp:[1,2,3],floorZ:.4})
 const world={roads:[[10,[[68,458],[700,458]]],[6,[[0,394],[700,394]]]],
  wells:well?[[198,429]]:[],alleys:[[[198,429],[198,458]]],bridges:[[6,[[710,458],[768,458]]]]}
 return marketLife(lots,nav,clear,()=>0,()=>false,depth,world)
}
function run(sim,sec,h=10.5,wet=false,eye=baseEye){
 for(let j=0;j<Math.round(sec*30);j++)sim.tick(1/30,eye,h,wet)
}
test('only verified businesses have owners. An out-of-street stable is an independent stop',()=>{
 const sim=demo();sim.reset()
 assert.equal(sim.eight.length,8);assert.equal(sim.signs.length,1)
 assert.equal(sim.owners.length,9)
 assert.equal(sim.horse.type,'马店');assert(!sim.eight.includes(sim.horse))
 assert.equal(sim.shops.length,new Set(sim.shops.map(b=>b.owner.uid)).size)
 for(const b of sim.shops){assert.equal(b.owner.biz,b);assert.equal(b.owner.home,b.home);assert.equal(b.owner.uid,b.id)}
 assert.equal(sim.eight[0].owner.age,48);assert.equal(sim.eight[0].owner.face,0)
 assert.equal(sim.actors.filter(a=>a.rank===1&&a.id<20000).length,20)
 assert.equal(sim.actors.filter(a=>a.rank===2&&a.id<20000).length,50)
})
test('matrix counts are exact and static modes never transact',()=>{
 const sim=demo()
 for(const n of [0,1,10,30,50,78,100,150,200]){
  for(const mode of ['still','pose','walk','life']){
   sim.reset(n,mode);run(sim,.3)
   assert.equal(sim.info.logic,n);assert.equal(sim.actors.length,n)
   assert(sim.info.decisions<=6);assert(sim.info.cache<=768)
   if(mode!=='life'){assert.equal(sim.info.sales,0);assert.equal(sim.info.deliveries,0)}
   for(const a of sim.actors)assert([a.x,a.y,a.angle,a.speed,a.strength,a.phase,a.z].every(Number.isFinite))
  }
 }
})
test('player briefly interrupts business, leaves, returns and cannot transact after hours',()=>{
 const sim=demo();sim.reset();run(sim,4)
 const b=sim.eight[0],p=[...b.at(b.entry,3.8),1.61],a=b.owner,activity=a.action
 run(sim,1,11,false,p)
 assert.equal(sim.closest,a);assert(a.greet>.9);assert(a.work<.08);assert.equal(a.action,activity)
 sim.talk=a;a.visits++
 run(sim,1);assert.equal(sim.talk,null);assert(a.greet<.1)
 run(sim,1,11,false,p);assert.equal(sim.closest,a);assert.equal(a.visits,1)
 run(sim,12,23);assert(!a.open);assert.equal(a.activity,'休息');assert(Math.hypot(a.x-a.home[0],a.y-a.home[1])<.25)
 run(sim,12,11);assert(a.open);assert.equal(a.uid,b.id);assert.equal(a.visits,1)
})
test('a visible open host keeps a greeting across a small step, never through a wall or a closure',()=>{
 let wall=false
 const sim=demo({clear:()=>!wall});sim.reset()
 const host=sim.eight[0].owner
 const see=(d,h=10.5)=>{sim.tick(.01,[host.x,host.y-d,1.61],h,false);return sim.closest===host}
 assert(!see(3.27))
 assert(see(3.23))
 sim.talk=host
 assert(see(3.55));assert.equal(sim.talk,host)
 assert(!see(3.61));assert.equal(sim.talk,null)
 assert(!see(3.43));assert(see(3.2))
 wall=true;assert(!see(3.31))
 wall=false;assert(see(3.21));assert(!see(3.32,23))
 assert(see(3.15));sim.trail=host;assert(!see(3.4))
 sim.trail=null;assert(see(3.15))
 sim.fire=[host.x,host.y-2];assert(!see(3.34))
})
test('navigation replans a wall and makes a drier choice on a previously cached clear walk',()=>{
 const wall=(x,y)=>Math.abs(x)>.38||Math.abs(y)>1.1
 const sim=demo({clear:wall});sim.reset(0)
 const path=sim.route({x:-2,y:0},[2,0]);assert(path.length>1);assert.deepEqual(path.at(-1),[2,0])
 const dry=demo({depth:(x,y)=>Math.abs(x)<1&&Math.abs(y)<.5?.06:0});dry.reset(0)
 assert.equal(dry.route({x:-3,y:0},[3,0]).length,1)
 assert.equal(dry.route({x:-3,y:0},[3,0],true).length,2)
 assert.equal(sim.route({x:-2,y:0},[0,0]).length,0)
})
test('companions converse, travel together and keep their identities across a round trip',()=>{
 const sim=demo();sim.reset()
 run(sim,2);assert.equal(sim.info.chatting,2)
 const a=sim.byId.get('R10001'),friend=sim.byId.get(a.relation)
 assert.equal(friend.relation,a.uid)
 run(sim,5);assert(sim.info.paired>=1);assert.equal(a.action,'结伴')
 const state=JSON.parse(JSON.stringify(sim.snapshot()))
 assert.equal(sim.restore(state),10.5)
 const b=sim.byId.get(a.uid)
 for(const key of ['uid','sex','name','role','age','x','y','seq','action','relation'])assert.equal(a[key],b[key])
 assert.deepEqual(a.path,b.path);assert.notEqual(a.path,b.path)
 const lot=sim.eight[0]
 assert.throws(()=>sim.restore({...state,shops:[]}))
 assert.equal(sim.eight[0],lot)
})
test('camera follow cannot seize a counter. Account for reserve, customers, new stock and cargo',()=>{
 const sim=demo();sim.reset()
 const a=sim.trail=sim.byId.get('R10000')
 const total=()=>sim.shops.reduce((n,s)=>n+s.stock+s.reserve+s.sales,0)+sim.actors.filter(a=>a.carry).length
 const initial=total()
 for(let j=0;j<52*30;j++){
  sim.tick(1/30,[a.x-2.2*Math.cos(a.angle),a.y-2.2*Math.sin(a.angle),1.61],10.5,false)
  assert.equal(sim.closest,null)
 }
 assert.equal(total(),initial)
 assert(sim.info.deliveries>0);assert(sim.info.sales>0)
 for(const s of sim.shops){assert(s.queue.length<=4);assert.equal(s.queue.length,new Set(s.queue).size)}
})
test('alarm dispatch is paired to a real well, and unreachable water cannot generate a douse',()=>{
 for(const well of [true,false]){
  const sim=demo({well});sim.reset();run(sim,3)
  const b=sim.eight[0],events=[]
  sim.fire=b.at(2.71,7.2)
  sim.douse=(a,x,y)=>events.push({id:a.uid,distance:Math.hypot(a.x-x,a.y-y),source:a.well})
  run(sim,54)
  assert(sim.info.evacuated>0)
  if(well){
   assert(events.length>0);assert(events[0].distance<5.5);assert.equal(events[0].source,0)
   assert(sim.info.filled>=events.length)
  }else{assert.equal(events.length,0);assert(sim.info.noWater>0)}
  sim.fire=null;run(sim,.5);assert.equal(sim.info.rescuers,0)
 }
})
test('counter approaches keep a standing customer clear of the three owner stations',()=>{
 const sim=demo();sim.reset()
 for(const b of sim.shops){
  for(const p of [b.door,b.counter])for(let j=0;j<=50;j++){
   const x=p[0]+j*(b.turnIn[0]-p[0])/50,y=p[1]+j*(b.turnIn[1]-p[1])/50
   for(const s of b.stations)assert(Math.hypot(x-s[0],y-s[1])>.57,b.type+' has a blocked counter turn')
  }
 }
})
test('invalid save leaves the city intact. Valid save resumes queues, dress, traffic and sales',()=>{
 const sim=demo();sim.reset();run(sim,29)
 const visitor=sim.byId.get('R10000')
 Object.assign(visitor,{profile:1,outfit:'machi',overrides:{head:'tenugui'},width:1.09})
 const state=JSON.parse(JSON.stringify(sim.snapshot())),cash=sim.info.sales
 const broken=structuredClone(state);broken.actors[0].uid=broken.actors[1].uid
 assert.throws(()=>sim.restore(broken))
 const invalid=structuredClone(state);invalid.shops[0][3].push('R99999')
 assert.throws(()=>sim.restore(invalid))
 assert.equal(sim.byId.get('R10000'),visitor)
 const oldPath=visitor.path.slice()
 run(sim,5)
 sim.restore(state)
 const b=sim.byId.get('R10000')
 assert.equal(sim.info.sales,cash)
 assert.equal(b.profile,1);assert.equal(b.width,1.09)
 assert.deepEqual(b.overrides,{head:'tenugui'});assert.deepEqual(b.path,oldPath)
 state.actors.find(a=>a.uid===b.uid).overrides.head='changed'
 assert.equal(b.overrides.head,'tenugui')
 assert.equal(sim.clock,state.clock)
 run(sim,5)
 assert(sim.info.sales>=cash)
})
test('distinct resident names, adult apprentices and informed fire shutoff survive the expanded roster',()=>{
 const sim=demo();sim.reset()
 const locals=sim.actors.filter(a=>a.id>=10000&&a.id<10020)
 assert.equal(new Set(locals.map(a=>a.name)).size,20)
 assert.equal(locals[0].name,'石原市藏')
 for(const a of locals)if(a.role==='学徒')assert(a.age>=18&&a.age<28)
 const events=[]
 sim.fire=sim.eight[0].at(2.71,7.2)
 sim.douse=a=>{events.push(a.uid);sim.fire=null}
 run(sim,60)
 assert.equal(events.length,1)
 assert.equal(sim.info.rescuers,0)
 assert(sim.actors.every(a=>!a.rescue&&!a.bucket&&a.action!=='泼水'))
})
test('a stationary player in a cart lane does not trap the loaded cart on return',()=>{
 const sim=demo();sim.reset(30)
 const cart=sim.byId.get('R10002'),observer=[-19,-196.56,1.61]
 let reached=false,minAxle=Infinity
 // 73 m outward + 86 m back at 0.96 m/s, with a stop and the passing turn.
 for(let i=0;i<210*24;i++){
  sim.tick(1/24,observer,11,false)
  const x=cart.x+1.22*Math.cos(cart.angle),y=cart.y+1.22*Math.sin(cart.angle)
  minAxle=Math.min(minAxle,Math.hypot(x-observer[0],y-observer[1]))
  if(x<observer[0]-5){reached=true;break}
 }
 assert(reached);assert(sim.info.cartPasses>0);assert(minAxle>1.2)
})
function meet(sim,shop){
 const p=[...shop.at(shop.entry,3.8),1.61]
 run(sim,.25,10.5,false,p)
 assert.equal(sim.closest?.uid,shop.id)
 sim.talk=shop.owner;shop.owner.visits++
 return p
}
test('customer purchases, carries a named parcel and returns to a shop that remembers',()=>{
 const sim=demo();sim.reset()
 const [rice,guild,other]=sim.eight
 const eye=meet(sim,rice)
 const begin=sim.offer()
 assert.equal(begin.item,'白米');assert.equal(begin.targetUid,guild.id)
 assert.equal(sim.offer(other.owner).ok,false)
 assert.equal(sim.trade('buy',other.owner).ok,false)
 assert.equal(sim.offer().remember,false)
 assert(sim.trade('buy').ok)
 assert(!sim.trade('buy').ok);assert(!sim.trade('take').ok)
 run(sim,.6,10.5,false,eye)
 assert.equal(sim.offer().available,begin.available)
 assert.equal(rice.owner.transferType,'采购');assert(rice.owner.handoff>.8)
 run(sim,1.1,10.5,false,eye)
 assert.equal(sim.info.playerBuys,1)
 assert.equal(rice.sales,1)
 assert.equal(sim.offer().available,begin.available-1)
 assert.deepEqual(sim.basket.items,[{item:'白米',qty:1}])
 assert.match(sim.offer().line,/白米/)
 assert(sim.trade('take').ok)
 run(sim,1.8,10.5,false,eye)
 const parcel=sim.basket.parcel
 assert.equal(parcel.item,'白米');assert.equal(parcel.targetUid,guild.id)
 assert.equal(sim.offer().available,begin.available-2)
 assert(!sim.trade('deliver').ok)
 const checkpoint=JSON.parse(JSON.stringify(sim.snapshot()))
 sim.restore(checkpoint)
 assert.deepEqual(sim.basket.parcel,parcel)
 assert.equal(sim.trade('deliver').ok,false)
 const here=meet(sim,guild)
 assert.equal(sim.offer().item,'木札');assert(sim.offer().deliver.ok)
 const stock=guild.stock
 assert(sim.trade('deliver').ok)
 run(sim,.5,10.5,false,here)
 assert.equal(guild.owner.transferType,'送货');assert.equal(guild.owner.transferItem,'白米')
 run(sim,1.3,10.5,false,here)
 assert.equal(sim.basket.parcel,null)
 assert.equal(guild.stock,stock+1);assert.equal(guild.lots.白米,1)
 assert.equal(sim.info.playerDeliveries,1)
 assert(!sim.trade('deliver').ok)
 meet(sim,rice)
 assert.equal(sim.offer().visits,2);assert.match(sim.offer().line,/已经送到/)
 assert.equal(sim.offer().trust,3)
 const corrupt=structuredClone(checkpoint);corrupt.basket.parcel.targetUid=other.id
 assert.throws(()=>sim.restore(corrupt))
 assert.equal(sim.basket.parcel,null)
})
test('a trade interrupted by departure, closure, alarm or restore never consumes stock',()=>{
 for(const how of ['leave','bye','closed','alarm','restore']){
  const sim=demo();sim.reset()
  const b=sim.eight[0],p=meet(sim,b)
  const n=b.reserve
  assert.equal(sim.trade('buy').ok,true)
  run(sim,.41,10.5,false,p)
  if(how==='alarm')sim.fire=b.front
  if(how==='restore')sim.restore(JSON.parse(JSON.stringify(sim.snapshot())))
  if(how==='bye')sim.talk=null
  run(sim,1.4,how==='closed'?23:10.5,false,how==='leave'?baseEye:p)
  assert.equal(sim.basket.pending,null)
  assert.equal(sim.basket.items.length,0)
  assert.equal(sim.info.playerBuys,0);assert.equal(b.reserve,n)
  if(how!=='restore')assert.equal(sim.basket.last.ok,false)
 }
})
test('an already accepted NPC handover wins over a new player request',()=>{
 const sim=demo();sim.reset()
 const b=sim.eight[0],carrier=sim.byId.get('R10000')
 let started=false
 for(let j=0;j<1200;j++){
  sim.tick(1/30,baseEye,10.5,false)
  if(carrier.inside===b&&carrier.elapsed>.25&&carrier.transaction==='送货'){started=true;break}
 }
 assert(started)
 const p=meet(sim,b)
 assert.equal(sim.offer().busy,true);assert(!sim.trade('buy').ok)
 run(sim,2.5,10.5,false,p)
 assert(!carrier.carry);assert.equal(carrier.exchanges,1)
 assert.equal(sim.offer().busy,false)
 assert(sim.trade('buy').ok)
 run(sim,1.4,10.5,false,p)
 assert.equal(sim.info.playerBuys,1)
 assert.equal(sim.basket.items[0].item,'白米')
})
test('companions recall their conversation, recognize one another and retain a bounded history',()=>{
 const sim=demo();sim.reset()
 run(sim,1)
 const left=sim.byId.get('R10001'),right=sim.byId.get('R10003')
 assert.equal(sim.contacts(left)[0].uid,right.uid)
 assert.equal(sim.contacts(right)[0].kind,'同伴')
 run(sim,1,11,true)
 run(sim,1,11,false)
 assert(sim.info.reunions>0)
 const state=JSON.parse(JSON.stringify(sim.snapshot()))
 sim.restore(state)
 const current=sim.byId.get(left.uid)
 const known=sim.contacts(current)
 assert.equal(known[0].count,2)
 known[0].count=0
 assert.equal(sim.contacts(current)[0].count,2)
 assert.equal(sim.contacts(left).length,0)
 run(sim,40)
 for(const a of sim.actors)assert(sim.contacts(a).length<=6)
})
test('empty shelves and a full bag are terminal before a new order starts',()=>{
 const sim=demo();sim.reset()
 const b=sim.eight[0],p=meet(sim,b)
 b.reserve=0
 assert(!sim.trade('buy').ok);assert(!sim.trade('take').ok)
 b.reserve=1
 sim.basket.items=[{item:'素绢',qty:12}]
 assert(!sim.trade('buy').ok)
 assert(sim.trade('take').ok)
 run(sim,1.7,10.5,false,p)
 assert.equal(sim.basket.parcel.item,'白米')
 assert.equal(b.reserve,0)
})
test('rest follows a completed trip; an alarm or a reopening first releases the seated pose',()=>{
 for(const alarm of [false,true]){
  const sim=demo();sim.reset()
  const b=sim.eight[0]
  const phases=new Set()
  for(let i=0;i<24*30;i++){
   sim.tick(1/30,baseEye,23.9,false)
   const a=b.owner
   phases.add(a.activity)
   if(a.restWeight>.01){
    assert(Math.hypot(a.x-a.home[0],a.y-a.home[1])<.25)
    assert.equal(a.work+a.handoff+a.speed,0)
   }
  }
  assert(phases.has('回后屋')&&phases.has('坐下')&&phases.has('休息'))
  assert.equal(b.owner.sleep,1);assert.equal(b.owner.restStyle,'正坐')
  sim.restore(JSON.parse(JSON.stringify(sim.snapshot())))
  const a=b.owner
  assert.equal(a.sleep,1);assert.equal(a.restWeight,1)
  if(alarm)sim.fire=b.front
  const d=a.distance
  for(let i=0;i<30*3;i++){
   sim.tick(1/30,baseEye,alarm?23.9:11,false)
   if(a.restWeight>.01){assert.equal(a.distance,d);assert.equal(a.activity,'起身')}
  }
  assert.equal(a.restWeight,0);assert.equal(a.sleep,0);assert.equal(a.restStyle,null)
  assert(a.distance>d)
 }
})
test('a parked cart does not follow its driver through the shop, and resumes wheel travel on pickup',()=>{
 const sim=demo();sim.reset(30)
 const id='R10002',initial=sim.byId.get(id)
 assert.equal(initial.cart,true)
 run(sim,60,23.9)
 assert(!initial.cart&&initial.parked)
 const stopped={...initial.parked}
 const checkpoint=JSON.parse(JSON.stringify(sim.snapshot()))
 sim.restore(checkpoint)
 const a=sim.byId.get(id)
 assert.deepEqual(a.parked,stopped)
 run(sim,120,23.9)
 assert.deepEqual(a.parked,stopped)
 assert.equal(a.cartDistance,stopped.distance)
 assert(a.distance>stopped.distance+5)
 assert(a.sleep>.8)
 run(sim,165,10.5)
 assert(a.cart&&!a.parked)
 assert(a.cartDistance>stopped.distance)
 assert(sim.info.parkings>=1&&sim.info.retrieved>=1)
})
test('rush start does not reuse a close body pair when the initial sequence wraps',()=>{
 const sim=demo();sim.reset(200)
 const a=sim.actors.filter(v=>v.rank)
 for(let i=0;i<a.length;i++)for(let j=0;j<i;j++)
  assert(Math.hypot(a[i].x-a[j].x,a[i].y-a[j].y)>.38)
})
test('a sharp turn shortens the step without advancing the resident through a wall',()=>{
 const sim=demo();sim.reset(1,'walk')
 const a=sim.actors[0];a.angle=Math.PI*.5
 const before=a.phase
 sim.tick(.04,baseEye,11,false)
 const multiplier=1-.42*Math.max(0,Math.min(1,(Math.abs(a.turnRate)-1.12)/2.63))
 assert(multiplier<1)
 const length=(a.phase-before)*a.stride*a.width*Math.max(.45,Math.min(1,a.speed/1.02))*multiplier
 assert(Math.abs(a.distance-length)<1e-8)
})

function handover(desk=true){
 const sim=demo({desk})
 sim.reset();sim.observer=true
 const a=sim.byId.get('R10000')
 for(let k=0;k<1300&&!a.exchange;k++)sim.tick(1/30,baseEye,10.5,false)
 assert(a.exchange)
 assert.equal(a.exchange.kind,'送货')
 assert.equal(a.exchange.item,'白米')
 assert.equal(a.exchange.direct,!desk)
 return sim
}
test('an unfitted counter uses the inside turn to go home without retracing the threshold',()=>{
 const sim=demo()
 sim.reset(1)
 const a=sim.actors[0],b=a.biz
 assert(!b.exchangeDesk)
 a.x=b.counter[0];a.y=b.counter[1];a.inside=b
 sim.tick(1/30,baseEye,23,false)
 assert.deepEqual(a.path[0],b.turnIn)
 assert(!a.path.some(p=>Math.hypot(p[0]-b.door[0],p[1]-b.door[1])<.1))
 run(sim,15,23)
 assert(a.resting)
 assert(Math.hypot(a.x-a.home[0],a.y-a.home[1])<.25)
 assert.equal(sim.info.noRoute,0)
})
test('a wrong shift layout is rejected before touching the live residents',()=>{
 const sim=demo()
 sim.reset()
 const before=sim.actors[0],save=sim.snapshot()
 save.rotation={day:0,rows:[]}
 assert.throws(()=>sim.restore(save),/替班/)
 assert.equal(sim.actors[0],before)
})
test('both partners settle, face the same surface and commit exactly once',()=>{
 for(const desk of [true,false]){
  const sim=handover(desk),b=sim.eight[0],a=sim.byId.get('R10000'),o=b.owner
  const phases=new Set(),start=[a.x,a.y,o.x,o.y],amount=b.stock
  for(let k=0;k<70&&a.exchange;k++){
   const e=a.exchange,p=o.exchange
   assert.equal(e.id,p.id);assert.equal(e.elapsed,p.elapsed)
   assert(e.giver&&!p.giver)
   assert.equal(e.holder,p.holder)
   assert.deepEqual(start,[a.x,a.y,o.x,o.y])
   assert.equal(a.carry,!e.committed)
   assert.equal(b.stock,amount+Number(e.committed))
   if(desk)assert.equal(e.anchor[2],b.floorZ+.799*b.s)
   for(const actor of [a,o]){
    const turn=Math.atan2(e.anchor[1]-actor.y,e.anchor[0]-actor.x)-actor.angle
    assert(Math.cos(turn)>.998)
   }
   phases.add(e.holder)
   sim.tick(1/30,baseEye,10.5,false)
  }
  assert.deepEqual([...phases],desk?['give','counter','receive']:['give','receive'])
  assert(!a.exchange&&!o.exchange)
  assert.equal(a.exchanges,1)
 }
})
test('saved pairs resume on either side of the ledger boundary and reject unmatched partners',()=>{
 const sim=handover()
 for(const delay of [.81,1.32]){
  const a=sim.byId.get('R10000')
  while(a.exchange.elapsed<delay)sim.tick(1/30,baseEye,10.5,false)
  const state=sim.snapshot(),row=state.actors.find(r=>r.uid===a.uid)
  row.exchange.anchor[0]+=1
  assert.throws(()=>sim.restore(state))
  assert.notEqual(a.exchange.anchor[0],row.exchange.anchor[0])
  row.exchange.anchor[0]=a.exchange.anchor[0]
  const json=JSON.stringify(state)
  for(const event of ['rain','closed','fire','resume']){
   sim.restore(JSON.parse(json))
   const carrier=sim.byId.get(a.uid),b=sim.eight[0]
   if(event==='fire')sim.fire=b.front
   run(sim,1.6,event==='closed'?23:10.5,event==='rain')
   assert.equal(carrier.exchanges||0,Number(delay>=1.12||event==='resume'))
   assert.equal(carrier.carry,delay<1.12&&event!=='resume')
   assert(!carrier.exchange&&!b.owner.exchange)
  }
  sim.restore(JSON.parse(json))
 }
})
test('a parcel removed before commit cannot create stock or a second transfer',()=>{
 const sim=handover(),b=sim.eight[0],a=sim.byId.get('R10000'),n=b.stock
 a.cargo=null
 sim.tick(1/30,baseEye,10.5,false)
 assert(!a.exchange&&!b.owner.exchange)
 assert.equal(a.exchanges||0,0)
 assert.equal(b.stock,n)
 assert.equal(sim.info.interrupted,1)
})


test('nine-store desk policy excludes reserve and survives old and new stock records',()=>{
 const sim=handover(),b=sim.eight[0],e=b.owner.exchange
 assert.equal(e.yaw,b.exchangeDesk.yaw);assert(!e.display)
 assert.equal(b.showItem(),null)
 run(sim,2.2)
 assert.equal(b.showItem(),'白米')
 assert.deepEqual(b.receipts,['白米'])
 const saved=JSON.parse(JSON.stringify(sim.snapshot())),row=saved.shops.find(s=>s[0]===b.id)
 row[1]=4;row[10]={'白米':2,'素绢':1,'青菜':1};row[13]=['白米','素绢','青菜','白米']
 sim.restore(saved)
 assert.equal(b.showItem(),'白米')
 const old=structuredClone(saved)
 for(const r of old.shops)r.length=13
 sim.restore(old)
 assert.equal(b.stock,4)
 assert.deepEqual(b.receipts,['白米','白米','素绢','青菜'])
 const broken=structuredClone(saved)
 broken.shops.find(s=>s[0]===b.id)[13][2]='白米'
 assert.throws(()=>sim.restore(broken))
 sim.restore(saved)
 sim.observer=false
 const eye=meet(sim,b)
 assert(sim.trade('buy').ok)
 run(sim,1.45,10.5,false,eye)
 assert.equal(b.stock,3)
 assert.deepEqual(b.receipts,['素绢','青菜','白米'])
 assert.equal(b.showItem(),'白米')
 assert.equal(sim.offer().busy,true)
 run(sim,.4,10.5,false,eye)
 assert(sim.trade('buy').ok)
 run(sim,1.45,10.5,false,eye)
 assert.equal(b.showItem(),'青菜')
 assert.equal(b.stock,2)
})


test('counter inspection begins only after release and refers to a visible receipt',()=>{
 const sim=handover()
 const b=sim.eight[0],a=b.owner
 let seen=false
 for(let k=0;k<130;k++){
  sim.tick(1/30,baseEye,10.5,false)
  if(a.exchange)assert(!a.inspection&&!a.station)
  if(!a.inspection)continue
  seen=true
  assert.equal(a.inspection.item,b.showItem())
  assert.equal(a.inspection.duration,4.8)
  assert.deepEqual(a.inspection.anchor,b.exchangeDesk.anchor)
  assert(!a.exchange&&!a.station&&!a.work)
  break
 }
 assert(seen)
 run(sim,.7)
 const saved=JSON.parse(JSON.stringify(sim.snapshot())),start=a.inspection.elapsed
 sim.restore(saved)
 assert.equal(b.owner.inspection.elapsed,start)
 run(sim,5)
 assert(!b.owner.inspection)
 assert.equal(b.showItem(),'白米')
 assert.equal(sim.info.checkedLots,1)
})
test('greeting takes precedence over inspection and a sold item cannot be inspected again',()=>{
 const sim=handover(),b=sim.eight[0]
 for(let i=0;i<150&&!b.owner.inspection;i++)sim.tick(1/30,baseEye,10.5,false)
 assert(b.owner.inspection)
 sim.observer=false
 const eye=meet(sim,b)
 assert(!b.owner.inspection&&!b.owner.station)
 assert(sim.trade('buy').ok)
 run(sim,1.9,10.5,false,eye)
 assert.equal(b.showItem(),null)
 run(sim,.7)
 assert(!b.owner.inspection)
 run(sim,15,23.9)
 assert.equal(b.owner.state,'closed')
 assert(!b.owner.inspection&&!b.owner.station)
})

test('an unfitted silk counter sees the purchaser out before returning to a second bolt',()=>{
 const sim=demo()
 sim.reset();sim.observer=true
 const b=sim.eight.find(s=>s.type==='绢铺'),eye=[...b.door,1.5]
 assert(!b.worksite&&!b.exchangeDesk)
 for(let n=0;n<2400&&!b.owner.farewell;n++)sim.tick(1/15,eye,10.5,false)
 assert(b.owner.farewell)
 const save=JSON.parse(JSON.stringify(sim.snapshot())),row=save.actors.find(a=>a.uid===b.id)
 const uid=row.farewell.guest
 row.farewell.guest=b.id
 assert.throws(()=>sim.restore(save),/送客/)
 row.farewell.guest=uid;sim.restore(save);sim.observer=true
 const o=sim.byId.get(b.id),a=sim.byId.get(uid)
 assert.equal(a.inside,b)
 let goodbye=false
 for(let n=0;n<480&&a.inside===b;n++){
  sim.tick(1/15,eye,10.5,false)
  if(o.activity==='送客')goodbye=true
  if(!o.standingFor&&!o.exchange)assert.equal(o.work,0)
 }
 assert(goodbye)
 assert(!a.inside)
 run(sim,1,10.5,false,eye)
 assert(!o.farewell)
})
test('a stored silk bundle cannot be assigned to an unrelated buyer or a shop without the pilot',()=>{
 const sim=demo()
 sim.reset()
 assert.deepEqual(sim.bundleOwners,[])
 const save=sim.snapshot()
 save.actors.find(row=>row.uid==='R10000').pack={phase:'worn',item:'细绢',duration:1.45,elapsed:1.45}
 assert.throws(()=>sim.restore(save),/存绢/)
})
test('indoor and nearby requests share six turns with the rest of the district, including after a reload',()=>{
 const sim=demo({well:false});sim.reset();sim.observer=true
 const b=sim.eight[0],p=b.at(2.71,7.2)
 const people=sim.actors.filter(a=>Math.hypot(a.x-p[0],a.y-p[1])<24)
 assert(people.length>15)
 sim.fire=p
 sim.tick(1/12,baseEye,10.5,false)
 assert.equal(sim.info.priority,3)
 assert(sim.info.alarmQueue>15)
 assert(sim.info.decisions<=6)
 const save=JSON.parse(JSON.stringify(sim.snapshot()))
 const queued=save.actors.find(a=>a.alarmQueued>0),at=queued.alarmQueued
 queued.alarmQueued=save.clock+1
 assert.throws(()=>sim.restore(save),/火警/)
 queued.alarmQueued=at;sim.restore(save);sim.observer=true
 assert.equal(sim.byId.get(queued.uid).alarmQueued,at)
 let first=null
 for(let i=1;i<30;i++){
  sim.tick(1/12,baseEye,10.5,false)
  assert(sim.info.decisions<=6&&sim.info.priority<=3)
  if(b.owner.action==='避火')first??=i
 }
 assert(first!==null&&first<=6)
 for(const m of people){
  const a=sim.byId.get(m.uid)
  assert(a.action==='避火'||a.displaced,m.uid)
 }
 sim.fire=null
 sim.tick(1/12,baseEye,10.5,false)
 assert.equal(sim.info.priority,0)
 assert(sim.actors.every(a=>a.alarmQueued==null))
})
test('a fleeing resident behind another uses the same doorway clearance on and off camera',()=>{
 for(const far of [false,true]){
  const sim=demo({well:false})
  sim.reset(2);sim.observer=true
  const [front,rear]=sim.actors,b=sim.eight[0]
  for(const m of [front,rear]){
   m.x=b.door[0];m.y=b.door[1]+(m===rear?.66:0)
   m.angle=-Math.PI/2;m.speed=m===rear?2.86:0
   m.state='alarm';m.action='避火';m.inside=b
   m.path=[b.door,b.front];m.target=b.front;m.carry=false
  }
  sim.fire=b.at(2.71,7.2)
  const eye=[b.x+(far?340:0),b.y,1.58]
  sim.tick(.125,eye,10.5,false)
  assert.equal(rear.off,far)
  assert.equal(sim.near.includes(rear),!far)
  assert(rear.y-front.y>=.529)
  assert.equal(rear.x,b.door[0])
  assert(rear.y-front.y<.60)
  for(let i=0;i<36;i++)sim.tick(.125,eye,10.5,false)
  assert(rear.y<b.door[1]-1)
  assert.equal(sim.info.noRoute,0)
 }
})
