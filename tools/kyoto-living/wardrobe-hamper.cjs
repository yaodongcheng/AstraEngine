// Replay the actual R21030 route against the pre-basket and active meshes.
// No tokens are fabricated for the actor's first consignment.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const human=require('../kyoto-actor/humanoid.js').humanoid()
const {createMeshQuery}=require('@astra/engine/mesh-query')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const base=path.join(root,'wardrobe-audit/comb-a/wardrobe.js.txt')
const hash=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex')
assert.equal(hash(base),'92ed481b29ac4c5fdb7826f1290f5cde9b937cd649330992dc579cc6a78cfc05')
const before=require(base).wardrobe(human),ward=require('./wardrobe.js').wardrobe(human)
const map=require('./district-map.cjs')(path.join(root,'r21/京之町.html'))
const sim=map.create(),a=sim.byId.get('R21030'),read=name=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8'))
assert.equal(read('r21/sources.json').modules['wardrobe.js'],hash(base))
sim.observer=true
const observed=read('r19/pack/report.json').frames.map(({id,trail})=>({id,uid:trail[0],activity:trail[3],items:trail[9]}))
assert(observed.every(f=>f.uid===a.uid))
assert(observed[0].items.includes('pole')&&observed.find(f=>f.id==='move6').items.includes('crate'))
assert(observed.find(f=>f.id==='move27').items.includes('crate'))
const geometry=ward.parts.find(p=>p.id==='hamper').lods.map(({v,i},level)=>{
 const coords=[],grips=[],support=[],lid=[]
 for(let k=0;k<v.length;k+=18){
  assert.equal(v[k+9],human.index.ik_hand_gun)
  assert.equal(v[k+11],0)
  coords.push(v[k],v[k+1],v[k+2])
 }
 const query=createMeshQuery(coords,i)
 // Use the same three grip depths as the walk, desk and direct handoff.
 for(const s of [-1,1])for(const y of [0,-.073,-.130])for(let z=-.042;z<=.0421;z+=.014){
  const hit=query.cast([s*.28,.37+y,1.02+z],[0,.37+y,1.02+z])
  assert(hit)
  grips.push(280*(1-hit.t)-211)
 }
 // Include the two inspection strokes. Both are on the top panel.
 for(let x=-.18;x<=.18001;x+=.015)for(let y=.240;y<=.5001;y+=.01){
  const low=query.cast([x,y,.85],[x,y,.90]),high=query.cast([x,y,1.2],[x,y,1.13])
  assert(low&&high)
  support.push(850+50*low.t)
  lid.push(1200-70*high.t)
 }
 const range=arr=>[Math.min(...arr),Math.max(...arr)].map(x=>+x.toFixed(4))
 assert(grips.every(d=>Math.abs(d)<2.4))
 assert(support.every(z=>Math.abs(z-874)<.01))
 return {level,vertices:v.length/18,triangles:i.length/3,bytes:v.byteLength+i.byteLength,
  gripRays:grips.length,gripDeviationMM:range(grips),floorRays:support.length,floorMM:range(support),lidMM:range(lid)}
})
const summary={actors:sim.actors.length,start:0,frames:0,oldPole:0,oldCrate:0,loaded:0,empty:0,contact:0,desks:0,phases:{},restores:0}
const changes=[],saves=[],stamps=new Set(),draw=(p,w=ward)=>w.dress(p,p.overrides||{})
const initial=[]
for(const p of sim.actors)if(p.carry&&p.cargo==='竹笼'&&!p.cart){
 const s=draw(p)
 assert.equal(s.prop,'hamper')
 assert.equal(s.tool,'crate')
 initial.push(p.uid)
 summary.start++
}
assert(initial.includes(a.uid))
assert.equal(ward.exchange('竹笼').prop,'hamper')
const toolIds=new Set(ward.parts.filter(p=>p.slot==='tool').map(p=>p.id))
function pair(p,world){
 const q=p.exchange&&world.byId.get(p.exchange.peer)
 const first=draw(p),second=q&&draw(q)
 if(q){
  assert.equal(p.exchange.item,'竹笼')
  assert.equal(q.exchange.item,p.exchange.item)
  assert.deepEqual([...first.items,...second.items].filter(k=>toolIds.has(k)),['hamper'])
  assert.equal(first.exchangeProp,'hamper')
  assert.equal(second.exchangeProp,'hamper')
  assert.equal(first.exchangeBase,.146)
 }
 assert.equal(first.prop,p.carry?'hamper':'')
 assert.equal(first.tool,p.carry?'crate':'')
 return [first.prop,second?.prop]
}
for(let n=0;n<=30*96;n++){
 const e=a.exchange,prior=draw(a,before).prop,[prop,other]=pair(a,sim)
 if(a.carry){
  assert.equal(a.cargo,'竹笼')
  for(const tool of ['pole',null,'crate'])assert.equal(ward.dress(a,{tool}).prop,'hamper')
  summary.loaded++
 }else summary.empty++
 if(prior==='pole')summary.oldPole++
 if(prior==='crate')summary.oldCrate++
 const stage=e?e.kind+'-'+e.holder:a.carry?a.inside?'店内携带':'街上携带':'空手'
 if(e)summary.contact++
 if(e?.holder==='counter')summary.desks++
 summary.phases[stage]=(summary.phases[stage]||0)+1
 const row={stage,activity:a.activity,shop:a.inside?.type,transaction:a.transaction,item:e?.item||a.cargo,prior,prop,other}
 if(!changes.length||Object.entries(row).some(([k,v])=>v!==changes.at(-1)[k])){
  changes.push({n,t:+(n/30).toFixed(4),...row})
 }
 if(!stamps.has(stage)){
  const copy=map.create()
  copy.restore(JSON.parse(JSON.stringify(sim.snapshot())))
  assert.deepEqual(pair(copy.byId.get(a.uid),copy),[prop,other])
  stamps.add(stage);saves.push({stage,n});summary.restores++
 }
 summary.frames++
 if(n<30*96)sim.tick(1/30,[a.x,a.y,1.95],10.9,false)
}
for(const stage of ['送货-give','送货-counter','送货-receive','取货-give','取货-receive'])assert(summary.phases[stage]>0,stage)
assert(a.carry&&!a.inside&&summary.oldCrate&&summary.oldPole)
const result={scope:'R19 pack captures and current district on R21 static layout at 10:54, fair, observer at [R21030.x,y,1.95]. 30Hz 96s. Geometry in local mm. Grip rays check the basket side envelope, not every finger. CPU only.',summary,
 hashes:{baseline:hash(base),current:hash(path.join(__dirname,'wardrobe.js'))},geometry,initial,changes,saves,observed}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else console.log(summary,geometry,changes)
