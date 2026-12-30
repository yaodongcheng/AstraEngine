// Local accounting only. Never mutates the source meshes or writes package data.
// --json for the full tables; the default summary intentionally excludes the city.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {gzipSync}=require('node:zlib')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js')
const {wardrobe}=require('./wardrobe.js')
const human=humanoid()
const rig=livingRig(require('@astra/engine/animation'),human)
const source=fs.readFileSync(path.join(__dirname,'wardrobe.js'))
const blobs=[],compact=[],hash=crypto.createHash('sha256')
const elapsed=[],runs=process.argv.includes('--bench')?5:1
let w
for(let i=0;i<runs;i++){
 const start=performance.now()
 w=wardrobe(human)
 elapsed.push(+((performance.now()-start).toFixed(3)))
}
rig.bindTools?.(w.parts)
const poses=['行走','奔跑','蹲下','行礼','搬箱','记账','扫地','研药','挑担'].map((motion,i)=>{
 const a={motion,id:40}
 a.handTool=w.dress(a).tool
 return rig.sample(a,.524+i*.073).slice()
})
function skin(m,x,y,z,bone,d){
 const k=16*bone+d
 return x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12]
}
// The two unused tool labels 40/41 are not wardrobe material IDs.
// Assign their nibbles to the rotating ledger leaves, retaining a lossless
// round trip for each supported material. This is only an estimate.
const materialIds=[30,31,32,33,34,35,36,37,38,39,46,47,42,43,44,45]
function quantize(v,i){
 // LE 20-byte layout. xyz S16 in 1/8192 metres, normal SNORM8,
 // material U4 via materialIds, UV UNORM16, joints 2x U8, weight UNORM12
 // (upper nibble held beside the material) and RGB UNORM8. Part 36 is
 // rigid and uses the weight channel for its root-edge factor instead.
 assert.equal(v.length%18,0)
 const count=v.length/18
 assert(count<65536&&i.every(x=>x<count))
 const data=Buffer.alloc(count*20+2*i.length)
 let xyz=0,normal=0,uv=0,weight=0,color=0,posed=0,posed8=0
 const byte=x=>{assert(x>=0&&x<=1);return Math.round(x*255)}
 for(let k=0,j=0;k<v.length;k+=18,j+=20){
  const a=v[k+9],b=v[k+10],hair=v[k+8]===36
  if(hair)assert(a===b&&v[k+11]===0)
  for(let q=0;q<3;q++){
   const x=v[k+q],n=v[k+3+q],c=v[k+12+q]
   assert(x>=-4&&x<4&&n>=-1&&n<=1&&(v[k+15+q]===0||hair&&q===2))
   data.writeInt16LE(Math.round(8192*x),j+q*2)
   data.writeInt8(Math.round(n*127),j+6+q)
   data[j+17+q]=byte(c)
   color=Math.max(color,Math.abs(c-data[j+17+q]/255))
  }
  for(const q of [8,9,10])assert(Number.isInteger(v[k+q])&&v[k+q]>=0&&v[k+q]<256)
  // Hair is rigid. Keep 0/4095 as before for body/rim, and use
  // 1..6 for the six negative root weights along a frontal strand.
  const root=hair?v[k+17]:0,u=hair?Math.max(0,root):v[k+11]
  const packedWeight=root<0?Math.round(6*Math.sqrt(-root)):Math.round(u*4095)
  const code=materialIds.indexOf(v[k+8])
  assert(code>=0&&code<16&&u>=0&&u<=1)
  data[j+9]=code|((packedWeight>>8)<<4)
  assert.equal(materialIds[data[j+9]&15],v[k+8])
  for(let q=0;q<2;q++){
   const u=v[k+6+q]
   assert(u>=0&&u<=1)
   data.writeUInt16LE(Math.round(u*65535),j+10+2*q)
   uv=Math.max(uv,Math.abs(u-data.readUInt16LE(j+10+2*q)/65535))
  }
  data[j+14]=a;data[j+15]=b;data[j+16]=packedWeight&255
  const word=data[j+16]|((data[j+9]>>4)<<8)
  const t=hair&&word<4095?0:word/4095,t8=byte(u)/255
  if(hair)assert.equal(root||0,word===4095?1:Math.fround(-((word/6)**2))||0)
  weight=Math.max(weight,Math.abs(t-u))
  const x=data.readInt16LE(j)/8192,y=data.readInt16LE(j+2)/8192,z=data.readInt16LE(j+4)/8192
  const X=v[k],Y=v[k+1],Z=v[k+2]
  xyz=Math.max(xyz,Math.hypot(x-X,y-Y,z-Z))
  const nx=data.readInt8(j+6),ny=data.readInt8(j+7),nz=data.readInt8(j+8)
  const sim=(nx*v[k+3]+ny*v[k+4]+nz*v[k+5])/(Math.hypot(nx,ny,nz)*Math.hypot(v[k+3],v[k+4],v[k+5]))
  normal=Math.max(normal,Math.acos(Math.min(1,Math.max(-1,sim))))
  for(const m of poses){
   let d2=0,d8=0
   for(let d=0;d<3;d++){
    const A=skin(m,x,y,z,a,d),B=skin(m,x,y,z,b,d)
    const p=A*(1-t)+B*t,r=A*(1-t8)+B*t8
    const q=skin(m,X,Y,Z,a,d)*(1-u)+skin(m,X,Y,Z,b,d)*u
    d2+=(p-q)**2
    d8+=(r-q)**2
   }
   posed=Math.max(posed,Math.sqrt(d2))
   posed8=Math.max(posed8,Math.sqrt(d8))
  }
 }
 for(let q=0;q<i.length;q++)data.writeUInt16LE(i[q],count*20+q*2)
 const error={restMm:xyz*1000,posedMm:posed*1000,posed8bitMm:posed8*1000,normalDegrees:normal*180/Math.PI,uv,weight,color}
 blobs.push(Buffer.from(v.buffer,v.byteOffset,v.byteLength),Buffer.from(i.buffer,i.byteOffset,i.byteLength))
 hash.update(blobs.at(-2));hash.update(blobs.at(-1))
 compact.push(data)
 return {vertices:count,triangles:i.length/3,bytes:v.byteLength+i.byteLength,compactBytes:data.byteLength,error}
}
const parts=w.parts.map(({id,name,slot,lods})=>{
 hash.update(id)
 return {id,name,slot,levels:lods.map(x=>quantize(x.v,x.i))}
})
const byId=new Map(parts.map(p=>[p.id,p]))
function tally(list,j){
 const sum={vertices:0,triangles:0,bytes:0,compactBytes:0},maxError={}
 for(const id of list){
  const d=byId.get(id).levels[j]
  for(const key of Object.keys(sum))sum[key]+=d[key]
  for(const [k,x] of Object.entries(d.error))maxError[k]=Math.max(maxError[k]||0,x)
 }
 return {...sum,savedPercent:sum.bytes?+(100*(1-sum.compactBytes/sum.bytes)).toFixed(2):0,maxError}
}
function total(list){return [0,1,2].map(j=>tally(list,j))}
const used=new Set(),multiset=[],presets=w.presets.map(p=>{
 const {items}=w.dress({outfit:p.id})
 const fresh=items.filter(id=>!used.has(id))
 items.forEach(id=>used.add(id));multiset.push(...items)
 return {name:p.name,id:p.id,items,newParts:fresh,referenceBytes:Buffer.byteLength(JSON.stringify({outfit:p.id})),resident:total(items),increment:total(fresh)}
})
function sum(list){return total(list).reduce((a,b)=>a+b.bytes,0)}
const levels=total([...byId.keys()])
const allBytes=sum([...byId.keys()])
const compactBytes=levels.reduce((a,b)=>a+b.compactBytes,0)
assert.equal(allBytes,blobs.reduce((a,b)=>a+b.byteLength,0))
assert.equal(compactBytes,compact.reduce((a,b)=>a+b.byteLength,0))
const gzip=v=>gzipSync(v,{level:9}).byteLength
const report={
 scope:'Wardrobe additions only, all levels. Excludes N body, face, textures, skeleton, animation, source loader, shader, app, city, JS object overhead and driver padding. Full package and measured VRAM require separate reporting.',
 units:'Bytes. Source gzip and concatenated geometry gzip are independent diagnostics. Neither geometry stream is shipped.',
 method:'A unique part/LOD pair requires one vertex and index buffer. New-part deltas follow catalog order, not live allocations. The source includes all presets; referenceBytes is a standalone example JSON choice. Compact is a CPU encoding probe only. Nine pose samples compare 12-bit weights with 8-bit. No compact shader.',
 node:process.version,buildMs:elapsed,sourceBytes:source.byteLength,sourceGzip:gzip(source),
 sha256:hash.digest('hex'),levels,allBytes,allGzip:gzip(Buffer.concat(blobs)),compactBytes,compactGzip:gzip(Buffer.concat(compact)),
 presetUse:{instances:multiset.length,unique:used.size,unsharedBytes:sum(multiset),sharedBytes:sum(used),allUnused:[...byId.keys()].filter(id=>!used.has(id))},
 parts,presets
}
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2))
else{
 console.log({...report,parts:parts.length,presets:presets.length})
 console.table(parts.map(p=>({part:p.id,vertices:p.levels.map(l=>l.vertices).join('/'),raw:p.levels.map(l=>l.bytes).join('/'),packed:p.levels.map(l=>l.compactBytes).join('/')})))
 console.table(presets.map(p=>({outfit:p.id,all:p.resident.map(l=>l.bytes).join('/'),new:p.increment.map(l=>l.bytes).join('/'),choice:p.referenceBytes})))
}
