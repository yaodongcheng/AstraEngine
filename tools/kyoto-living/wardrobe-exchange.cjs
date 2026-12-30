// CPU witness for the one draw owner rule. No GPU or commercial meshes.
const assert=require('node:assert/strict'),path=require('node:path')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {wardrobe}=require('./wardrobe.js')
const human=humanoid(),ward=wardrobe(human)
const center=[0,.37,1.02],gun=human.index.ik_hand_gun
const expected={
 hamper:'竹笼',crate:'陶碗 铁钉 茶盏 陶壶',bolt:'素绢 绢带 细绢 细麻布 靛布 茜染布 蓝染布',
 greens:'青菜 芜菁 萝卜',sack:'白米 粳米 糙米 草料',
 parcel:'折扇 香囊 草鞋 木札 货签 布包 茶叶 山茶 和纸 绘马 草履 麻绳 木勺'
}
const goods={},bounds={},tools=new Set(ward.parts.filter(p=>p.slot==='tool').map(p=>p.id))
const summary={items:0,lods:0,pairCases:0,rigidVertices:0,maxBaseErrorMM:0,streetDepartures:0}
for(const [prop,text] of Object.entries(expected)){
 const items=text.split(' '),detail=ward.exchange(items[0])
 for(const item of items){
  assert.equal(ward.exchange(item).prop,prop)
  assert.equal(ward.exchange(item).tool,['hamper','parcel','greens'].includes(prop)?'crate':prop)
  assert(!goods[item])
  goods[item]=prop
  summary.items++
 }
 bounds[prop]=ward.parts.find(p=>p.id===prop).lods.map(({v,i},level)=>{
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
  const vertices=new Set(i)
  for(const idx of vertices){
   const k=idx*18
   assert.equal(v[k+9],gun)
   assert.equal(v[k+11],0)
   for(let d=0;d<3;d++){
    lo[d]=Math.min(lo[d],v[k+d]-center[d])
    hi[d]=Math.max(hi[d],v[k+d]-center[d])
   }
  }
  const baseErrorMM=(lo[2]+detail.base)*1000
  assert(Math.abs(baseErrorMM)<.2,prop+' L'+level+' support')
  summary.maxBaseErrorMM=Math.max(Math.abs(baseErrorMM),summary.maxBaseErrorMM)
  summary.rigidVertices+=vertices.size
  summary.lods++
  return {level,vertices:vertices.size,lo,hi,base:detail.base,baseErrorMM}
 })
}
function checkSingle(giver,taker,holder,item){
 const detail=ward.exchange(item),draw=holder==='receive'?taker:giver,empty=draw===taker?giver:taker
 assert.equal(draw.prop,detail.prop)
 assert.equal(draw.tool,detail.tool)
 assert.equal(empty.prop,'')
 assert.equal(empty.tool,'')
 assert.deepEqual([...giver.items,...taker.items].filter(i=>tools.has(i)),[detail.prop])
 for(const s of [giver,taker]){
  assert.equal(s.exchangeProp,detail.prop)
  assert.equal(s.exchangeTool,detail.tool)
  assert.equal(s.exchangeBase,detail.base)
  assert(!s.items.includes('pole'))
 }
}
const phases=[['give',0],['counter',.74],['receive',1.12],['receive',1.779]]
const porter={id:10020,role:'脚夫',rank:1,carry:true},customer={id:10001,role:'采购客',rank:1}
const owner={id:31,role:'米铺经营者',rank:0,biz:{type:'米铺',special:0},work:1,activity:'核斗'}
for(const [item,prop] of Object.entries(goods)){
 const p={...porter,cargo:item},c={...customer,purchaseItem:item}
 assert.equal(ward.dress(p).prop,item==='竹笼'?'hamper':'pole')
 assert.equal(ward.dress({...p,inside:true}).prop,prop)
 assert.equal(ward.dress({...p,transaction:'送货'}).prop,prop)
 assert.equal(ward.dress({...p,carry:false,inside:true}).prop,'')
 assert.equal(ward.dress({...c,greet:.9}).prop,prop)
 assert.equal(ward.dress({...c,activity:'取水',rescue:true}).prop,'bucket')
 assert.equal(ward.dress({...c,cart:true}).prop,'')
 assert.equal(ward.dress({...c,restWeight:.1}).prop,'')
 assert.equal(ward.dress({...c,purchaseItem:null}).prop,'')
 summary.streetDepartures++
 for(const kind of ['采购','送货','取货'])for(const [holder,elapsed] of phases){
  const e={item,kind,holder,elapsed,committed:holder==='receive'}
  const actors=kind==='送货'?[p,owner]:[owner,kind==='取货'?p:c]
  for(const override of [{},{tool:'pole',back:'pack'},{tool:null,back:'kago'},{tool:'bucket'}]){
   const [from,to]=actors.map((a,i)=>ward.dress({...a,exchange:{...e,giver:i===0}},override))
   checkSingle(from,to,holder,item)
   for(const [i,suit] of [from,to].entries()){
    const a=actors[i]
    const plan=ward.dress({...a,carry:false,purchaseItem:null},override)
    assert.equal(suit.selected.back,plan.selected.back)
    if(a.role==='脚夫'||override.tool==='pole')assert(!suit.items.some(id=>id==='pack'||id==='kago'))
    else if(override.back)assert.equal(suit.selected.back,override.back)
   }
   summary.pairCases++
  }
 }
}
const result={scope:'Assembly and indexed mesh bounds in metres around [0,.37,1.02]. No GPU visibility or finger collision claims.',summary,goods,bounds,swap:swap()}
if(!process.argv.includes('--synthetic'))result.live=live()
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else console.log(summary,result.swap,result.live?.summary)
// Use the actual palette, body dimensions and renderer axes. At rest either
// participant must generate the same world-space model down to its corners.
function frame(rig,a,t){
 const suit=ward.dress(a,a.overrides||{})
 const k=16*gun,m=rig.sample({...a,suit,handTool:suit.tool},t).slice(k,k+16)
 const c=Math.cos(a.angle),s=Math.sin(a.angle)
 return (v,i=0)=>{
  const d=j=>m[j]*v[i]+m[j+4]*v[i+1]+m[j+8]*v[i+2]+m[j+12]
  const x=d(0),y=d(1),z=d(2)
  return [a.x+a.width*(s*x+c*y),a.y+a.width*(-c*x+s*y),a.z+a.height*z]
 }
}
function swap(){
 const rig=require('./motion.js').livingRig(require('@astra/engine/animation'),human)
 rig.compactLOD()
 const stats={pairs:0,vertices:0,maxSeparationMM:0,maxBaseErrorMM:0,maxCenterErrorMM:0}
 const delta=(p,q)=>1000*Math.hypot(...p.map((x,d)=>x-q[d]))
 for(const [prop,text] of Object.entries(expected))for(const lod of [0,1,2])for(const direct of [true,false])for(const giver of [true,false]){
  const item=text.split(' ')[0],mesh=ward.parts.find(p=>p.id===prop).lods[lod],indices=new Set(mesh.i)
  const anchor=[-13.7,-196.42,direct?1.17:1.075]
  const fixed={lod,poseLOD:lod,activity:'交接'}
  const a={...owner,...fixed,uid:'A',x:-14.26,y:-196.297,z:.31,angle:-.14,width:.88,height:1.085}
  const b={...customer,...fixed,uid:'B',x:-13.14,y:-196.543,z:.34,angle:2.84,width:1.13,height:.908}
  rig.linkActors(new Map([[a.uid,a],[b.uid,b]]))
  for(const elapsed of [.74,.963,1.12]){
   const e={elapsed,anchor,direct,item,committed:elapsed>=1.12,holder:elapsed>=1.12?'receive':direct?'give':'counter'}
   a.exchange={...e,giver,peer:b.uid};b.exchange={...e,giver:!giver,peer:a.uid}
   const pa=frame(rig,a,elapsed),pb=frame(rig,b,elapsed)
   const target=[anchor[0],anchor[1],anchor[2]+ward.exchange(item).base]
   stats.maxCenterErrorMM=Math.max(stats.maxCenterErrorMM,delta(pa(center),target),delta(pb(center),target))
   let za=Infinity,zb=Infinity
   for(const idx of indices){
    const u=pa(mesh.v,idx*18),v=pb(mesh.v,idx*18)
    stats.maxSeparationMM=Math.max(stats.maxSeparationMM,delta(u,v))
    za=Math.min(za,u[2]);zb=Math.min(zb,v[2])
   }
   stats.maxBaseErrorMM=Math.max(stats.maxBaseErrorMM,1000*Math.abs(za-anchor[2]),1000*Math.abs(zb-anchor[2]))
   stats.pairs++
   stats.vertices+=indices.size
  }
 }
 assert(stats.maxSeparationMM<.01&&stats.maxCenterErrorMM<.01&&stats.maxBaseErrorMM<.2,JSON.stringify(stats))
 return stats
}
function live(){
 const page=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r8deskb/京之町.html')
 const map=require('./district-map.cjs')(page),sim=map.create()
 sim.observer=true
 const eye=[...sim.eight[0].at(-1.97,4.22),1.95]
 const summary={pairs:0,steps:0,complete:0,direct:0,byKind:{},byPhase:{},byProp:{},shops:{},exiting:0}
 const backPlan=new Map(sim.actors.map(a=>[a.uid,ward.dress(a,a.overrides||{}).selected.back]))
 summary.backSlots={}
 const events=new Map(),endings=new Map()
 for(const s of sim.shops)if(s.item)assert(goods[s.item],'Unclassified product '+s.item)
 for(let frame=0;frame<30*90;frame++){
  sim.tick(1/30,eye,10.9,false)
  const visible=new Map()
  for(const a of sim.actors){
   const e=a.exchange
   if(!e)continue
   const peer=sim.byId.get(e.peer)
   assert.equal(peer?.exchange?.peer,a.uid)
   for(const k of ['id','item','kind','holder','committed','direct','anchor'])assert.deepEqual(peer.exchange[k],e[k],k)
   assert.equal(peer.exchange.giver,!e.giver)
   if(!e.giver)continue
   assert(!visible.has(e.id))
   visible.set(e.id,a.uid)
   assert.equal(e.committed,e.holder==='receive')
   if(e.direct)assert.notEqual(e.holder,'counter')
   const from=ward.dress(a,a.overrides||{}),to=ward.dress(peer,peer.overrides||{})
   checkSingle(from,to,e.holder,e.item)
   for(const [actor,suit] of [[a,from],[peer,to]]){
    assert.equal(suit.selected.back,backPlan.get(actor.uid))
    const id=suit.selected.back||'none'
    summary.backSlots[id]=(summary.backSlots[id]||0)+1
   }
   assert.equal(goods[e.item],from.exchangeProp)
   const shop=a.rank===0?a:peer
   if(!events.has(e.id)){
    const event={id:e.id,from:a.uid,to:peer.uid,kind:e.kind,item:e.item,prop:from.exchangeProp,shop:shop.biz.type,direct:!!e.direct,anchor:e.anchor,first:sim.clock,phase:{}}
    events.set(e.id,event)
    summary.pairs++
    if(e.direct)summary.direct++
    for(const [map,key] of [[summary.byKind,e.kind],[summary.byProp,event.prop],[summary.shops,event.shop]])map[key]=(map[key]||0)+1
   }
   const event=events.get(e.id)
   assert.equal(event.from,a.uid)
   assert.equal(event.to,peer.uid)
   assert.equal(event.item,e.item)
   event.phase[e.holder]??=sim.clock
   event.last=sim.clock
   summary.byPhase[e.holder]=(summary.byPhase[e.holder]||0)+1
   summary.steps++
   if(e.committed)endings.set(e.id,event)
  }
  for(const [key,event] of endings)if(!visible.has(key)){
   endings.delete(key)
   summary.complete++
   if(event.kind==='送货')continue
   const recv=sim.byId.get(event.to)
   const suit=ward.dress(recv)
   assert.equal(suit.selected.back,backPlan.get(recv.uid))
   event.after={prop:suit.prop,carry:recv.carry,purchaseItem:recv.purchaseItem,cargo:recv.cargo}
   assert.equal(suit.prop,event.prop,JSON.stringify(event))
   if(event.kind==='采购')assert(!recv.carry)
   summary.exiting++
  }
 }
 assert(summary.complete>0&&summary.exiting>0&&summary.byPhase.counter>0&&summary.byPhase.receive>0,JSON.stringify(summary))
 return {scope:'Current marketLife on r8deskb static colliders, flat terrain, 90 seconds at 30Hz, 10:54.',eye,info:map.info,summary,events:[...events.values()]}
}
