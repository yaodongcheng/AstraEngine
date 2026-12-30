// Head-local assessment. Only the original N shell, ears and hand-built
// head attachments are used. Face shape deltas and expressions are absent.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {columns}=require('../kyoto-actor/columns.js')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const human=require('../kyoto-actor/humanoid.js').humanoid()
const folder=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const base=path.join(folder,'kyoto-living-r21/wardrobe-audit/handoff-a/wardrobe.js.txt')
const hash=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex')
assert.equal(hash(base),'00ac596112b97f104ff572449f877837ecb22a672331aab2904293f22b194af7')
const old=require(base).wardrobe(human),current=require('./wardrobe.js').wardrobe(human)
const source=path.join(folder,'kyoto-life-r20/actor-01/n/四条町人.html')
const text=fs.readFileSync(source,'utf8'),tag='const people=await actorRenderer(',p=text.indexOf(tag)+tag.length
const mesh=JSON.parse(text.slice(p,text.indexOf(',anim)',p))).meshes[1]
const unpack=(s,stride)=>columns(require('node:zlib').gunzipSync(Buffer.from(s,'base64')),stride,true).buffer
const head=new Float32Array(unpack(mesh.v,18)),tri=new Uint32Array(unpack(mesh.i,1))
const shell=createMeshQuery(head,tri,{stride:18,include:k=>head[tri[k]*18+8]===16})
const ears=createMeshQuery(head,tri,{stride:18,include:k=>[14,15].includes(head[tri[k]*18+8])})
const ids=['maru','kushi','yui','short','queue'],profiles=[5,6,4,2,0]
const report={
 scope:'N neutral skull and ears without face morphs. Head-local space. Hairline pullback approximated with the same position formula as render.js. Ears use 1 mm orthographic side grids. Nape samples interpolate the first panel edge at 0.5 degree azimuth intervals. Crown samples use 72 azimuths, 16 elevations. No pixel, lighting, GPU or mesh self-intersection claims.',
 sources:{n:hash(source),prior:hash(base),current:hash(path.join(__dirname,'wardrobe.js'))},
 before:[],after:[],summary:{}
}
const {PI,sin,cos,hypot,atan2,abs,max,min}=Math
function smooth(x,a,b){
 const t=min(1,max(0,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
function mapped(v,face){
 const result=v.slice()
 for(let k=0;k<v.length;k+=18){
  const x=v[k],y=v[k+1],z=v[k+2]
  if(v[k+8]!==36||y<=.045||z<=1.566)continue
  const hair=smooth(y,.045,.089)*(1-smooth(z,1.625,1.665))
  const lock=sin(288*x+.84*cos(471*x+120*z))+sin(110*x)
  result[k+1]-=hair*(.010+.0017*lock)
  result[k+2]+=hair*(.006+.0024*lock+.004*sin(x*59+face))
 }
 return result
}
const earGrid=[]
for(const side of [-1,1])for(let y=-9;y<=23;y++)for(let z=1529;z<=1582;z++){
 const a=[side*.2,y*.001,z*.001],b=[0,y*.001,z*.001],t=ears.cast(a,b)?.t
 if(t!=null&&t<.66)earGrid.push([a,b,t])
}
function examine(part,lod,now){
 const {v,i}=part.lods[lod],points=mapped(v,profiles[ids.indexOf(part.id)])
 let width=1
 while(v[width*18+7]===0)width++
 assert(width>16)
 const stats={id:part.id,lod,vertices:v.length/18,triangles:i.length/3,earTested:earGrid.length,earHidden:0,crown:0,open:0,edge:width}
 const hair=createMeshQuery(points,i,{stride:18})
 for(const [a,b,t] of earGrid)if(hair.cast(a,b,t))stats.earHidden++
 for(let az=0;az<360;az+=5)for(let el=12;el<90;el+=5){
  const q=az*PI/180,h=el*PI/180
  const a=[0,0,1.58],b=[sin(q)*.3*cos(h),cos(q)*.3*cos(h),1.58+sin(h)*.3]
  stats.crown++
  if(!hair.cast(a,b)&&!shell.cast(a,b))stats.open++
 }
 const rim=[],band=[]
 for(let k=0;k<v.length;k+=18){
  if(now&&v[k+17]<0){
   assert.equal(lod,0)
   assert(k>=width*18&&v[k+17]>=-1)
   stats.strandVertices=(stats.strandVertices||0)+1
  }else if(now)assert.equal(v[k+17]||0,k<width*18?1:0)
  if(k>=width*18)continue
  const [x,y,z]=points.subarray(k,k+3),q=atan2(-x,y)
  rim.push({q,x,y,z})
  const j=k+18*width
  band.push(1000*hypot(points[j]-x,points[j+1]-y,points[j+2]-z))
 }
 stats.bandMM=now?[min(...band),max(...band)]:null
 const gaps=[]
 for(let deg=-179.5;deg<=179.5;deg+=.5){
  if(abs(deg)<124)continue
  const q=deg*PI/180
  let p=1
  while(p<rim.length-1&&rim[p].q<q)p++
  const a=rim[p-1],b=rim[p],s=sin(q),c=cos(q)
  const f=a.x*c+a.y*s,g=b.x*c+b.y*s,t=f/(f-g)
  assert(t>=-.001&&t<=1.001)
  const x=a.x+t*(b.x-a.x),y=a.y+t*(b.y-a.y),z=a.z+t*(b.z-a.z)
  const h=shell.cast([-.2*s,.2*c,z],[0,0,z])
  assert(h)
  gaps.push(1000*(hypot(x,y)-.2*(1-h.t)))
 }
 stats.gapMM={samples:gaps.length,min:min(...gaps),max:max(...gaps),avgAbs:gaps.reduce((a,b)=>a+abs(b),0)/gaps.length}
 return stats
}
for(const [label,w] of [['before',old],['after',current]]){
 for(const id of ids)for(const lod of [0,1,2])report[label].push(examine(w.parts.find(p=>p.id===id),lod,w===current))
 const list=report[label],sum=key=>list.reduce((a,b)=>a+b[key],0)
 report.summary[label]={vertices:sum('vertices'),triangles:sum('triangles'),crown:sum('crown'),open:sum('open'),earTested:sum('earTested'),earHidden:sum('earHidden'),
  napeSamples:list.reduce((a,b)=>a+b.gapMM.samples,0),avgAbsGapMM:list.reduce((a,b)=>a+b.gapMM.avgAbs,0)/list.length,
  gapMM:[min(...list.map(s=>s.gapMM.min)),max(...list.map(s=>s.gapMM.max))]}
}
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2))
else{console.log(report.summary);console.table(report.after.map(({id,lod,earHidden,open,bandMM,gapMM})=>({id,lod,earHidden,open,bandMM,...gapMM})))}
assert.equal(report.summary.after.open,0)
assert(report.summary.after.earHidden<report.summary.before.earHidden)
assert(report.summary.after.avgAbsGapMM<report.summary.before.avgAbsGapMM)
