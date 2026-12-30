// A fixture or a displayed delivery already owns its mesh. Check all
// renderable hand slots on each side of the new inspection interval.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const city=require('./district-map.cjs')(path.join(root,'r10/京之町.html')),sim=city.create()
const h=require('../kyoto-actor/humanoid.js').humanoid(),ward=require('./wardrobe.js').wardrobe(h)
const rig=require('./motion.js').livingRig(require('@astra/engine/animation'),h)
rig.bindTools(ward.parts);rig.linkActors(sim.byId)
const stations={anvil:'hammer',herbs:'pestle',rice:'',silk:'',greens:''}
const carriers=new Set(ward.parts.filter(p=>p.slot==='tool').map(p=>p.id))
const counts={overrides:0,postDelivery:0,instances:0,display:0,inspection:0,station:0,enRoute:0,poses:0,exchange:0,duplicates:0}
const replay={},logs=[],byShop={}
const eye=[...sim.eight[0].at(-1.96,4.05),1.95]
const result={scope:'R10 saved observations plus current district on the R10 static map. Fixed 10:54, 30 Hz, 90s, flat ground. Assembly and pose metadata only. No image synthesis or pixel coverage.',eye,info:city.info,replay,counts,byShop,logs}
for(const id of ['rice','greens']){
 const r=JSON.parse(fs.readFileSync(path.join(root,'r10',id,'report.json'),'utf8'))
 const s=replay[id]={records:r.deal.length,shown:0,sameMesh:0,corrected:0,atDeparture:null}
 for(const {shop,latest,counter,t} of r.deal){
  if(!counter||!shop.prop||shop.x)continue
  const owner=sim.byId.get(shop.id)
  const a={...owner,activity:shop.active,work:1,biz:{...owner.biz,exchangeDesk:true,showItem:()=>latest}}
  const before=shop.prop,after=ward.dress(a).prop
  s.shown++
  if(before===counter.prop)s.sameMesh++
  if(!after)s.corrected++
  s.atDeparture={time:t,active:shop.active,item:latest,shown:counter.prop,before,after}
  assert.notEqual(after,counter.prop)
  if(id==='greens'&&before==='turnip')assert.equal(after,'')
 }
}
assert(replay.rice.sameMesh>0)
for(const item of ['白米','素绢','青菜','铁钉','折扇'])for(const prop of [null,'sack','bolt','greens','lantern','hammer','pestle','parcel']){
 const a={id:31,rank:0,role:'米铺经营者',work:1,activity:'点米袋',biz:{type:'米铺',exchangeDesk:true,showItem:()=>item}}
 for(const [kind,expect] of Object.entries(stations)){
  const s=ward.dress({...a,station:{kind}},{tool:prop})
  assert.equal(s.prop,expect)
  assert(!s.selected.fixture)
  counts.overrides++
 }
 const s=ward.dress({...a,inspection:{item}},{tool:prop})
 assert(!s.tool&&!s.prop&&!s.items.some(id=>carriers.has(id)))
 assert.equal(s.inspectionProp,ward.exchange(item).prop)
 assert.equal(s.inspectionBase,ward.exchange(item).base)
 counts.overrides++
}
const benches=sim.shops.filter(b=>b.owner&&b.worksite)
assert(benches.length>=5)
sim.observer=true
const last=new Map()
for(let f=0;f<90*30;f++){
 sim.tick(1/30,eye,10.9,false)
 for(const b of benches){
  const a=b.owner,s=ward.dress(a,a.overrides||{}),q=a.inspection,job=a.station
  const row=byShop[b.type]??={id:b.id,worksite:b.worksite.kind,inspect:0,tasks:{},posted:0,arrival:[],completed:0}
  const item=!a.exchange&&b.exchangeDesk&&b.stock?b.showItem():null
  const shown=item?ward.exchange(item):null
  const mode=a.exchange?'handoff':q?'check':job?'bench':a.assignmentTime<0&&a.assignment?'enRoute':'other'
  const before=last.get(a.uid)
  if(before?.mode!==mode||before.item!==item||before.task!==a.activity||before.prop!==s.prop){
   const snap={clock:sim.clock,shop:b.type,task:a.activity,mode,item,prop:s.prop,shown:shown?.prop}
   logs.push(snap)
   last.set(a.uid,snap)
   if(before?.mode==='handoff'&&mode!=='handoff'&&shown)counts.postDelivery++
   if(mode==='check'&&before?.mode!=='check')row.arrival.push({clock:sim.clock,item})
   if(before?.mode==='check'&&mode!=='check')row.completed++
  }
  counts.instances++
  if(shown){
   counts.display++;row.posted++
   if(shown.prop===s.prop)counts.duplicates++
   assert.notEqual(shown.prop,s.prop,JSON.stringify(last.get(a.uid)))
  }
  if(q){
   assert(!a.exchange&&!job&&!s.selected.tool&&!s.tool&&!s.prop)
   assert.equal(q.item,item)
   assert.deepEqual(q.anchor,b.exchangeDesk.anchor)
   assert.equal(s.inspectionProp,shown.prop)
   assert.equal(s.inspectionBase,shown.base)
   counts.inspection++;row.inspect++
  }
  if(job){
   assert.equal(s.prop,stations[job.kind])
   assert.deepEqual(job.top,b.worksite.top)
   assert(!s.selected.fixture&&!q&&!a.exchange)
   row.tasks[a.activity]=(row.tasks[a.activity]||0)+1
   counts.station++
  }
  if(mode==='enRoute'){
   assert.equal(s.prop,'',JSON.stringify(last.get(a.uid)))
   counts.enRoute++
  }
  if(a.exchange){
   const peer=sim.byId.get(a.exchange.peer)
   const other=ward.dress(peer,peer.overrides||{})
   assert.deepEqual([s.prop,other.prop].filter(Boolean),[ward.exchange(a.exchange.item).prop])
   counts.exchange++
  }
  if((job||q)&&f%5===0){
   const m=rig.sample({...a,suit:s,handTool:s.tool},sim.clock)
   assert(m.every(Number.isFinite))
   counts.poses++
  }
 }
}
for(const name of ['米铺','绢铺','青物','铁匠铺']){
 const s=byShop[name]
 assert(s?.inspect>0&&s.completed>0&&Object.keys(s.tasks).length>0,JSON.stringify({name,s,counts}))
}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else console.log(replay,counts,byShop)
