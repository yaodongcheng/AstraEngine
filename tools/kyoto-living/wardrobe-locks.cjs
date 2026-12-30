// N fitted portrait shell and head-slot checks in head-local coordinates.
// roots + wisps shader offsets, neutral expression and nominal face width.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {abs,min,max,sin,cos,atan2,PI,hypot}=Math
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {columns}=require('../kyoto-actor/columns.js')
const {fitPortrait}=require('../kyoto-actor/portrait-fit.js')
const {bindNeck}=require('./collar.js')
const h=require('../kyoto-actor/humanoid.js').humanoid()
const root=path.join(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const city=path.join(root,'kyoto-living-r21'),baseline=path.join(city,'wardrobe-audit/yoke-c/wardrobe.js.txt')
const current=path.join(__dirname,'wardrobe.js')
const hash=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex')
assert.equal(hash(baseline),'f282a34cb8b5a6b2738109abe19d11a9d6d5569f1e349ee381a62cb5e89641e8')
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
const shells=profiles.map(p=>shape(p))
const before=require(baseline).wardrobe(h,true,true,true)
const prior=require(current).wardrobe(h,true,true,true,false)
const w=require(current).wardrobe(h,true,true,true,true)
for(const p of before.parts)assert.deepEqual(prior.parts.find(q=>q.id===p.id).lods,p.lods)
assert.deepEqual(before.presets,w.presets)
const haircuts=['maru','kushi','yui','motodori','shiro','queue','short']
const preferred={maru:6,kushi:2,yui:4,motodori:0,shiro:3,queue:1,short:7}
const get=(id,l,list=w)=>list.parts.find(p=>p.id===id).lods[l]
const ss=x=>Math.round(1e3*x)/1e3
function summary(values){
 const n=values.length,v=values.slice().sort((a,b)=>a-b)
 return {n,lo:ss(v[0]),hi:ss(v[n-1]),median:ss(v[n>>1]),meanAbs:ss(v.reduce((s,x)=>s+abs(x),0)/n),
  over4:v.filter(x=>x>4).length,buried4:v.filter(x=>x< -4).length}
}
function mapped(v,face,adapt=true){
 const result=v.slice()
 for(let k=0;k<v.length;k+=18){
  const x=v[k],y=v[k+1],z=v[k+2]
  if(v[k+8]!==36||y<=.045||z<=1.566)continue
  const hair=smooth(y,.045,.089)*(1-smooth(z,1.625,1.665))
  const sweep=sin(57*x+face*.71)
  result[k+1]-=hair*(.0056+.0011*sweep+(adapt?(face===6?.0038:face===7?.0028:0):0))
  result[k+2]+=hair*(.004+.0012*sin(151*x)+.0026*sweep)
  if(v[k+17]<0){
   const tail=-v[k+17],flow=sin(x*88+face*1.53),tip=.55*flow+.45*sin(x*317+face*.79)
   result[k]+=tail*(.003*flow+.002)
   result[k+2]+=tail*(.0016+.0032*tip)
  }
 }
 return result
}
function rimPoints(v){
 const rim=[]
 for(let k=0;k<v.length&&v[k+7]===0;k+=18){
  const [x,y,z]=v.subarray(k,k+3)
  rim.push({x,y,z,q:atan2(-x,y)})
 }
 return rim
}
function forehead(v,face){
 const shell=shells[face],rim=rimPoints(v,face),out=[]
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

const ears=createMeshQuery(vertices,indices,{stride:18,include:k=>[14,15].includes(vertices[indices[k]*18+8])})
const earGrid=[]
for(const sign of [-1,1])for(let y=-9;y<=23;y++)for(let z=1529;z<=1582;z++){
 const a=[sign*.2,y*.001,z*.001],b=[0,y*.001,z*.001],t=ears.cast(a,b)?.t
 if(t!=null&&t<.66)earGrid.push([a,b,t])
}
function hairstyle(id,l,w,adapt){
 const {v,i}=get(id,l,w)
 for(let k=0;k<v.length;k+=18){
  assert.equal(v[k+9],h.index.head);assert.equal(v[k+10],h.index.head);assert.equal(v[k+11],0)
  assert(v[k+17]>=-1&&v[k+17]<=1)
 }
 const profilesTable=[]
 let earHidden=0,crown=0,open=0,contour
 for(const [face,shell] of shells.entries()){
  const m=mapped(v,face,adapt)
  const gaps=forehead(m,face)
  profilesTable.push({face,...summary(gaps)})
  if(face!==preferred[id])continue
  const hair=createMeshQuery(m,i,{stride:18,include:k=>m[i[k]*18+8]===36})
  const points=rimPoints(m).filter(q=>abs(q.q)<1.04)
  contour=points.map(({q,z})=>[ss(q*180/PI),ss(1e3*z)])
  for(const [a,b,t] of earGrid)if(hair.cast(a,b,t))earHidden++
  for(let az=0;az<360;az+=5)for(let el=12;el<90;el+=5){
   const q=az*PI/180,u=el*PI/180,a=[0,0,1.58],b=[sin(q)*.3*cos(u),cos(q)*.3*cos(u),1.58+sin(u)*.3]
   if(!hair.cast(a,b)&&!shell.cast(a,b))open++
   crown++
  }
 }
 return {id,l,vertices:v.length/18,triangles:i.length/3,bytes:v.byteLength+i.byteLength,earHidden,earSamples:earGrid.length,
  crown,open,preferred:preferred[id],profiles:profilesTable,contour}
}
const styles=[],oldStyles=[]
for(const id of haircuts)for(const l of [0,1,2]){
 styles.push(hairstyle(id,l,w,true))
 if(before.parts.some(p=>p.id===id))oldStyles.push(hairstyle(id,l,before,false))
}
function hat(id,l,w,width){
 const {v,i}=get(id,l,w)
 const band=id==='tenugui'
 const test=createMeshQuery(v,i,{stride:18,include:k=>band||v[i[k]*18+2]>1.63&&v[i[k+1]*18+2]>1.63&&v[i[k+2]*18+2]>1.63})
 const dist=[]
 for(let k=0;k<vertices.length;k+=18){
  if(![10,11,12].includes(vertices[k+8]))continue
  const [x,y,z]=[vertices[k]/width,vertices[k+1],vertices[k+2]]
  let r=hypot(x,y)
  if(band){
   if(z<1.55||z>1.68||r<.08)continue
   const hit=test.cast([x/r*.18,y/r*.18,z],[0,0,z])
   if(hit)dist.push((.18*(1-hit.t)-r)*1e3)
  }else{
   if(z<1.62)continue
   const hit=test.cast([x,y,1.85],[x,y,1.5])
   if(hit)dist.push((1.85-.35*hit.t-z)*1e3)
  }
 }
 return {id,l,width,probes:dist.length,gap:ss(min(...dist)),through:dist.filter(x=>x<0).length}
}
const headgear=[],oldBand=[]
for(const l of [0,1,2])for(const id of ['tenugui','suge','sandogasa','jingasa']){
 for(const width of [.955,1,1.089]){
  headgear.push(hat(id,l,w,width))
  if(id==='tenugui')oldBand.push(hat(id,l,before,width))
 }
}
let choices=0
for(const profile of profiles.keys()){
 const sex=[2,4,5,6].includes(profile)?'女':'男'
 const actor={id:10000,rank:2,role:'脚夫',profile,sex,age:[48,24,33,64,28,52,71,37][profile],outfit:'rice'}
 const natural=w.dress(actor)
 assert(natural.hideHair&&natural.selected.head===(sex==='女'?'maru':profile===3?'shiro':'motodori'))
 assert(!w.dress(actor,{head:''}).hideHair)
 for(const id of [...haircuts,'tenugui','suge','sandogasa','jingasa','kabuto','zukin']){
  const s=w.dress(actor,{head:id})
  assert.equal(s.selected.head,id)
  assert.equal(s.items.filter(k=>w.parts.find(p=>p.id===k).slot==='head').length,1)
  assert.equal(s.hideHair,!['tenugui','suge','sandogasa','jingasa'].includes(id))
  choices++
 }
}
function allocation(){
 const file=path.join(city,'r35/京之町.html')
 const source=JSON.parse(fs.readFileSync(path.join(city,'r35/sources.json'),'utf8')).modules
 const map=require('./district-map.cjs')(file,true,{sliding:true,craftRows:true,rites:true,yoke:true})
 const sim=map.create()
 function census(count){
  sim.reset(count,'life')
  const items={},from={},triangles=[0,0,0],base=[0,0,0],added=[]
  for(const a of sim.actors){
   const p=prior.dress(a),q=w.dress(a),id=q.selected.head||'original',old=p.selected.head||'original'
   if(id!==old)added.push({uid:a.uid,role:a.role,age:a.age,sex:a.sex,id,old})
   assert.deepEqual(q.color,p.color)
   assert.equal(q.prop,p.prop)
   for(const key of Object.keys(p.selected))assert.equal(p.selected[key],q.selected[key])
   items[id]=(items[id]||0)+1;from[old]=(from[old]||0)+1
   for(const [suit,list,cost] of [[p,prior,base],[q,w,triangles]])for(const name of suit.items){
    const part=list.parts.find(r=>r.id===name)
    for(let j=0;j<3;j++)cost[j]+=part.lods[j].i.length/3
   }
  }
  return {n:sim.actors.length,items,from,triangles,base,added}
 }
 return {cityHash:map.info.sha256,release:source['wardrobe.js'],peak:census(200),full:census(null)}
}
// Average pigment over each triangle before the light, shadows and shader.
// The minimum altitude bounds the width of one bright triangle only.
function strands(){
 const file=path.join(city,'wardrobe-audit/locks-r35/wardrobe.js.txt')
 assert.equal(hash(file),'861d0a51fc35e343ab882c27de7aae0be83270d4df5a34acaef34e6b124aeb97')
 function quant(v){
  if(!v.length)return {n:0}
  v.sort((a,b)=>a-b)
  return {n:v.length,lo:ss(v[0]),median:ss(v[v.length>>1]),p95:ss(v[Math.floor(.95*v.length)]),hi:ss(v.at(-1))}
 }
 function sample(list,id,l){
  const part=get(id,l,list),v=mapped(part.v,preferred[id],true),i=part.i
  const widths=[],tips=[],temple=[],rim=rimPoints(v)
  for(let k=rim.length*18;k<v.length;k+=18){
   if(v[k+8]!==36)continue
   const x=v[k],y=v[k+1],z=v[k+2],q=atan2(-x,y)
   if(v[k+17]===1&&y>.022&&y<.042&&abs(x)>.06)temple.push(1e3*z)
   if(v[k+17]!==-1)continue
   const r=rim.findIndex(p=>p.q>q),a=rim[r-1],b=rim[r]
   const u=(q-a.q)/(b.q-a.q)
   tips.push(1e3*(a.z+u*(b.z-a.z)-z))
  }
  const sub=(a,b)=>[v[a]-v[b],v[a+1]-v[b+1],v[a+2]-v[b+2]]
  const light=a=>.27*v[a+12]+.62*v[a+13]+.11*v[a+14]
  if(id==='shiro')for(let k=0;k<i.length;k+=3){
   const a=18*i[k],b=18*i[k+1],c=18*i[k+2]
   if(v[a+8]!==36||light(a)+light(b)+light(c)<3*.43)continue
   const [x,y,z]=sub(a,b),[p,q,r]=sub(c,b)
   const area2=hypot(y*r-z*q,z*p-x*r,x*q-y*p)
   widths.push(1e3*area2/max(hypot(x,y,z),hypot(p,q,r),hypot(...sub(a,c))))
  }
  return {id,l,tipBelowEdge:quant(tips),templeZ:quant(temple),brightWidth:quant(widths)}
 }
 const rows=list=>haircuts.flatMap(id=>[0,1,2].map(l=>sample(list,id,l)))
 return {baseline:hash(file),old:rows(require(file).wardrobe(h,true,true,true,true)),current:rows(w)}
}
const allocationStats=process.argv.includes('--city')?allocation():undefined
const result={allocation:allocationStats,strands:process.argv.includes('--strands')?strands():undefined,files:{probe:hash(__filename),wardrobe:hash(current),baseline:hash(baseline),N:hash(source),
 render:hash(path.join(__dirname,'render.js'))},choices,styles,oldStyles,headgear,oldBand}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else{
 for(const p of styles){
  const a=p.profiles[p.preferred]
  console.log(p.id,p.l,a.lo,a.hi,p.earHidden,p.open,p.triangles)
 }
 for(const id of ['tenugui','suge','sandogasa','jingasa']){
  const hats=headgear.filter(p=>p.id===id)
  console.log(id,min(...hats.map(p=>p.gap)),hats.reduce((s,p)=>s+p.through,0))
 }
}
