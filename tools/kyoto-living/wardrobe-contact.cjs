// A directed edge-to-triangle contact probe. Compares the original N garment
// and hand triangles with each wearable edge after the production pose sample.
// Reports seam contacts too. This cannot prove complete collision freedom.
const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const anim=require('@astra/engine/animation')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {link}=require('../kyoto-actor/bind.cjs')
const {compile}=require('../kyoto-actor/cloth.cjs')
const {livingRig}=require('./motion.js')
// Optional P1 control. Only accept the exact local authoring module archived
// with the P1 city. Use the current rig for both sides of this comparison.
const prior=process.argv.includes('--p1')
const legacyBack=process.argv.includes('--prior-back'),carry=process.argv.includes('--carry')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const file=prior?path.join(root,'wardrobe-audit/weave-p1/wardrobe.js.txt'):legacyBack?path.join(root,'wardrobe-audit/lantern-b/wardrobe.js.txt'):path.join(__dirname,'wardrobe.js')
const moduleHash=require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')
if(prior)assert.equal(moduleHash,'feb0a7329d17a6af258bbbec14d4709851b8af248622960e60e1f6eb2749bebe')
if(legacyBack)assert.equal(moduleHash,'abbf88d7e93399c654a87f6c3945168d568a898257c07d87b84666a7291c58db')
const {wardrobe,wardrobeTailor}=require(file)
const h=humanoid(),rig=livingRig(anim,h),w=wardrobe(h)
rig.bindTools?.(w.parts)
const n=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01')
const {pieces}=JSON.parse(fs.readFileSync(path.join(n,'n','inputs.json')))
const img=fs.readFileSync(path.join(n,'workwear.png'))
const cloth=compile(require(path.join(n,'cut-m.cjs')),img.readUInt32BE(16),img.readUInt32BE(20))
assert.deepEqual(cloth.pieces,pieces)
link(cloth.v,12,h,pieces)
const body=new Float32Array(cloth.v.buffer,cloth.v.byteOffset,cloth.v.length/4)
const indices=new Uint32Array(cloth.i.buffer,cloth.i.byteOffset,cloth.i.length/4)
const tailorLevel=process.argv.includes('--baseline')?0:2
wardrobeTailor(body,pieces,tailorLevel)
const maskByName={Kinchaku:1,PurseCord:1,PurseLoop:1,Knot:2,Obi:4,Trousers:8,Waraji:16,Tabi:32,Sole:32,Kosode:64,Sleeve:128,Skirt:256}
const names=[],masks=[]
for(const p of pieces)for(let k=p.first;k<p.first+3*p.triangles;k+=3){
 const start=p.base,end=start+p.count
 for(let j=k;j<k+3;j++)assert(start<=indices[j]&&indices[j]<end)
 names[k/3]=p.name;masks[k/3]=maskByName[p.name]||0
}
function skin(v,stride,palette){
 const result=new Float32Array(3*v.length/stride)
 for(let k=0,o=0;k<v.length;k+=stride){
  const x=v[k],y=v[k+1],z=v[k+2],A=v[k+9]*16,B=v[k+10]*16,t=v[k+11]
  for(let j=0;j<3;j++){
   const a=A+j,b=B+j
   result[o++]=(1-t)*(x*palette[a]+y*palette[a+4]+z*palette[a+8]+palette[a+12])+t*(x*palette[b]+y*palette[b+4]+z*palette[b+8]+palette[b+12])
  }
 }
 return result
}
const items=new Map(w.parts.map(p=>{
 const edges=new Map(),i=p.i
 for(let k=0;k<i.length;k+=3)for(let j=0;j<3;j++){
  const a=i[k+j],b=i[k+(j+1)%3]
  if(a!==b)edges.set(Math.min(a,b)*p.v.length+Math.max(a,b),[a,b])
 }
 return [p.id,{p,edges:[...edges.values()]}]
}))
const filter=process.argv.find(a=>a.startsWith('--only='))?.slice(7)?.split(',')
const probed=['parcel','quilt','greens','coins','herbal','herbs','turnip','rag','rein','ribs','folded','swatch','slips']
const stats={},frames=[],poses=['静立','行走','奔跑','行礼','蹲下','坐下','指向','扫地','锄地','搬箱','搬运米袋','展开绢布','记账','锻打','提桶','研药','称米','展扇','挑担',...(!prior?probed:[])]
function* samples(){
 if(!carry){
  for(const motion of poses)for(const time of motion==='静立'?[0]:[.15,.63,1.12,1.55])yield {motion,time}
  return
 }
 const capture=JSON.parse(fs.readFileSync(path.join(root,'r8b/greens/report.json'),'utf8'))
 const sim=require('./district-map.cjs')(path.join(root,'r8deskb/京之町.html')).create()
 const map=new Map()
 rig.linkActors(map)
 for(const {client,shop,t} of capture.deal){
  if(!client.x)continue
  for(const r of [client,shop]){
   const [x,y,z,angle]=r.pos
   const a={...sim.byId.get(r.id),exchange:r.x,x,y,z,angle,activity:r.active,carry:!!r.item,cargo:r.item,lod:0}
   a.suit=w.dress(a)
   a.handTool=a.suit.tool
   map.set(a.uid,a)
  }
  yield {motion:'交接',time:t,person:map.get(client.id)}
 }
 for(const activity of ['巡夜','查铺','报更','换更','送货','采购'])for(let j=0;j<12;j++){
  const lamp=!['采购','送货'].includes(activity)
  const a={...sim.byId.get('R10040'),activity,phase:j/12,speed:1.14,strength:1,carry:!lamp,lantern:lamp,cargo:lamp?null:activity==='送货'?'白米':'青菜'}
  a.suit=w.dress(a);a.handTool=a.suit.tool
  yield {motion:activity,time:j/12,person:a}
 }
}
for(const {motion,time,person} of samples()){
 const shop=probed.includes(motion)
 const a=person||(shop?{id:40,rank:0,work:1,activity:'整理陈列'}:{id:40,motion})
 const {tool:hand,selected}=a.suit=person?.suit||w.dress(a,shop?{tool:motion}:{})
 a.handTool=hand
 const palette=rig.sample(a,time),xyz=skin(body,12,palette)
 const byMask=new Map(),results={}
 const occurrences=carry?['kago','pack']:hand?[selected.tool]:[...items.keys()].filter(id=>!['fixture','tool'].includes(items.get(id).p.slot))
 if(selected.fixture)occurrences.push(selected.fixture)
 if(filter&&!occurrences.some(id=>filter.includes(id)))continue
 for(const id of occurrences){
  if(filter&&!filter.includes(id))continue
  const {p,edges}=items.get(id)
  const {mask}=w.dress({outfit:'town'},{[p.slot]:id})
  if(!byMask.has(mask))byMask.set(mask,createMeshQuery(xyz,indices,{include:k=>!(masks[k/3]&mask)}))
  const bvh=byMask.get(mask),m=skin(p.v,18,palette),hits={}
  const st=stats[id]??={frames:0,contactFrames:0,edgeTests:0,edgeHits:0,groups:{},minHeight:Infinity,maxHeight:-Infinity}
  if(id==='pack'||id==='kago')st.contacts??={straps:0,cargo:0,byPanel:{}}
  if(id==='kago'){
   // Centre of each pad to the N back panel, following the rigid vessel.
   const joint=h.index.spine_02*16
   const point=(y,z)=>[0,1,2].map(d=>palette[joint+d+4]*y+palette[joint+d+8]*z+palette[joint+d+12])
   for(const z of [1.056,1.284]){
    const s=(st.pads??={})[z]??={mm:[],miss:0}
    const near=Math.max(...Array.from({length:p.v.length/18},(_,i)=>i*18)
      .filter(k=>p.v[k+8]===30&&p.v[k+9]===h.index.spine_02&&Math.abs(p.v[k+2]-z)<.028&&Math.abs(p.v[k])<.09)
      .map(k=>p.v[k+1]))
    if(!Number.isFinite(near)){s.miss++;continue}
    const hit=bvh.cast(point(-.26,z),point(0,z))
    if(hit)s.mm.push(+((.26*hit.t-.26-near)*1000).toFixed(2))
    else s.miss++
   }
  }
  if(id==='apron'||id==='tanner'){
   // Aim from +Y at the pale upper trim. Count any front apron or belt
   // triangles hiding the strip. Other garments are deliberately excluded.
   const ribbon=st.trim??={rays:0,blocked:0,byPose:{}}
   const cloth=createMeshQuery(m,p.i,{include:k=>p.v[p.i[k]*18+12]<.55})
   for(let k=0;k<p.v.length;k+=18){
    if(p.v[k+12]<.55||p.v[k+2]<1.03)continue
    const to=m.subarray(k/6,k/6+3),from=to.slice()
    from[1]+=.36
    const hit=cloth.cast(from,to)
    ribbon.rays++
    if(hit&&hit.t<.9999){ribbon.blocked++;ribbon.byPose[motion]=(ribbon.byPose[motion]||0)+1}
   }
  }
  st.frames++
  for(let k=2;k<m.length;k+=3){st.minHeight=Math.min(st.minHeight,m[k]);st.maxHeight=Math.max(st.maxHeight,m[k])}
  st.edgeTests+=edges.length
  for(const [i,j] of edges){
   const hit=bvh.cast(m.subarray(3*i,3*i+3),m.subarray(3*j,3*j+3))
   if(!hit||hit.t<=.0001||hit.t>=.9999)continue
   const name=names[hit.offset/3]
   if(st.contacts){
    const cargo=p.v[i*18+8]===31||p.v[i*18+9]===h.index.spine_02&&p.v[j*18+9]===h.index.spine_02
    st.contacts[cargo?'cargo':'straps']++
    if(!cargo){
     const row=Math.round(16*Math.min(p.v[i*18+7],p.v[j*18+7]))
     const key=name+'-'+row
     st.contacts.byPanel[key]=(st.contacts.byPanel[key]||0)+1
    }
   }
   hits[name]=(hits[name]||0)+1;st.groups[name]=(st.groups[name]||0)+1;st.edgeHits++
  }
  if(Object.keys(hits).length){results[id]=hits;st.contactFrames++}
 }
 frames.push({motion,time,results})
}
const report={version:3,moduleHash,tailorLevel,description:'L0 N cloth, directed wearable edge casts against visible garment triangles. Includes intended contact, excludes hair, face and accessory pairs. Pad offsets from centre line towards the garment in the basket reference frame. Upper trim self-occlusion sampled at each light braid vertex along the frontal axis.',stats,frames}
if(carry)report.description+=' Both back models forced separately over the same wardrobe. R8b greens recorded positions and paired events, current motion and body scales, no replay of physics or facial pose. Six extra activities use 12 phases each.'
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2))
else for(const [id,s] of Object.entries(stats))console.log(id,s.contactFrames+'/'+s.frames,s.edgeHits+'/'+s.edgeTests,Math.round(s.minHeight*1000),s.groups)
