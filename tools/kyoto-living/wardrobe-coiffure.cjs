// Compare the R17 authored hairline with the new mesh against the
// fitted N forehead, temple and mouth on all eight portrait shapes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {abs,min,max,sin,cos,atan2,PI,hypot}=Math
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {columns}=require('../kyoto-actor/columns.js')
const {fitPortrait}=require('../kyoto-actor/portrait-fit.js')
const {bindNeck}=require('./collar.js')
const h=require('../kyoto-actor/humanoid.js').humanoid()
const root=path.join(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const city=path.join(root,'kyoto-living-r21'),baseline=path.join(city,'wardrobe-audit/comb-before/wardrobe.js.txt')
const current=path.join(__dirname,'wardrobe.js')
const hash=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex')
assert.equal(hash(baseline),'4171c08bf2a9f97e3e06af89520045f0a4a10977ef65c313a348fef79012c0bb')
const profiles=['profiles.json','faces/profiles.json'].flatMap(p=>JSON.parse(fs.readFileSync(path.join(city,p),'utf8')))
const source=path.join(root,'kyoto-life-r20/actor-01/n/四条町人.html')
const original=fs.readFileSync(source,'utf8'),tag='const people=await actorRenderer(',p=original.indexOf(tag)+tag.length
const [body,mesh]=JSON.parse(original.slice(p,original.indexOf(',anim)',p))).meshes
const unpack=(s,n)=>columns(require('node:zlib').gunzipSync(Buffer.from(s,'base64')),n,true).buffer
const raw=new Float32Array(unpack(mesh.v,18)),idx=new Uint32Array(unpack(mesh.i,1)),start=raw.length/18-801
const {vertices,indices}=fitPortrait(raw,idx,start)
bindNeck(vertices,start)
function smooth(x,a,b){
 const t=max(0,min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
function shape(profile,chin=false){
 const v=vertices.slice()
 for(let k=18*start;k<v.length;k+=18){
  const part=v[k+8]
  if(part!==16&&part!==20)continue
  const id=part===20?v[k+6]:k/18-start,w=part===20?1-smooth(v[k+7],0,4):1
  const point=profile[id],neutral=profiles[0][id]
  v[k]+=w*(neutral[2]-point[2])
  v[k+1]+=w*(point[4]-neutral[4])
  v[k+2]+=w*(point[3]-neutral[3])
 }
 return createMeshQuery(v,indices,{stride:18,include:k=>chin?v[indices[k]*18+8]===16:[16,20].includes(v[indices[k]*18+8])})
}
const shells=profiles.map(p=>shape(p)),jaws=profiles.map(p=>shape(p,true))
function edge(v,face){
 const rim=[]
 for(let k=0;k<v.length&&v[k+7]===0;k+=18){
  const x=v[k],y=v[k+1],z=v[k+2]
  const blend=smooth(y,.045,.089)*(1-smooth(z,1.625,1.665))
  const lock=sin(288*x+.84*cos(471*x+120*z))+sin(110*x)
  const Y=y-blend*(.010+.0017*lock),Z=z+blend*(.006+.0024*lock+.004*sin(x*59+face))
  rim.push({x,y:Y,z:Z,q:atan2(-x,Y)})
 }
 return rim
}
function describe(a){
 const list=a.slice().sort((x,y)=>x-y),n=a.length
 const f=x=>Math.round(1e3*x)*.001
 return {n,low:f(list[0]),median:f(list[n>>1]),max:f(list[n-1]),
  above4:a.filter(d=>d>4).length,below4:a.filter(d=>d< -4).length,
  meanAbs:f(a.reduce((a,v)=>a+abs(v),0)/n)}
}
function forehead(v,face){
 const shell=shells[face],rim=edge(v,face),out=[]
 let i=1
 for(let deg=-60;deg<=60;deg++){
  const q=deg*PI/180,s=sin(q),c=cos(q)
  while(i<rim.length-1&&rim[i].q<q)i++
  const a=rim[i-1],b=rim[i],u=a.x*c+a.y*s,w=b.x*c+b.y*s,t=u/(u-w)
  assert(t>=-.00001&&t<=1.00001)
  const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t
  const hit=shell.cast([-.2*s,.2*c,z],[0,0,z])
  assert(hit)
  out.push(1e3*(hypot(x,y)-.2*(1-hit.t)))
 }
 return out
}
function moustache(v,face,lod){
 const shell=shells[face],roots=[]
 const width=lod?10:18
 for(const sign of [-1,1]){
  let start=0
  while(start<v.length&&v[start]*sign<=0)start+=18
  assert(start<v.length)
  for(let k=start;k<start+width*18;k+=18){
   assert(v[k+7]===0&&v[k]*sign>0)
   const x=v[k],y=v[k+1],z=v[k+2],hit=shell.cast([x,.2,z],[x,0,z])
   assert(hit)
   roots.push((y-.2*(1-hit.t))*1000)
  }
 }
 return roots
}
const knit=new Float32Array(unpack(body.v,12)),tri=new Uint32Array(unpack(body.i,1))
const {pieces}=JSON.parse(fs.readFileSync(path.join(path.dirname(source),'inputs.json'),'utf8'))
require(current).wardrobeTailor(knit,pieces,2)
const under=createMeshQuery(knit,tri,{stride:12})
const rig=require('./motion.js').livingRig(require('@astra/engine/animation'),h)
rig.bindTools(require(current).wardrobe(h).parts)
function positions(v){
 const out=[]
 for(let k=0;k<v.length;k+=18)out.push(v.subarray(k,k+3))
 return out
}
function edges(i){
 const pairs=new Map()
 for(let k=0;k<i.length;k+=3)for(let j=0;j<3;j++){
  const a=i[k+j],b=i[k+(j+1)%3]
  pairs.set(min(a,b)+65536*max(a,b),[a,b])
 }
 return [...pairs.values()]
}
function neck(scarf,beard){
 const {v,i}=scarf,points=positions(v),pairs=edges(i)
 const whiskers=positions(beard.v),tips=edges(beard.i).filter(([a,b])=>min(whiskers[a][2],whiskers[b][2])<1.489)
 let row=0,last=0
 while(v[row*18+7]===0)row++
 while(v[last*18+7]!==1)last+=row
 const tucks=([a,b])=>min(a,b)<row||max(a,b)>=last&&max(a,b)<last+row
 const contacts=pairs.filter(([a,b])=>under.cast(points[a],points[b]))
 const hem=contacts.filter(tucks).length
 const motions=[]
 for(const motion of ['静立','点头','行礼','交谈','观察'])for(const t of motion==='静立'?[0]:[.32,.72,1.12]){
  const actor={id:40,lod:0,motion}
  const m=rig.sample(actor,t),d=h.index.head*16,j=h.index.spine_03*16
  // Both N facial vertices and the attached beard are rigid in head
  // space. Transform the three collar edges into this same local frame.
  const q=points.map(([x,y,z])=>{
   const u=x*m[j]+y*m[j+4]+z*m[j+8]+m[j+12]-m[d+12]
   const w=x*m[j+1]+y*m[j+5]+z*m[j+9]+m[j+13]-m[d+13]
   const h=x*m[j+2]+y*m[j+6]+z*m[j+10]+m[j+14]-m[d+14]
   return [0,4,8].map(p=>u*m[d+p]+w*m[d+p+1]+h*m[d+p+2])
  })
  const cloth=createMeshQuery(q.flat(),i)
  const tuft=tips.filter(([a,b])=>cloth.cast(whiskers[a],whiskers[b])).length
  const near=pairs.filter(([a,b])=>max(q[a][2],q[b][2])>1.44&&max(q[a][1],q[b][1])>.021)
  const hit=jaws.map(s=>near.filter(([a,b])=>s.cast(q[a],q[b])).length)
  motions.push({motion,t,hit,tuft})
 }
 return {edges:pairs.length,underRobeHem:hem,underRobeOutside:contacts.length-hem,
  faceContacts:motions.reduce((n,t)=>n+t.hit.reduce((s,v)=>s+(v>0),0),0),
  tuftContacts:motions.filter(t=>t.tuft>0).length,motions}
}
function measure(f){
 const w=require(f).wardrobe(h),front=[],beard=[],pieces=[]
 let bytes=0
 for(const p of w.parts)if(['maru','kushi','yui','short','queue','grey','hige','scarf'].includes(p.id)){
  for(const [lod,{v,i}] of p.lods.entries()){
   const item={id:p.id,lod,vertices:v.length/18,triangles:i.length/3}
   bytes+=v.byteLength+i.byteLength
   if(p.slot==='head'){
    const samples=shells.flatMap((_,j)=>forehead(v,j))
    item.front=describe(samples)
    item.sectors=Array.from({length:6},(_,index)=>describe(samples.filter((_,k)=>min(5,Math.floor(abs(k%121-60)/10))===index)))
    front.push(...samples)
   }else if(p.slot==='beard'){
    const samples=shells.flatMap((_,j)=>moustache(v,j,lod))
    item.upperLip=describe(samples)
    beard.push(...samples)
   }
   pieces.push(item)
  }
 }
 const get=k=>w.parts.find(p=>p.id===k).lods
 const neckline=get('scarf').map((p,j)=>neck(p,get('grey')[j]))
 return {summary:{front:describe(front),upperLip:describe(beard),bytes,neckline:neckline.map(({motions,...q})=>q)},pieces,neckline}
}
const result={scope:'Actor-local mm. R17 fitted N shell, 8 neutral profile shapes without expression, jaw motion or individual skull scale. Horizontal radial gap at first scalp row, azimuth -60 to 60 deg at 1 deg intervals. Upper lip gap at both root rows. Negative values mean embedding. No view or shader validation.',hashes:{baseline:hash(baseline),current:hash(current),n:hash(source)},before:measure(baseline),after:measure(current)}
for(const zone of ['front','upperLip']){
 const a=result.before.summary[zone],b=result.after.summary[zone]
 assert.equal(a.n,b.n)
 assert(b.meanAbs<a.meanAbs&&b.above4<a.above4,zone)
}
for(const row of result.after.summary.neckline)assert.equal(row.faceContacts+row.tuftContacts+row.underRobeOutside,0)
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else{
 console.log(result.before.summary,result.after.summary)
 console.table(result.after.pieces.filter(s=>s.front).map(s=>({id:s.id,lod:s.lod,...s.front,sectors:s.sectors.map(v=>v.median.toFixed(1)).join(' ')})))
}
