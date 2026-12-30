// CPU counterpart for the local-ground correction in wardrobeDrapeGLSL.
// Uses sampled palettes, not a different motion implementation. Heights
// compare the same vertex before and after correction in the same frame.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const assert=require('node:assert/strict')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js')
const {wardrobe,wardrobeDrapeGLSL}=require('./wardrobe.js')
const {marketLife}=require('./district.js')
const human=humanoid(),rig=livingRig(require('@astra/engine/animation'),human)
const ward=wardrobe(human)
rig.bindTools(ward.parts)
const hash=p=>crypto.createHash('sha256').update(p).digest('hex')
const fixture=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const baseline=path.join(fixture,'wardrobe-audit/counter-belt/wardrobe.js.txt')
const reference=hash(fs.readFileSync(baseline))
assert.equal(reference,'533da965ca1573cf91d0e7acf7393eca4740c25a036b5e215c4a66ae09e12197')
const earlier=require(baseline).wardrobe(human)
const city=path.join(fixture,'q4/京之町.html')
const {lots,network,free}=require('./district-fixture.cjs')(city)
const sim=marketLife(lots,require('@astra/engine/navigation'),free,()=>0,()=>false,()=>0,network)
sim.reset()
function distribution(w){
 const parts=new Map(w.parts.map(p=>[p.id,p])),sets={},outfits={},uses={},cost=[0,1,2].map(()=>({references:0,vertices:0,triangles:0}))
 for(const a of sim.actors){
  const s=w.dress(a),key=s.items.filter(id=>parts.get(id).slot!=='tool').sort().join('+')
  sets[key]=(sets[key]||0)+1
  outfits[s.preset]=(outfits[s.preset]||0)+1
  for(const id of s.items){
   if(parts.get(id).slot==='tool')continue
   uses[id]=(uses[id]||0)+1
   for(const [l,{v,i}] of parts.get(id).lods.entries()){
    cost[l].references++
    cost[l].vertices+=v.length/18
    cost[l].triangles+=i.length/3
   }
  }
 }
 const counts=Object.values(sets),identicalPairs=counts.reduce((a,b)=>a+b*(b-1)/2,0)
 return {residents:sim.actors.length,distinct:Object.keys(sets).length,peak:Math.max(...counts),identicalPairs,cost,uses,outfits,sets}
}
const before=distribution(earlier),after=distribution(ward)
assert.equal(before.residents,after.residents)
assert.deepEqual(earlier.presets.map(p=>p.id),ward.presets.slice(0,earlier.presets.length).map(p=>p.id))
assert(after.distinct>before.distinct&&after.identicalPairs<before.identicalPairs)
const stats={},samples=[]
const mm=x=>Math.round(x*1e6)/1e3
const clamp=t=>Math.min(1,Math.max(0,t))
function test(m,v,mask,group){
 let raw=Infinity,lifted=Infinity,count=0,below=0,sideways=0
 for(let k=0;k<v.length;k+=18){
  const x=v[k],y=v[k+1],z=v[k+2],part=v[k+8],joint=v[k+9]
  const a=16*joint+2,b=16*v[k+10]+2,t=v[k+11]
  let h=(1-t)*(x*m[a]+y*m[a+4]+z*m[a+8]+m[a+12])+t*(x*m[b]+y*m[b+4]+z*m[b+8]+m[b+12])
  raw=Math.min(h,raw)
  if(h<0)below++
  if(part>=30&&h<.02&&z<.95&&(joint>=28&&joint<=31||joint>=55&&joint<=58||joint===1)){
   if(part===39||part===30&&(joint===1||z>.12&&(mask&8)!==0)){
    const excess=.02-h,s=clamp(excess/.048),settle=s*s*(3-2*s)
    const ridge=.007+.004*Math.cos(36*x+20*z+excess*54)
    sideways=Math.max(sideways,Math.hypot(x*3.1,.36-y)*excess*settle)
    h=(1-settle)*.02/(1+50*excess)+settle*ridge
   }else h=Math.max(0,h)
  }
  lifted=Math.min(h,lifted)
  if(h<0)count++
 }
 assert(Number.isFinite(raw)&&Number.isFinite(lifted))
 const row={raw:mm(raw),corrected:mm(lifted),maxLateral:mm(sideways),below,remaining:count}
 const stat=stats[group]??={frames:0,vertices:0,raw:Infinity,corrected:Infinity,maxLateral:0,below:0,remaining:0}
 stat.frames++;stat.vertices+=v.length/18
 stat.raw=Math.min(stat.raw,row.raw);stat.corrected=Math.min(stat.corrected,row.corrected)
 stat.below+=below;stat.remaining+=count;stat.maxLateral=Math.max(stat.maxLateral,row.maxLateral)
 return row
}
const selected=ward.parts.filter(p=>['skirt','feet'].includes(p.slot)||['hifu','haori','katakake'].includes(p.id))
const seamPairs=[]
for(const p of selected.filter(p=>p.id==='haori'||p.id==='hifu'))for(const [level,{v}] of p.lods.entries()){
 const left=[],right=[]
 for(let k=0;k<v.length;k+=18){
  if(Math.abs(v[k])>1e-6||v[k+1]>=0||v[k+6]!==0)continue
  if(v[k]===0&&Math.abs(v[k+12]-192/255)<1e-6)continue // crest ring, not a panel boundary
  if(v[k]<0)left.push(k)
  else right.push(k)
 }
 assert(left.length>12&&left.length===right.length)
 const keys=[1,2,8,11,12,13,14]
 for(let i=0;i<left.length;i++){
  const a=left[i],b=right[i]
  for(const d of keys)assert(Math.abs(v[a+d]-v[b+d])<1e-6,'Seam drift '+p.id+' L'+level)
  assert(v[a+9]===v[b+9]&&(v[a+10]===v[b+10]||v[a+11]<1e-6))
 }
 seamPairs.push({id:p.id,level,count:left.length})
}
const times=Array.from({length:101},(_,i)=>i<=40?i/20:i<=60?2+(i-40)/5:6+(i-60)/20)
for(const id of [40,41])for(const motion of ['正坐','盘坐','打盹','行走','奔跑','蹲下','坐下']){
 for(const time of times){
  const m=rig.sample({id,motion},time)
  for(const p of selected)for(const [level,{v}] of p.lods.entries()){
   const tag=p.id+':'+motion
   const row=test(m,v,p.slot==='skirt'?8:0,tag)
   samples.push({id,motion,time,part:p.id,level,...row})
  }
 }
}
const summary=s=>({residents:s.residents,distinct:s.distinct,peak:s.peak,identicalPairs:s.identicalPairs,cost:s.cost})
const report={
 scope:'Static equipment sets exclude held tools and dye. Same Q4 lots, current district at reset, no culling. Cost sums per-reference counts if every resident used one level. Not observed render loads. Contact samples are CPU calculations in unscaled local space. No GPU, inter-panel, hand or normal check.',
 reference,city:hash(fs.readFileSync(city)),source:hash(fs.readFileSync(path.join(__dirname,'wardrobe.js'))),
 shader:wardrobeDrapeGLSL(),before,after,stats,seamPairs,times,samples
}
if(process.argv.includes('--json'))console.log(JSON.stringify(report))
else{console.log(summary(before),summary(after));console.table(Object.fromEntries(Object.entries(stats).filter(([,s])=>s.below)))}
for(const [tag,s] of Object.entries(stats))assert.equal(s.remaining,0,tag)
