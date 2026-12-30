// A/B on the exact decoded N body stream used by build.cjs. This is a
// geometry and source-assembly test. WebGL compilation is checked separately.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {createHash}=require('node:crypto')
const {gunzipSync}=require('node:zlib')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {columns}=require('../kyoto-actor/columns.js')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {panelLevels}=require('./levels.js')
const {livingRig}=require('./motion.js')
const {wardrobe,wardrobeTailor}=require('./wardrobe.js')
const textile=require('./wardrobe-material.cjs')
const sha=v=>createHash('sha256').update(v).digest('hex')
const source=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8').replaceAll('\r','')
const folder='../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n/'
const {reports,pieces}=JSON.parse(source(folder+'inputs.json'))
const html=fs.readFileSync(path.resolve(__dirname,folder+reports[0].file),'utf8')
assert.equal(sha(html),reports[0].hash)
const mark='const people=await actorRenderer(',at=html.indexOf(mark)+mark.length
const [body,head]=JSON.parse(html.slice(at,html.indexOf(',anim)',at))).meshes
assert.equal(body.stride,12)
const unpack=(s,stride)=>columns(gunzipSync(Buffer.from(s,'base64')),stride,true).buffer
const original=new Float32Array(unpack(body.v,12)),indices=new Uint32Array(unpack(body.i,1))
const headV=new Float32Array(unpack(head.v,18)),headI=new Uint32Array(unpack(head.i,1))
const skull=headI.filter(i=>headV[18*i+8]===16||headV[18*i+8]===20)
assert.equal(skull.length%3,0)
const skin=source('../kyoto-actor/render.js')
const light=require('./material.cjs')(skin.slice(skin.indexOf('in vec3 P,N,dyed;'),skin.indexOf('`),depth=program')))
assert.equal(textile(light,0),light)
assert.throws(()=>textile(light,3))
const groups={}
const variants=[0,1,2].map(q=>{
 const shader=textile(light,q)
 const v=wardrobeTailor(original.slice(),pieces,q)
 assert(v.every(Number.isFinite))
 if(!q)assert.deepEqual(v,original)
 const deltas={}
 for(const {name,base,count} of pieces){
  for(let i=base*12;i<12*(base+count);i+=12){
   for(let j=6;j<12;j++)assert.equal(v[i+j],original[i+j])
   const delta=1e3*Math.hypot(v[i]-original[i],v[i+1]-original[i+1],v[i+2]-original[i+2])
   if(delta>0){
    assert(Math.abs(Math.hypot(v[i+3],v[i+4],v[i+5])-1)<1e-5)
    deltas[name]=Math.max(deltas[name]||0,delta)
   }
  }
 }
 let gapMm=0
 for(const [a,b,w] of [[0,1,57],[2,3,57],[4,5,57],[15,17,33],[29,31,33]]){
  const left=pieces[a],right=pieces[b]
  assert.equal(left.name,right.name)
  for(let row=0;row<left.count;row+=w)for(const x of [0,w-1]){
   const l=(left.base+row+x)*12,r=(right.base+row+x)*12
   const gap=1e3*Math.hypot(v[l]-v[r],v[l+1]-v[r+1],v[l+2]-v[r+2])
   gapMm=Math.max(gapMm,gap)
   for(let k=9;k<12;k++)assert.equal(v[l+k],v[r+k])
  }
 }
 return {q,shaderBytes:Buffer.byteLength(shader),shaderHash:sha(shader),bodyHash:sha(v),maxDisplacementMm:deltas,maxSeamGapMm:gapMm,v}
})
const human=humanoid(),w=wardrobe(human),rig=livingRig(require('@astra/engine/animation'),human)
rig.bindTools?.(w.parts)
const selected=[0,1,2,3,4,5,6,15,17,29,31]
const ids=new Set(selected.flatMap(i=>Array.from({length:pieces[i].count},(_,k)=>pieces[i].base+k)))
const inner=new Set([14,16,28,30].flatMap(i=>Array.from({length:pieces[i].count},(_,k)=>pieces[i].base+k)))
const nLevels=panelLevels(original,indices,12,pieces)
const levels=nLevels.map(l=>l.filter(k=>ids.has(k)))
const linings=nLevels.map(l=>l.filter(k=>inner.has(k)))
const all=[...ids,...inner]
for(const i of levels)assert.equal(i.length%3,0)
for(const v of variants)assert(v.maxSeamGapMm<1e-4)
// A rigid arm or pelvis probe can leave its cross section on a high lift.
// Retest the same height on an actual garment-centred slice. The slice joins
// corresponding centre vertices on opposing panels and follows their bones.
function rowNear(piece,z,w){
 const {base,count}=pieces[piece]
 let best=Infinity,row=0
 for(let j=0;j<count;j+=w){
  const error=Math.abs(original[12*(base+j+(w-1)/2)+2]-z)
  if(error<best){best=error;row=j}
 }
 return row+(w-1)/2
}
const motions=[['静立',0],['行走',.62],['奔跑',.54],['行礼',.83],['坐下',2.5],['锻打',.42],['记账',1.25],['扫地',.94],['挑担',.73],['提桶',.48]]
const details=[]
for(const [motion,time] of motions){
 const a={id:40,motion}
 a.handTool=w.dress(a).tool
 const m=rig.sample(a,time)
 function point(k,x,y,z,d){const j=16*k+d;return x*m[j]+y*m[j+4]+z*m[j+8]+m[j+12]}
 const headXYZ=new Float32Array(headV.length/6)
 for(const i of new Set(skull)){
  const k=i*18,f=headV[k+11]
  for(let d=0;d<3;d++){
   const p=point(headV[k+9],headV[k],headV[k+1],headV[k+2],d)
   const q=point(headV[k+10],headV[k],headV[k+1],headV[k+2],d)
   headXYZ[3*i+d]=p+(q-p)*f
  }
 }
 const neck=createMeshQuery(headXYZ,skull)
 const mesh=[variants[0],variants[2]].map(({v})=>{
  const xyz=new Float32Array(v.length/4)
  for(const i of all){
   const k=i*12,f=v[k+11]
   for(let d=0;d<3;d++){
    const p=point(v[k+9],v[k],v[k+1],v[k+2],d),q=point(v[k+10],v[k],v[k+1],v[k+2],d)
    xyz[3*i+d]=p+(q-p)*f
   }
  }
  return xyz
 })
 for(const [lod,tri] of levels.entries()){
  const [base,now]=mesh.map(v=>createMeshQuery(v,tri))
  const pants=mesh.map(v=>createMeshQuery(v,linings[lod]))
  function ring(zone,bone,x,z){
   const b=human.index[bone]
   const origin=[0,1,2].map(d=>point(b,x,0,z,d))
   const key=zone+'-'+lod,g=groups[key]??={rays:0,before:0,after:0,newMiss:0,recovered:0}
   for(let i=0;i<48;i++){
    const angle=i*Math.PI/24
    const to=[0,1,2].map(d=>point(b,x+.44*Math.sin(angle),.44*Math.cos(angle),z,d))
    const before=!!base.cast(origin,to),after=!!now.cast(origin,to)
    g.rays++;g.before+=+!before;g.after+=+!after
    if(before&&!after)g.newMiss++
    if(!before||!after){
     const [left,right,width]=zone==='sleeves'?(x<0?[15,17,33]:[29,31,33]):
      z<.986?[4,5,57]:z<1.115?[2,3,57]:[0,1,57]
     const row=rowNear(left,z,width)
     const recast=[base,now].map((bvh,id)=>{
      const xyz=mesh[id]
      const local=[0,1,2].map(d=>(xyz[(pieces[left].base+row)*3+d]+xyz[(pieces[right].base+row)*3+d])*.5)
      const endpoint=local.map((p,d)=>p+to[d]-origin[d])
      const radius=(start,end)=>{
       const delta=[0,1,2].map(d=>xyz[3*end+d]-xyz[3*start+d])
       return delta.map(x=>x/Math.hypot(...delta))
      }
      const centre=pieces[left].base+row,half=(width-1)/2
      const forward=radius(pieces[right].base+row,centre),lateral=radius(centre-half,centre+half)
      const warped=local.map((p,d)=>p+.44*(forward[d]*Math.cos(angle)+lateral[d]*Math.sin(angle)*(x<0?-1:1)))
      return {displacementMm:1000*Math.hypot(...local.map((p,d)=>p-origin[d])),hit:!!bvh.cast(local,endpoint),alongPanel:!!bvh.cast(local,warped),baseLined:!!pants[id].cast(origin,to),panelLined:!!pants[id].cast(local,warped)}
     })
     if(!recast[1].hit)g.recastMiss=(g.recastMiss||0)+1
     if(!recast[1].alongPanel)g.panelMiss=(g.panelMiss||0)+1
     if(!after&&!recast[1].baseLined)g.withPantsMiss=(g.withPantsMiss||0)+1
     if(!recast[1].alongPanel&&!recast[1].panelLined)g.panelWithPantsMiss=(g.panelWithPantsMiss||0)+1
     const headHit=!!neck.cast(origin,to)
     if(!after&&!recast[1].baseLined&&!headHit)g.layerMiss=(g.layerMiss||0)+1
     details.push({motion,time,zone,lod,bone,x,z,i,before,after,headHit,recast})
    }
    if(!before&&after)g.recovered++
   }
  }
  for(const z of [.86,.97,.99,1.04,1.105,1.12,1.173,1.215,1.295,1.36,1.393,1.42])ring('body',z<1?'pelvis':z<1.28?'spine_01':'spine_03',0,z)
  for(const s of [-1,1])for(const [x,z] of [[.276,.998],[.257,1.114],[.237,1.187],[.215,1.285],[.177,1.353]])
   ring('sleeves',(z<1.055?'lowerarm':'upperarm')+(s<0?'_l':'_r'),x*s,z)
 }
}
const report={scope:'Paired radial rays against N jacket, obi, skirt, collar and sleeves. For any miss test base N trousers and unmodified head/neck, then retest from actual garment profiles. No facial morph, alpha or accessory collision. All four garment index levels in ten poses. Shader source assembly only.',nScene:reports[0].hash,motions,variants:variants.map(({v,...r})=>r),groups,details}
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2))
else{console.table(groups);console.log(report.variants,details.slice(0,6))}
