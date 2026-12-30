const test=require('node:test')
const assert=require('node:assert/strict')
const nav=require('../../src/navigation.js')
const {marketLife}=require('./district.js')

// Give separate people genuinely converging routes to one door. The
// synthetic wall is wider than a possible tick. A straight first route
// must fit through the opening, and every subsequent step is probed.
function room({count=3,hz=60,far=false,gap=.86,angle=0}={}){
 const c=Math.cos(angle),v=Math.sin(angle),lot={x:-4.4,y:-185,c,v,s:.91,n:'米铺',type:1,set:1}
 let door
 function local(x,y){
  return [(x-door[0])*c-(y-door[1])*v,(x-door[0])*v+(y-door[1])*c]
 }
 function free(x,y){
  if(!door)return true
  const [u,t]=local(x,y)
  return Math.abs(t)>.2||Math.abs(u)<.295
 }
 const entries=['米铺','座','大商家','绢铺','纸扇铺','药铺','旅宿','青物']
 const lots=entries.map((n,i)=>i?{...lot,n,c:1,v:0,x:lot.x+50+20*i}:lot)
 const curb=t=>[lot.x+211+c*t-v*13,260-lot.y+v*t+c*13]
 const sim=marketLife(lots,nav,free,()=>0,()=>false,()=>0,{wells:[],roads:[[10,[curb(-145),curb(490)]]],bridges:[],alleys:[]})
 sim.reset(count)
 const b=sim.shops[0]
 door=b.door
 const uv=(u,t)=>[door[0]+c*u+v*t,door[1]-v*u+c*t]
 const eye=[...uv(far?340:0,2),1.58]
 sim.observer=true
 for(const [i,a] of sim.actors.entries()){
  const k=i%2?1:-1
  const [x,y]=uv(i<2?k*gap*.5:count===3?0:k*.43,3+Math.floor(i/2)*1.08)
  Object.assign(a,{x,y,inside:b,arriveShop:null,angle:Math.atan2(-c,-v),speed:0,carry:false,cart:false,state:'night'})
 }
 sim.fire=b.at(2.71,7.2)
 let closest=Infinity,exit=0,beam=0
 const crossed=new Set(),step=()=>{
  const old=sim.actors.map(a=>[a.x,a.y])
  sim.tick(1/hz,eye,10.9,false)
  assert(sim.info.decisions<=6)
  beam=Math.max(beam,sim.info.priority)
  for(let i=0;i<sim.actors.length;i++){
   const a=sim.actors[i],[x,y]=old[i],[,t]=local(a.x,a.y)
   if(t<-.26&&!crossed.has(a.uid)){crossed.add(a.uid);exit=sim.clock}
   assert(Math.hypot(a.x-x,a.y-y)<=2.86/hz+.001)
   for(let j=1;j<=16;j++)assert(free(x+j*(a.x-x)/16,y+j*(a.y-y)/16),'jamb')
   for(let k=i+1;k<sim.actors.length;k++){
    const q=sim.actors[k]
    closest=Math.min(closest,Math.hypot(a.x-q.x,a.y-q.y))
   }
  }
 }
 return {sim,step,stats:()=>({count:crossed.size,exit,closest,beam,failed:sim.info.noRoute})}
}

for(const hz of [8,60]){
 for(const far of [false,true])test('one narrow exit stays passable at '+hz+' Hz, '+(far?'off camera':'nearby'),()=>{
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*.1]){
   for(const count of [1,3,4])for(const gap of count===1?[1]:[.53,.87]){
    const {sim,step,stats}=room({count,hz,far,gap,angle})
    for(let i=0;i<hz*8;i++){
     step()
     assert.equal(sim.actors[0].off,far)
    }
    const q=stats(),label=JSON.stringify({count,hz,far,gap,angle,...q})
    assert.equal(q.count,count,label);assert(q.exit<7,label)
    assert(q.closest>=.529,label);assert(q.beam<=3,label)
    assert.equal(q.failed,0,label)
   }
  }
 })
 test('loading shoulder-to-shoulder evacuees does not require another alarm at '+hz+' Hz',()=>{
  const {sim,step,stats}=room({count:4,gap:.53,hz})
  step()
  const save=JSON.parse(JSON.stringify(sim.snapshot()))
  assert(save.fire&&save.actors.every(a=>a.state==='alarm'))
  sim.restore(save);sim.observer=true
  for(let i=0;i<hz*8;i++)step()
  assert.equal(stats().count,4)
  assert(stats().closest>=.529)
  assert.equal(stats().failed,0)
  sim.fire=null;step()
  assert.equal(sim.info.priority,0)
  assert(sim.actors.every(a=>!a.rescue&&a.alarmQueued==null))
 })
}
