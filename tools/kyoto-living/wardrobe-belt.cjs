// Isolate the upper skirt beneath the original N obi and the removable
// broad obi. A larger outward radius at the same height should belong to
// the sash. The lower opening is deliberately outside this test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gunzipSync}=require('node:zlib')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {columns}=require('../kyoto-actor/columns.js')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js')
const {panelLevels}=require('./levels.js')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const reference=process.argv.includes('--earlier')
const modulePath=reference?path.join(root,'kyoto-living-r21/wardrobe-audit/counter-cargo/wardrobe.js.txt'):path.join(__dirname,'wardrobe.js')
const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(modulePath)).digest('hex')
if(reference)assert.equal(hash,'f7762f96a4738e3a06f96b16faa203c5f7f2e08d95d2cece81dea64ec1a2fc4f')
const {wardrobe,wardrobeTailor}=require(modulePath)
const human=humanoid(),w=wardrobe(human),rig=livingRig(require('@astra/engine/animation'),human)
rig.bindTools?.(w.parts)
const n=path.join(root,'kyoto-life-r20/actor-01/n')
const {pieces,reports}=JSON.parse(fs.readFileSync(path.join(n,'inputs.json'),'utf8'))
const page=fs.readFileSync(path.join(n,reports[0].file),'utf8'),mark='const people=await actorRenderer('
const start=page.indexOf(mark)+mark.length
const raw=JSON.parse(page.slice(start,page.indexOf(',anim)',start))).meshes[0]
const unpack=(s,stride)=>columns(gunzipSync(Buffer.from(s,'base64')),stride,true).buffer
const body=wardrobeTailor(new Float32Array(unpack(raw.v,12)),pieces)
const belt=panelLevels(body,new Uint32Array(unpack(raw.i,1)),12,pieces)
 .map(i=>i.filter(k=>k>=pieces[2].base&&k<pieces[4].base))
const groups={},stats=[]
for(const motion of ['静立','行走','奔跑','行礼','坐下'])for(const t of motion==='静立'?[0]:[.1,.28,.46,.64,.82,1.,1.4,2.5]){
 const m=rig.sample({id:40,motion},t)
 function point(k,x,y,z,d){const j=16*k+d;return x*m[j]+y*m[j+4]+z*m[j+8]+m[j+12]}
 function posed(v,i,stride){
  const xyz=new Float32Array(v.length/stride*3)
  for(const k of new Set(i)){
   const j=k*stride
   for(let d=0;d<3;d++){
    const p=point(v[j+9],v[j],v[j+1],v[j+2],d)
    const q=point(v[j+10],v[j],v[j+1],v[j+2],d)
    xyz[3*k+d]=p+(q-p)*v[j+11]
   }
  }
  return createMeshQuery(xyz,i)
 }
 for(let l=0;l<4;l++){
  const layer=id=>{
   const {v,i}=w.parts.find(p=>p.id===id).lods[Math.min(l,2)]
   return posed(v,i,18)
  }
  const normal=posed(body,belt[l],12),wide=layer('obi')
  for(const skirt of w.parts.filter(p=>p.slot==='skirt').map(p=>p.id)){
   const shell=layer(skirt)
   for(const sash of ['N','obi']){
    const b=sash==='N'?normal:wide
    const group=groups[skirt+'/'+sash]??={samples:0,intrusions:0,overOneMm:0,maxMm:0,miss:0,upperOverlap:0,maxSourceZ:0}
    const row={motion,t,l,skirt,sash,samples:0,intrusions:0,overOneMm:0,maxMm:0,miss:0,upperOverlap:0,maxSourceZ:0}
    for(const z of sash==='N'?[.991,1.,1.012,1.023]:[.957,.97,.99,1.01]){
     const f=(z-.94)/.21
     const at=(x,y)=>[0,1,2].map(d=>point(human.index.pelvis,x,y,z,d)*(1-f)+point(human.index.spine_01,x,y,z,d)*f)
     const zero=at(0,0)
     for(let k=0;k<48;k++){
      const a=Math.PI*k/24
      const outside=at(.4*Math.sin(a),.4*Math.cos(a))
      const x=b.cast(outside,zero),y=shell.cast(outside,zero)
      for(const stat of [row,group]){
       stat.samples++
       if(!x||!y){stat.miss++;continue}
       const mm=400*(x.t-y.t)
       if(mm>0){
        stat.intrusions++
        const src=w.parts.find(p=>p.id===skirt).lods[Math.min(l,2)]
        const upper=Math.max(...src.i.subarray(y.offset,y.offset+3).map(index=>Math.round(1000*src.v[18*index+2])))
        if(upper>940)stat.upperOverlap++
        stat.maxSourceZ=Math.max(stat.maxSourceZ,upper)
       }
       if(mm>1)stat.overOneMm++
       stat.maxMm=Math.max(stat.maxMm,mm)
      }
     }
    }
    stats.push(row)
   }
  }
 }
}
const result={scope:'Outward radius at four belt heights in 48 directions, 33 poses, 4 N index levels with 3 wearable levels. A miss can occur above the skirt or outside the sash. Only the pair is tested. Intrusions count all skirt hits in front of the sash, including raised thighs on a seated actor. upperOverlap restricts to source triangles reaching above 940 mm. maxSourceZ is the highest such original vertex in mm among all intrusions.',hash,groups,stats}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else console.table(groups)
