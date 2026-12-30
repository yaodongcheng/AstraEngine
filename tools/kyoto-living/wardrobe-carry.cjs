// The handoff owner changes. Nothing in the actor's back slot should.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const file=path.join(root,'wardrobe-audit/lantern-b/wardrobe.js.txt')
const hash=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex')
assert.equal(hash(file),'abbf88d7e93399c654a87f6c3945168d568a898257c07d87b84666a7291c58db')
const h=require('../kyoto-actor/humanoid.js').humanoid()
const old=require(file).wardrobe(h),ward=require('./wardrobe.js').wardrobe(h)
const map=require('./district-map.cjs')(path.join(root,'r8deskb/京之町.html'))
const sim=map.create(),capture=JSON.parse(fs.readFileSync(path.join(root,'r8b/greens/report.json'),'utf8'))
const back=(a,w=ward)=>w.dress(a,a.overrides||{}).selected.back||''
const summary={actors:sim.actors.length,slots:{},outfits:0,trials:0,states:0,oldChanges:0,changes:0,restores:0,storedPeople:0}
const result={scope:'R8b captured event replay plus current wardrobe and district at 30 Hz on r8deskb static fixtures. Checks identity, not camera occlusion or cloth dynamics.',summary,observed:[],replay:[],snapshots:[],transitions:[]}
for(const f of capture.frames.filter(f=>['hands12','after','depart'].includes(f.id))){
 const r=f.near.find(q=>q[0]==='R10040')
 result.observed.push({frame:f.id,role:r[2],outfit:r[8],items:r[9]})
}
assert.deepEqual(result.observed.map(r=>r.items.includes('kago')),[false,true,true])
for(const {client,shop,t} of capture.deal){
 const a={...sim.byId.get(client.id),carry:!!client.item,cargo:client.item,activity:client.active,exchange:client.x}
 const b={...sim.byId.get(shop.id),activity:shop.active,exchange:shop.x}
 assert.equal(back(a),'kago')
 assert.equal(back(b),'')
 const row={before:back(a,old),after:back(a),carrier:ward.dress(a).prop,phase:client.x?.holder||client.active}
 if(client.x)assert.deepEqual([ward.dress(a).prop,ward.dress(b).prop].filter(Boolean),['greens'])
 const last=result.replay.at(-1)
 if(!last||Object.entries(row).some(([k,v])=>last[k]!==v))result.replay.push({t,...row})
}
const porter=sim.byId.get('R10040')
const states=[
 {},{cart:true},{carry:true,cargo:'白米'},{carry:true,cargo:'素绢',transaction:'送货'},
 {lantern:true,activity:'巡夜'},{rescue:true,activity:'泼水'},{restWeight:.9},
 {purchaseItem:'青菜'},{transaction:'取货'},...['give','counter','receive'].flatMap(holder=>[true,false].map(giver=>({
  exchange:{giver,holder,committed:holder==='receive',item:'青菜',kind:'送货'}
 })))
]
for(const a of sim.actors){
 const id=back(a)||'none'
 summary.slots[id]=(summary.slots[id]||0)+1
 for(const change of states){
  const next={...a,cart:false,carry:false,...change}
  assert.equal(back(next),back(a),a.uid)
  summary.trials++
 }
}
for(const p of ward.presets)for(const overrides of [{},{back:'kago'},{back:'pack'},{back:null},{tool:'pole',back:'pack'}]){
 const a={...porter,outfit:p.id,overrides}
 for(const change of states){
  assert.equal(back({...a,...change}),back(a))
  summary.outfits++
 }
}
assert.equal(back(sim.byId.get('R10020')),'')
assert.equal(back(sim.byId.get('R10002')),'')
assert(summary.slots.pack>0&&summary.slots.kago>0)
const last=new Map(),snapshots=[]
sim.observer=true
const eye=[...sim.eight[7].at(-1.97,4.22),1.95]
result.eye=eye
for(let f=0;f<1800;f++){
 sim.tick(1/30,eye,10.9,false)
 for(const a of sim.actors){
  const phase=a.exchange?.holder
  const key=[a.carry,a.transaction,a.purchaseItem,phase,a.lantern,a.cart,a.rescue,a.inside?.id,!!(a.restWeight>.03)].join('/')
  const prev=last.get(a.uid)
  if(prev?.key===key)continue
  const now={key,before:back(a,old),after:back(a)}
  if(prev?.before!==now.before&&prev){
   summary.oldChanges++
   result.transitions.push({uid:a.uid,time:sim.clock,prev,...now})
  }
  if(prev?.after!==now.after&&prev)summary.changes++
  last.set(a.uid,now)
  summary.states++
 }
 const a=sim.byId.get('R10040')
 if(a.exchange&&!snapshots.some(x=>x.holder===a.exchange.holder)){
  snapshots.push({holder:a.exchange.holder,data:JSON.stringify(sim.snapshot())})
 }
}
assert(summary.oldChanges>0)
assert.equal(summary.changes,0)
assert(snapshots.length)
for(const {holder,data} of snapshots){
 const saved=JSON.parse(data)
 const row=saved.actors.find(a=>a.uid==='R10040')
 for(const [outfit,overrides,expected] of [[null,null,'kago'],['travel',{back:'pack'},'pack'],['porter',{back:null},'']]){
  Object.assign(row,{outfit,overrides})
  sim.restore(JSON.parse(JSON.stringify(saved)))
  const a=sim.byId.get(row.uid)
  assert.equal(a.exchange.holder,holder)
  assert.equal(back(a),expected)
  for(const actor of sim.actors)if(actor!==a){
   assert.equal(back(actor),last.get(actor.uid).after)
   summary.storedPeople++
  }
  for(let j=0;j<90;j++){
   sim.tick(1/30,eye,10.9,false)
   assert.equal(back(a),expected)
  }
  assert(!a.exchange)
  result.snapshots.push({holder,outfit,overrides,expected,after:back(a)})
  summary.restores++
 }
}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else console.log(summary,result.replay,result.snapshots)
