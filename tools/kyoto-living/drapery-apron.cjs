// Compare two ways of skinning the R47 apron on the same garment, pose,
// hem tapes and hands. Restricted to native N meshes on this PC.
const assert=require('node:assert/strict')
const {rig,profile,pieces,hashes,sha,ward,clothes}=require('./drapery-check.cjs')
const {wardrobeDrapeGLSL}=clothes
const {draperyApron}=require('./drapery.js')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {abs,min,max,hypot,round,sin,cos,sqrt}=Math
const quant=x=>round(x*1e3)/1e3,mm=x=>quant(x*1e3)
const mix=(a,b,t)=>a+t*(b-a)
const smoothstep=(a,b,t)=>{const x=min(1,max(0,(t-a)/(b-a)));return x*x*(3-2*x)}
const expr=wardrobeDrapeGLSL(true).split('// lap profile begin')[1].split('// lap profile end')[0]
assert(/^[\da-zA-Z\s.+=()*,;\/-]+$/.test(expr))
const lap=new Function('smoothstep','mix','sin','cos','sqrt','min','abs','x','y','z','height','shin','leftShin','ox','oy','oz',
 '"use strict";'+expr.replace(/\bfloat /g,'const ')+';return [sx,sy,support]').bind(null,smoothstep,mix,sin,cos,sqrt,min,abs)
const get=id=>ward.parts.find(p=>p.id===id)
const base=get('apron'),original=base.lods.map(({v})=>v.slice())
const start=performance.now(),candidate=draperyApron(ward)
const prepareMs=quant(performance.now()-start)
const controls=[]
const native=profile(),hands=[],edges=[]
const obiStart=pieces.find(p=>p.name==='Obi').base,obiEnd=pieces.filter(p=>p.name==='Obi').at(-1)
const obiIndices=native.levels.map(i=>i.filter(n=>n>=obiStart&&n<obiEnd.base+obiEnd.count).map(n=>n-obiStart))
for(const {base,count,name} of pieces)if(/Wrist|Finger|Thumb/.test(name)){
 for(let i=base;i<base+count;i++)if(native.before[12*i+2]<.85)hands.push(12*i)
}
assert(hands.length>500)
{
 const ids=new Map(hands.map((k,i)=>[k/12,i])),seen=new Set()
 const i=native.levels[0]
 for(let k=0;k<i.length;k+=3)if(ids.has(i[k])||ids.has(i[k+1])||ids.has(i[k+2]))for(let j=0;j<3;j++){
  const a=ids.get(i[k+j]),b=ids.get(i[k+(j+1)%3])
  if(a===undefined||b===undefined)continue
  const key=min(a,b)*65536+max(a,b)
  if(!seen.has(key))edges.push([a,b])
  seen.add(key)
 }
}
assert(edges.length>hands.length)
for(const [j,{v,i}] of candidate.lods.entries()){
 assert.deepEqual(original[j],base.lods[j].v)
 const w=[23,15,9][j],rim=w*(j===2?6:13)
 assert.equal(v.length,original[j].length+4*w*18)
 assert.equal(i.length,base.lods[j].i.length+12*(w-1))
 for(let q=0;q<i.length;q++)assert(i[q]<v.length/18)
 assert(v.every(Number.isFinite))
 for(let k=0;k<v.length;k+=18)assert(abs(hypot(v[k+3],v[k+4],v[k+5])-1)<1e-5)
 let minArea=Infinity,minDot=1
 for(let k=0;k<i.length;k+=3){
  const a=18*i[k],b=18*i[k+1],c=18*i[k+2]
  const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2]
  const X=v[c]-v[a],Y=v[c+1]-v[a+1],Z=v[c+2]-v[a+2]
  const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X,r=hypot(nx,ny,nz)
  minArea=min(minArea,.5e6*r)
  minDot=min(minDot,(nx*v[a+3]+ny*v[a+4]+nz*v[a+5])/r)
 }
 assert(minArea>1&&minDot>.80)
 controls.push({lod:j,minAreaMM2:quant(minArea),minDot:quant(minDot),addedFaces:(i.length-base.lods[j].i.length)/3})
 for(let q=0;q<4*w;q++)for(const c of [0,1,2,3,4,5,9,10,11])
  assert.equal(v[original[j].length+18*q+c],v[18*(rim+q)+c])
 for(let k=0;k<original[j].length;k+=18){
  assert(v[k+11]>=0&&v[k+11]<=1)
  assert([1,28,55].includes(v[k+9])&&[2,28,55].includes(v[k+10]))
  for(let r=0;r<18;r++)if(v[k+r]!==original[j][k+r]){
   assert(Number.isFinite(v[k+r]))
   assert(r<6||(r>=9&&r<=11))
  }
 }
}
function at(v,k,m,drape){
 const x=v[k],y=v[k+1],z=v[k+2],a=v[k+9]*16,b=v[k+10]*16,t=v[k+11]
 const f=i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]
 const p=[0,1,2].map(r=>mix(f(a+r),f(b+r),t))
 const height=.887*m[26]+m[30]
 if(!drape||height>=.516||z>=.842||y<=-.108||![28,29,55,56].includes(a/16))return p
 return lap(x,y,z,height,m[904],m[472],...p)
}
function pose(layer,m,drape){
 const p=[]
 for(let k=0;k<layer.v.length;k+=18)p.push(at(layer.v,k,m,drape))
 const mesh=createMeshQuery(p.flat(),layer.i)
 return {p,mesh}
}
function probe(layer,under,m,drape,lod,views,hand,belt){
 const {v,i}=layer,{p,mesh}=pose(layer,m,drape)
 const w=[23,15,9][lod],h=lod===2?6:13,rim=w*h
 const eyes=views.map(([q,d,z])=>({q,eye:[-sin(q)*d/.92,cos(q)*d/.92,z+.31/.945],
  total:0,hidden:0,rim:0,broken:0,tape:0,loose:0}))
 let hit=0,n=0,gap=1,worst=null,crossings=0,waist=0,example=null
 if(hand)for(const [a,b] of edges){
  const c=mesh.cast(hand[a],hand[b])
  if(c){
   crossings++
   if(v[18*i[c.offset]+2]>.89)waist++
   if(!example)example={a:hand[a].map(mm),b:hand[b].map(mm),
    triangle:Array.from(i.slice(c.offset,c.offset+3),j=>Array.from(v.slice(18*j,18*j+3),mm))}
  }
 }
 if(hand)for(const pos of hand){
  const [x,y,z]=pos
  const cut=mesh.cast([x,y,.67],[x,y,.02])
  if(!cut||v[18*i[cut.offset]+2]>.89)continue
  const d=z-(.67-.65*cut.t)
  n++
  if(d<-.0005)hit++
  if(d<gap){
   gap=d
   worst=[pos.map(mm),Array.from(i.slice(cut.offset,cut.offset+3),j=>Array.from(v.slice(18*j,18*j+3),mm))]
  }
 }
 const stretch=[],checked=new Set(),seam={obi:0,skirt:0,trim:0,topEdge:0,waistCord:0}
 for(let k=0;k<i.length;k+=3){
  const a=i[k],b=i[k+1],c=i[k+2]
  for(let e=0;e<3;e++){
   const x=i[k+e],y=i[k+(e+1)%3],key=min(x,y)*65536+max(x,y)
   if(checked.has(key))continue
   checked.add(key)
   const low=min(v[18*x+2],v[18*y+2]),high=max(v[18*x+2],v[18*y+2])
   if(a<rim||a>=base.lods[lod].v.length/18){
    const len=hypot(v[18*x]-v[18*y],v[18*x+1]-v[18*y+1],v[18*x+2]-v[18*y+2])
    if(len>.008)stretch.push(hypot(p[x][0]-p[y][0],p[x][1]-p[y][1],p[x][2]-p[y][2])/len)
   }
   if(high>.900&&belt.cast(p[x],p[y])){
    seam.obi++
    if(a>=rim+6*w&&a<base.lods[lod].v.length/18)seam.waistCord++
    if(a>=rim+4*w&&a<rim+6*w)seam.topEdge++
   }
   if(low<1.060&&under.mesh.cast(p[x],p[y])){
    seam.skirt++
    if(a>=rim&&a<rim+4*w)seam.trim++
   }
  }
  if(a>=rim+4*w&&a<base.lods[lod].v.length/18)continue
  const tape=a>=rim&&a<rim+4*w
  const A=p[a],B=p[b],C=p[c],center=A.map((x,j)=>(x+B[j]+C[j])/3)
  const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2]
  const X=C[0]-A[0],Y=C[1]-A[1],Z=C[2]-A[2]
  const u=y*Z-z*Y,t=z*X-x*Z,r=x*Y-y*X
  for(const view of eyes){
   const {eye}=view,dx=eye[0]-center[0],dy=eye[1]-center[1],dz=eye[2]-center[2]
   const d=hypot(dx,dy,dz),area=abs(dx*u+dy*t+dz*r)/(d*d*d)
   const own=(1-(mesh.cast(eye,center)?.t??1))*d
   if(own>.0005){
    if(tape){view.tape+=area;view.loose+=area}
    continue
   }
   const other=under.mesh.cast(eye,center),behind=(1-(other?.t??1))*d>.0005
   if(behind&&(1-other.t)*d<.055&&!tape)view.near=(view.near||0)+area
   if(tape){view.tape+=area;if(behind)view.loose+=area}
   else{
    view.total+=area
    if(behind)view.hidden+=area
    if(v[18*a+2]<.814){view.rim+=area;if(behind)view.broken+=area}
   }
  }
 }
 stretch.sort((a,b)=>a-b)
 return {seam,palm:hand?{n,hit,gapMM:n?mm(gap):null,worst,crossings,waist,example}:null,
  stretch95:quant(stretch[Math.floor(.95*stretch.length)]),stretchMax:quant(stretch.at(-1)),
  views:eyes.map(o=>({q:o.q,hidden:quant(o.hidden/o.total),near:quant((o.near||0)/o.total),hem:quant(o.broken/o.rim),tape:quant(o.loose/o.tape)}))}
}
const eyes=[[0,2.24,.38],[.54,3.12,.64],[-.54,2.24,.38],[-1.37,2.54,.50]]
function compare(id,lod,motion,time=4,drape=true,views=eyes){
 const a={id:31,sex:'女',width:.92,height:.945,outfit:'asagi',motion,lod}
 a.suit=ward.dress(a,{skirt:id})
 a.handTool=a.suit.tool
 const m=rig.sample(a,time)
 const under=pose(get(id).lods[lod],m,drape)
 const b=[]
 for(let j=obiStart;j<obiEnd.base+obiEnd.count;j++)b.push(...at(native.before,12*j,m,false))
 const belt=createMeshQuery(b,obiIndices[lod])
 const hand=.887*m[26]+m[30]<.516?hands.map(k=>at(native.before,k,m,false)):null
 const before=probe(base.lods[lod],under,m,drape,lod,views,hand,belt)
 const after=probe(candidate.lods[lod],under,m,drape,lod,views,hand,belt)
 return {id,lod,motion,time,drape,before,after}
}
function audit(full=false){
 const rows=[]
 for(const id of full?['hakama','suso','kasane']:['hakama'])
 for(const lod of [0,1,2]){
  for(const [motion,t] of [['正坐',4],['盘坐',4],['静立',0],['行走',.28],['行走',.73]])rows.push(compare(id,lod,motion,t))
  if(full)for(const motion of ['正坐','盘坐'])for(const t of [1.2,1.3,1.5,1.55,1.8,1.85,2,2.1])rows.push(compare(id,lod,motion,t))
 }
 const withoutLap=full?[0,1,2].map(l=>compare('hakama',l,'正坐',4,false)):[]
 if(process.argv.includes('--r47'))for(const {before,after,time,motion} of rows){
  assert.equal(after.seam.obi,0)
  if(after.palm)assert.equal(after.palm.crossings,0)
  if(time===4&&['正坐','盘坐'].includes(motion)){
   assert(after.views[0].hem<before.views[0].hem)
   assert(after.views[0].tape<before.views[0].tape)
  }
 }
 return {hashes:{...hashes,'drapery-apron.cjs':sha(__filename)},prepareMs,controls,hands:hands.length,handEdges:edges.length,withoutLap,
  bytes:candidate.lods.map(({v,i})=>({v:v.byteLength,i:i.byteLength})),rows}
}
if(require.main===module){
 const data=audit(process.argv.includes('--full'))
 if(process.argv.includes('--json'))console.log(JSON.stringify(data,null,2))
 else for(const {id,lod,motion,time,before,after} of data.rows){
  const summary=t=>[t.views[0].hidden,t.views[0].hem,t.views[0].tape,t.stretchMax,t.palm?.gapMM??'-',t.palm?.crossings??'-'].join('/')
  console.log(id,lod,motion,time,summary(before),'->',summary(after))
 }
}
module.exports={audit,compare,base,candidate,ward,hands,at,get,eyes}
