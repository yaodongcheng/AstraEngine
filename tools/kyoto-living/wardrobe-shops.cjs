// Compare the exact held-item rules in the N1/P1 candidate pages, then
// exercise the new rules against the live district on P1's shop layout.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const hash=data=>require('node:crypto').createHash('sha256').update(data).digest('hex')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {wardrobe}=require('./wardrobe.js')
const {livingRig}=require('./motion.js')
const {marketLife}=require('./district.js')
const human=humanoid(),w=wardrobe(human),rig=livingRig(require('@astra/engine/animation'),human)
rig.bindTools?.(w.parts)
const visits=JSON.parse(read('n1/visits/report.json')).visits
const base={}
for(const name of ['n1','p1']){
 const page=read(name+'/京之町.html')
 const tasks=JSON.parse(page.match(/const tasks=(\{[^\n]+\})/)[1].replaceAll("'",'"'))
 const a=page.indexOf('function handTool(a)'),b=page.indexOf('function dress(a,',a),fn=page.slice(a,b)
 // Execute only this specific locally authored 755-character function.
 assert.equal(hash(fn),'94a7f61cd81c5e634ed717648d8f53beb26b02d9af4b7ce00eaaafc81a51e9f8')
 const tool=new Function('return '+fn)()
 base[name]={page:hash(page),source:hash(fn),tasks,tool}
}
assert.deepEqual(base.n1.tasks,base.p1.tasks)
const {lots,network,free}=require('./district-fixture.cjs')(path.join(root,'p1/京之町.html'))
const sim=marketLife(lots,require('@astra/engine/navigation'),free,()=>0,()=>false,()=>0,network)
sim.reset()
const shops=[...sim.eight,sim.horse]
assert.equal(shops.length,9)
const n1=visits.map(({b,hello,state})=>{
 assert.equal(hello.talk,b.uid)
 const owner=shops.find(s=>s.id===b.uid).owner
 const prop=row=>base.n1.tool({...owner,...row})
 assert.equal(prop(hello),'')
 return {shop:b.name,uid:b.uid,greet:hello.greet,task:hello.activity,whenGreeting:prop(hello),after:state.activity,work:state.work,afterTool:prop(state)}
})
const duties=[],counter=[],live={},milestones=[]
function pose(a,suit){
 const p=w.parts.find(p=>p.id===suit.prop)
 assert(p&&p.slot==='tool')
 const range={samples:0,minZ:Infinity,maxZ:-Infinity,centreY:0,visibilitySpan:0}
 for(let f=0;f<12;f++){
  const m=rig.sample({...a,suit,handTool:suit.tool},f*.137)
  const v=p.v
  let front=-Infinity,back=Infinity,lo=Infinity,hi=-Infinity
  for(let k=0;k<v.length;k+=18){
   const j=v[k+9]*16
   assert.equal(v[k+11],0)
   const q=d=>m[j+d]*v[k]+m[j+4+d]*v[k+1]+m[j+8+d]*v[k+2]+m[j+12+d]
   const y=q(1),z=q(2)
   assert(Number.isFinite(y)&&Number.isFinite(z))
   front=Math.max(front,y);back=Math.min(back,y)
   lo=Math.min(lo,z);hi=Math.max(hi,z)
  }
  range.minZ=Math.min(range.minZ,lo);range.maxZ=Math.max(range.maxZ,hi)
  range.samples++;range.centreY+=(front+back)/24;range.visibilitySpan+=(hi-lo)/12
 }
 return range
}
for(const [i,b] of shops.entries()){
 const owner=b.owner
 live[b.type]={}
 for(const activity of base.p1.tasks[b.type]){
  const a={...owner,activity,work:1,greet:0}
  const s=w.dress(a),before=base.n1.tool(a)
  assert.equal(base.p1.tool(a),before)
  assert(s.items.includes(s.prop)&&s.prop===s.selected.tool)
  const paused=w.dress({...a,greet:.11})
  assert.equal(paused.tool,'')
  assert.equal(w.dress({...a,work:.4}).tool,'')
  assert.equal(w.dress({...a,greet:.09}).prop,s.prop)
  duties.push({featured:i<8,type:b.type,activity,before,prop:s.prop,pose:s.tool,range:pose(a,s)})
 }
 for(const transferType of ['送货','采购','取货',null]){
  const a={...owner,activity:'交接',work:.1,greet:.49,handoff:.99,transferType,transferItem:b.item}
  const s=w.dress(a)
  assert.equal(!!s.prop,transferType==='采购'||transferType==='取货')
  counter.push({type:b.type,transferType,item:b.item,prop:s.prop,pose:s.tool})
 }
}
const street=[-10,-198,1.61]
const npc={samples:0,duplicate:0,bothEmpty:0,single:0,examples:[],byDirection:{}}
for(let i=0;i<1500;i++){
 sim.tick(.12,street,10.5,false)
 for(const b of shops){
  const a=b.owner
  if(a.transferType&&a.customer&&a.activity==='交接'){
   const guest=sim.byId.get(a.customer)
   if(guest){
    const shopItem=w.dress(a).prop,guestItem=w.dress(guest).prop
    const status=shopItem&&guestItem?'duplicate':shopItem||guestItem?'single':'bothEmpty'
    npc.samples++;npc[status]++
    const counter=npc.byDirection[a.transferType]??={duplicate:0,single:0,bothEmpty:0}
    counter[status]++
    if(counter[status]===1)npc.examples.push({time:sim.clock,shop:b.type,owner:a.uid,transferType:a.transferType,transferItem:a.transferItem,guest:guest.uid,cargo:guest.cargo,shopItem,guestItem,status})
   }
  }
  if(a.work<=.4||a.greet>.1||!base.p1.tasks[b.type].includes(a.activity))continue
  const s=w.dress(a)
  assert(s.prop)
  live[b.type][a.activity]=s.prop
 }
 if(i%500===499)milestones.push({seconds:(i+1)*.12,slots:sim.eight.reduce((n,b)=>n+Object.keys(live[b.type]).length,0)})
}
const workSeen=sim.eight.reduce((n,b)=>n+Object.keys(live[b.type]).length,0)
const transactions=[]
function sample(b){
 const a=b.owner,s=w.dress(a)
 return {time:+sim.clock.toFixed(3),activity:a.activity,prop:s.prop,pose:s.tool,greet:a.greet,work:a.work,handoff:a.handoff,transferType:a.transferType,transferItem:a.transferItem}
}
function transaction(b,kind){
 const a=b.owner,eye=[a.x,a.y,1.61]
 const step=()=>sim.tick(1/30,eye,10.5,false)
 for(let i=0;i<24;i++)step()
 assert.equal(sim.closest?.uid,b.id)
 sim.talk=a
 const before=sample(b)
 assert(before.greet>.8&&!before.prop)
 const deal=sim.trade(kind)
 assert(deal.ok,b.type+' '+deal.reason)
 const history=[]
 for(let i=0;i<43;i++){step();history.push(sample(b))}
 const peak=history.reduce((a,b)=>a.handoff>b.handoff?a:b)
 assert.equal(peak.activity,'交接')
 assert.equal(peak.transferItem,deal.item)
 assert.equal(!!peak.prop,kind!=='deliver')
 assert(!sim.basket.pending&&!history.at(-1).prop)
 let resumed=null
 for(let i=0;i<250;i++){
  sim.tick(1/30,street,10.5,false)
  const state=sample(b)
  if(state.work>.4&&state.greet<=.1&&state.prop&&state.activity!=='交接'){resumed=state;break}
 }
 transactions.push({type:b.type,kind,deal,before,peak,last:history.at(-1),resumed,history})
 assert(resumed,b.type+' did not resume')
}
for(const b of sim.eight){sim.reset(30);transaction(b,'buy')}
sim.reset(30)
transaction(sim.eight[0],'take')
transaction(sim.eight.find(b=>b.id===sim.basket.parcel.targetUid),'deliver')
const first=duties.filter(x=>x.featured)
const summary={shops:8,slots:first.length,n1p1:first.filter(x=>x.before).length,now:first.filter(x=>x.prop).length,workSeen,visits:n1.length,transactions:transactions.length,poses:duties.length*12}
const result={scope:'N1 visits from archived report. Identical N1 and P1 held-item rules at work=1, greet=0. New rule pose envelopes use L0 and do not prove camera visibility. Live tick uses current district and P1 placement with flat ground. Horse stable reported separately from eight.',summary,base,n1,duties,counter,live,milestones,npc,transactions}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else{console.log(summary,live);console.table(duties.map(({type,activity,before,prop,pose})=>({type,activity,before,prop,pose})))}
