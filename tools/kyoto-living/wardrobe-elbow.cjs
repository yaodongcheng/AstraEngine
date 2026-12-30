// Reproduce the inner forearm breaking the short sleeve at full flexion.
// The two runs share the same motion palette, cloth and vertex positions.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {min,max}=Math
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n')
const h=require('../kyoto-actor/humanoid.js').humanoid(),{panelLevels}=require('./levels.js')
const {wardrobeElbows,wardrobeTailor,wardrobe}=require('./wardrobe.js')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {columns}=require('../kyoto-actor/columns.js')
const rig=require('./motion.js').livingRig(require('@astra/engine/animation'),h),ward=wardrobe(h)
rig.bindTools(ward.parts);rig.compactLOD()
const page=fs.readFileSync(path.join(root,'四条町人.html'),'utf8'),tag='const people=await actorRenderer(',p=page.indexOf(tag)+tag.length
const [body]=JSON.parse(page.slice(p,page.indexOf(',anim)',p))).meshes
const raw=(str,n)=>columns(require('node:zlib').gunzipSync(Buffer.from(str,'base64')),n,true).buffer
const v=new Float32Array(raw(body.v,12)),i=new Uint32Array(raw(body.i,1)),{pieces}=JSON.parse(fs.readFileSync(path.join(root,'inputs.json'),'utf8'))
wardrobeTailor(v,pieces,2)
const wrists=pieces.filter(p=>p.name==='Wrist'),sleeves=pieces.filter(p=>p.name==='Sleeve')
const levels=panelLevels(v,i,12,pieces),adjusted=v.slice()
wardrobeElbows(adjusted,pieces,h)
let weights=0
for(let j=0;j<v.length;j++)if(v[j]!==adjusted[j]){
 const k=Math.floor(j/12),z=v[12*k+2]
 assert(j%12>=9&&z>.985&&wrists.some(p=>k>=p.base&&k<p.base+p.count))
 if(j%12===9){
  assert(h.names[adjusted[j]]==='upperarm_'+(v[k*12]<0?'l':'r'))
  assert.equal(adjusted[j+1],v[j])
  assert(adjusted[j+2]>=0&&adjusted[j+2]<=1)
  weights++
 }
}
function skin(v,m,id){
 const j=12*id,x=v[j],y=v[j+1],z=v[j+2],a=v[j+9]*16,b=v[j+10]*16,t=v[j+11]
 const f=k=>x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12]
 return [0,1,2].map(k=>(1-t)*f(a+k)+t*f(b+k))
}
function testSide(lod,side,frames){
 const mesh=levels[lod],{base,count}=wrists[side],sideX=side?1:-1
 const rows=sleeves.filter(p=>v[p.base*12]*sideX>0)
 const slots=rows.map(()=>[]),edges=new Map(),sample=new Set()
 for(let k=0;k<mesh.length;k+=3){
  const a=mesh[k]
  if(a>=base&&a<base+count){
   for(let j=0;j<3;j++){
    const f=mesh[k+j],g=mesh[k+(j+1)%3],z=v[12*f+2]
    if(z>1.015)sample.add(f)
    if(max(z,v[12*g+2])<=.985)continue
    edges.set(min(f,g)+65536*max(f,g),[f,g])
   }
  }
  for(const [j,b] of rows.entries())if(a>=b.base&&a<b.base+b.count)
   slots[j].push(a-b.base,mesh[k+1]-b.base,mesh[k+2]-b.base)
 }
 const rays=[[.2*sideX,-.24,-.13],[.32*sideX,-.09,.07],[.16*sideX,.23,.06]]
 return frames.map(({motion,t,m})=>{
  const cloth=rows.map(({base,count},j)=>{
   const points=[]
   for(let k=base;k<base+count;k++)points.push(...skin(v,m,k))
   return createMeshQuery(points,slots[j])
  })
  // For classification only, span the actual final row of the two
  // sleeve halves. A clear ray through this aperture can be expected.
  // These virtual triangles never enter the renderer or the source.
  const rim=slots.flatMap((indices,j)=>{
   const cols=[...new Set(indices.filter(n=>n>=rows[j].count-33))].sort((a,b)=>a-b)
   return (j?cols.reverse():cols).slice(0,-1).map(n=>skin(v,m,n+rows[j].base))
  })
  const center=rim[0].map((_,k)=>rim.reduce((s,p)=>s+p[k],0)/rim.length)
  const aperture=createMeshQuery([...rim,center].flat(),rim.flatMap((_,k)=>[rim.length,k,(k+1)%rim.length]))
  const compare=arr=>{
   const arm=Array.from({length:count},(_,k)=>skin(arr,m,k+base))
   const hits=[0,0],seen=[0,0,0]
   let throughCuff=0
   for(const [a,b] of edges.values())for(let j=0;j<2;j++){
    const q=cloth[j].cast(arm[a-base],arm[b-base])
    if(q&&v[a*12+2]*(1-q.t)+v[b*12+2]*q.t>1.015)hits[+(v[rows[j].base*12+6]>.5)]++
   }
   for(const id of sample){
    const p=arm[id-base]
    for(let j=0;j<rays.length;j++){
     const q=p.map((s,k)=>s+rays[j][k])
     if(!cloth.some(panel=>panel.cast(p,q))){
      seen[j]++
      if(aperture.cast(p,q))throughCuff++
     }
    }
   }
   return {front:hits[0],back:hits[1],open:seen.reduce((a,b)=>a+b,0),throughCuff,seen}
  }
  return {motion,t,lod,side:side?'R':'L',rays:3*sample.size,edges:edges.size,before:compare(v),after:compare(adjusted)}
 })
}
const rows=[]
for(let lod=0;lod<4;lod++){
 const frames=[]
 for(const [motion,times] of Object.entries({'记账':[0,.65,.85,1.45,2.33,3.55,4.7,5.45,6.22],'行礼':[.6],'搬箱':[1],'扫地':[.7],'静立':[0],'提桶':[1.4],'展扇':[1.84],'锻打':[2.2]})){
  const a={id:31,motion,lod,poseLOD:lod}
  a.suit=ward.dress(a);a.handTool=a.suit.tool
  for(const t of times)frames.push({motion,t,m:rig.sample(a,t).slice()})
 }
 for(const side of [0,1])rows.push(...testSide(lod,side,frames))
}
function total(test){
 const q=rows.filter(test),sum=f=>q.reduce((n,p)=>n+f(p),0)
 const group=g=>Object.fromEntries(['front','back','open','throughCuff'].map(k=>[k,sum(p=>p[g][k])]))
 return {cases:q.length,rays:sum(p=>p.rays),before:group('before'),after:group('after')}
}
const summary={weights,all:total(()=>true),right:total(q=>q.motion==='记账'&&q.side==='R'),left:total(q=>q.motion==='记账'&&q.side==='L'),
 other:total(q=>q.motion!=='记账'),levels:[0,1,2,3].map(l=>total(q=>q.lod===l))}
assert.equal(weights,594)
assert(summary.all.after.back<summary.all.before.back&&summary.all.after.open<summary.all.before.open)
for(const arm of [summary.right,summary.left])assert.equal(arm.after.open,0)
const result={scope:'Actual N mesh. One sleeve per arm. Edges with hit z >1.015 m in forearm bind space. Rays from the proximal skin to outer, rear and forward probes with only the two sleeve panels as occluders. No torso, cuff lining or camera occlusion. Inside folds may also be counted.',summary,rows}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else console.log(JSON.stringify(summary,null,2))
