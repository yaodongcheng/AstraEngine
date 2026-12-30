// Dependency-free outfit, mesh and rig checks. Commercial studies are not required.
const assert=require('node:assert/strict')
const anim=require('@astra/engine/animation')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js')
const {wardrobe}=require('./wardrobe.js')
const human=humanoid(),rig=livingRig(anim,human)
const locks=process.argv.includes('--locks')
const parasols=process.argv.includes('--parasols')
const bundle=process.argv.includes('--bundle')
const {presets,parts,slots,dress}=wardrobe(human,process.argv.includes('--distinct'),process.argv.includes('--rites'),process.argv.includes('--yoke'),locks,parasols,bundle)
rig.bindTools?.(parts)
const ids=new Map(parts.map(p=>[p.id,p]))
assert.equal(ids.size,parts.length)
assert.equal(new Set(presets.map(p=>p.id)).size,presets.length)
assert.throws(()=>wardrobe({...human,unit:.01}))
assert.throws(()=>dress({outfit:0},{head:'crate'}))
assert.throws(()=>dress({outfit:0},{tool:'missing'}))
const groups={},tables=[0,1,2].map(()=>({vertices:0,triangles:0,bytes:0}))
function valid(suit){
 const used=new Set()
 for(const id of suit.items){
  const part=ids.get(id)
  assert(part&&slots[part.slot]&&!used.has(part.slot))
  assert.equal(suit.selected[part.slot],id)
  used.add(part.slot)
 }
 assert(!suit.selected.back||!['yari','yumi'].includes(suit.selected.weapon))
 assert(!suit.selected.torso||!suit.selected.waist)
 assert(!suit.selected.shoulder||!['haori','hifu'].includes(suit.selected.torso))
 assert(!suit.selected.shoulder||suit.selected.neck!=='katakake')
 assert.equal(!!suit.hideHair,!!ids.get(suit.selected.head)?.hideHair)
 assert(suit.color.every(x=>x>=0&&x<=1))
}
for(const [i,p] of presets.entries()){
 groups[p.group]=(groups[p.group]||0)+1
 const basic=dress({outfit:i})
 assert.deepEqual(basic.items,locks&&!p.selected.head?[...p.items,p.group==='女性町人'?'maru':'motodori']:p.items)
 assert.deepEqual(basic.color,p.color)
 assert.equal(dress({outfit:p.id}).preset,p.id)
 valid(basic)
 for(const q of parts){
  if(q.slot==='sling'){
   assert(!Object.keys(slots).includes(q.slot))
   const pack={item:'细绢',phase:'worn',elapsed:1.45,duration:1.45}
   const worker={outfit:p.id,pack}
   assert(!dress({...worker,motion:'静立'},{sling:q.id}).items.includes(q.id))
   const worn=dress(worker)
   assert.equal(worn.packed,'bolt')
   assert.equal(worn.items.filter(x=>x==='bolt').length,1)
   assert.equal(worn.items.filter(x=>x===q.id).length,1)
   assert(!dress(worker,{tool:''}).items.includes(q.id))
   continue
  }
  if(q.slot==='yoke'){
   assert(!Object.keys(slots).includes(q.slot))
   assert(!dress({outfit:p.id,motion:'静立'},{yoke:q.id}).selected.yoke)
   const carried=dress({outfit:p.id,id:10020,role:'脚夫',carry:true,cargo:'靛布',yoke:{phase:'carry'}})
   valid(carried)
   assert(carried.items.includes(q.id)&&carried.items.includes('bolt'))
   continue
  }
  const next=dress({outfit:p.id,motion:'静立'},{[q.slot]:q.id})
  assert(next.items.includes(q.id)||next.suppressed.includes(q.id))
  valid(next)
  assert(!dress({outfit:p.id},{[q.slot]:null}).selected[q.slot])
 }
}
assert(Object.keys(groups).length>=8&&Object.values(groups).every(n=>n>=3))
for(const p of parts){
 assert.equal(p.lods.length,3)
 assert.equal(p.v,p.lods[0].v)
 assert.equal(p.i,p.lods[0].i)
 for(const [j,{v,i}] of p.lods.entries()){
  assert(v instanceof Float32Array&&i instanceof Uint32Array)
  assert(v.length%18===0&&i.length%3===0&&i.length>0)
  assert(i.every(h=>h*18<v.length))
  assert(j===0||i.length<=p.lods[j-1].i.length)
  assert(v.every(Number.isFinite))
  for(let k=0;k<v.length;k+=18){
   assert(Math.abs(Math.hypot(...v.subarray(k+3,k+6))-1)<.00001)
   const pillow=p.id==='bedding'&&v[k+8]===44
   const page=p.id==='ledger'&&[45,46,47].includes(v[k+8])
   assert(v[k+8]>=30&&v[k+8]<=39||p.id==='lantern'&&[42,43].includes(v[k+8])||pillow||page||p.id==='parasol'&&v[k+8]===49)
   if(page)assert(v[k+9]===human.index.ik_hand_l&&v[k]>=-.166&&v[k]<=-.040&&v[k+1]<.081)
   if(pillow)assert(v[k+9]===human.index.root&&Math.abs(v[k])<.2&&Math.abs(v[k+1]-.662)<.16)
   for(let q of [k+9,k+10])assert(Number.isInteger(v[q])&&v[q]>=0&&v[q]<human.n)
   assert(v.subarray(k+11,k+15).every(x=>x>=0&&x<=1))
  }
  const t=tables[j]
  t.vertices+=v.length/18;t.triangles+=i.length/3;t.bytes+=v.byteLength+i.byteLength
 }
}
const tools={'搬箱':'crate','搬运米袋':'sack','提桶':'bucket','扫地':'broom','研药':'pestle','锻打':'hammer','锄地':'hoe','记账':'ledger','展开绢布':'bolt','称米':'masu','展扇':'fan','挑担':'pole'}
for(const [motion,kind] of Object.entries(tools)){
 const a={id:10,motion,carry:true}
 a.handTool=dress(a).tool
 assert.equal(a.handTool,kind)
 for(let i=0;i<18;i++)assert(rig.sample(a,i/12).every(Number.isFinite))
}
assert.equal(dress({activity:'记账',work:1}).tool,'ledger')
for(const [motion,fixture,top] of [['坐下','stool',.389],['起身','stool',.389],['锻打','anvil',.963]]){
 const s=dress({motion})
 assert.equal(s.selected.fixture,fixture)
 assert.equal(s.tool,fixture==='anvil'?'hammer':'')
 assert.equal(dress({activity:motion,work:1}).selected.fixture,undefined)
 for(const {v} of ids.get(fixture).lods){
  let high=-Infinity
  for(let k=0;k<v.length;k+=18){
   assert.equal(v[k+9],human.index.root)
   high=Math.max(high,v[k+2])
  }
  assert(Math.abs(high-top)<.001)
 }
}
assert.equal(dress({activity:'记账',work:1,greet:1}).tool,'')
assert.equal(dress({activity:'记账',work:1,cart:true}).tool,'')
const watch={id:110,role:'足轻',activity:'巡夜',lantern:true}
assert.equal(dress(watch).prop,'lantern')
assert.equal(dress({...watch,activity:'泼水',rescue:true}).prop,'bucket')
assert.equal(dress({...watch,activity:'记账',work:1}).prop,'ledger')
assert.equal(dress({...watch,carry:true,cargo:'青菜'}).prop,'greens')
for(const blocked of [{cart:true},{restWeight:.1},{transaction:'采购'},{rescue:true},{lantern:false}])assert.equal(dress({...watch,...blocked}).prop,'')
assert.equal(dress({outfit:'town',carry:true,id:0}).tool,'crate')
assert.equal(dress({outfit:'town',carry:true,id:1}).tool,'sack')
assert.equal(dress({id:10020,role:'脚夫',carry:true}).tool,'pole')
assert.equal(dress({id:10020,role:'脚夫',carry:false}).tool,'')
const rest={id:10020,role:'脚夫',carry:true,restWeight:.031}
assert.equal(dress(rest).tool,'')
assert.equal(dress(rest,{tool:'sack'}).tool,'')
assert.equal(rest.carry,true)
assert.equal(dress({...rest,restWeight:.03}).tool,'pole')
for(const [cargo,prop] of Object.entries({竹笼:'hamper',白米:'sack',素绢:'bolt',青菜:'greens',芜菁:'greens',木札:'parcel',陶碗:'crate'})){
 const courier={id:10000,carry:true,cargo,role:'送货人'}
 assert.equal(dress(courier).prop,prop)
 assert.equal(dress({...courier,cart:true}).prop,'')
 assert.equal(dress({...courier,activity:'交接',handoff:.9}).prop,prop)
 assert.equal(dress({...courier,carry:false}).prop,'')
}
assert.equal(dress({id:2,role:'米铺经营者'}).preset,'rice')
const merchants=['米铺','座','大商家','绢铺','纸扇铺','药铺','旅宿','青物'].map((type,special)=>{
 const a={rank:0,id:[31,55,107,111,258,263,280,62][special],role:type+'经营者',sex:[3,6,7].includes(special)?'女':'男',biz:{special,type}}
 const s=dress(a)
 valid(s)
 assert.deepEqual(dress({...a,outfit:'town'}).items,presets[0].items)
 return {type,items:s.items}
})
assert.equal(new Set(merchants.map(m=>m.items.slice().sort().join('+'))).size,8)
for(const [shop,keyword] of [['座','hifu'],['大商家','haori'],['绢铺','kasane'],['药铺','katakake']]){
 assert(merchants.find(m=>m.type===shop).items.includes(keyword))
}
for(let id=0;id<128;id++){
 const actor={id,role:'町人',sex:'女',age:62}
 const old=dress(actor)
 assert(!old.selected.sleeves)
 assert.deepEqual(old.items,dress({...actor,activity:'归家',restWeight:.5}).items)
 assert(dress({...actor,outfit:'ume'}).items.includes('furisode'))
}
assert.equal(dress({outfit:'ume'}).mask,1|2|4|8|16|32|128|256)
assert.equal(dress({outfit:'ume'},{waist:'',skirt:'',feet:'',sleeves:''}).mask,0)
assert.equal(dress({outfit:'drape'}).mask&4,0)
assert.equal(dress({outfit:'town'},{torso:'aka',waist:'obi'}).selected.waist,undefined)
assert.equal(dress({outfit:'town'},{face:'menpo',beard:'hige'}).selected.beard,undefined)
assert.equal(dress({outfit:'ronin'},{beard:''}).hideBeard,true)
assert(dress({outfit:'mounted'}).hideHair&&dress({outfit:'mounted'}).hideBeard)
assert(!dress({outfit:'mounted'},{head:null}).hideHair)
console.log(JSON.stringify({bones:human.n,presets:presets.length,groups,slots:Object.keys(slots).length,parts:parts.length,tables,swapTests:parts.length*presets.length,toolPoses:18*Object.keys(tools).length,merchants},null,2))
