// Targeted CPU comparison. The same skinned panels, trims, stockings and
// sandals feed both projections. No browser, readback or scene writeback.
const os=require('node:os'),fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
try{os.setPriority(process.pid,os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {sin,cos,sqrt,abs,min,max,round,hypot}=Math
const h=require('../kyoto-actor/humanoid.js').humanoid()
const root=path.join(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const baseline=path.join(root,'wardrobe-audit/parasol-r38/wardrobe.js.txt')
const release=require(path.join(root,'r39/sources.json')).modules
const hash=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')
assert.equal(hash(baseline),release['wardrobe.js'])
const args=process.argv.slice(2),all=args.includes('--all'),locked=args.includes('--r40'),next=args.includes('--next')
assert(!(next&&locked))
const folder=path.join(root,'wardrobe-audit/lap-r40-source')
const candidate=locked?path.join(folder,'wardrobe.js.txt'):path.join(__dirname,'wardrobe.js')
const {wardrobe,wardrobeDrapeGLSL}=require(candidate)
const motion=locked||next?path.join(folder,'motion.js.txt'):path.join(root,'wardrobe-audit/parasol-r38/motion.js.txt')
const modules=locked||next?require(path.join(root,'r40/sources.json')).modules:release
assert.equal(hash(motion),modules['motion.js'])
if(locked)assert.equal(hash(candidate),modules['wardrobe.js'])
const rig=require(motion).livingRig(require('@astra/engine/animation'),h)
const old=require(baseline),w=wardrobe(h,true,true,true,true,true)
assert.equal(old.wardrobeDrapeGLSL(),wardrobeDrapeGLSL(false))
assert.equal(old.wardrobe.toString(),wardrobe.toString())
const get=(id,l)=>w.parts.find(p=>p.id===id).lods[l]
rig.bindTools(w.parts)
const clamp=x=>min(1,max(0,x)),mix=(x,y,a)=>x+(y-x)*a
const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
let shader=wardrobeDrapeGLSL(true)
// CPU-only trial. The compiled candidate is never rewritten by this probe.
const instep=Number(args.find(s=>s.startsWith('--instep='))?.slice(9)||0)
if(instep){
 assert(locked&&Number.isInteger(instep)&&abs(instep)<=240)
 shader=shader.replace('float zSeat=.110+',`float zSeat=.110+${instep/1000}*smoothstep(.174,.238,height)*(1.-smoothstep(.27,.363,height))*(1.-smoothstep(.269,.440,z))+`)
}
// Exercise exactly the scalar profile in the local vertex hook. Only a
// restricted list of identifiers and arithmetic can enter the test.
const expr=shader.split('// lap profile begin')[1].split('// lap profile end')[0]
assert(/^[\da-zA-Z\s.+=()*,;\/-]+$/.test(expr))
const profile=new Function('smoothstep','mix','sin','cos','sqrt','min','abs','x','y','z','height','shin','leftShin','ox','oy','oz',
 '"use strict";'+expr.replace(/\bfloat /g,'const ')+';return [sx,sy,support,lapWeight,pressure,across,roll,fold]').bind(null,smoothstep,mix,sin,cos,sqrt,min,abs)
const quant=x=>round(x*1e3)/1e3,mm=x=>quant(x*1e3)
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
function at(v,k,m,lap,bed=false){
 const x=v[k],y=v[k+1],z=v[k+2],part=v[k+8],a=v[k+9]*16,b=v[k+10]*16,t=v[k+11]
 const f=i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]
 const p=[mix(f(a),f(b),t),mix(f(a+1),f(b+1),t),mix(f(a+2),f(b+2),t)]
 const j=a/16,lift=bed?.013:0
 if(lap&&!bed&&(part===39||part===30)&&z<.842&&y>-.108&&[28,29,55,56].includes(j)){
  const height=.887*m[26]+m[30]
  if(height<.516){
   const q=profile(x,y,z,height,m[56*16+8],m[29*16+8],p[0],p[1],p[2])
   for(let i=0;i<3;i++)p[i]=q[i]
  }
 }
 if(part>=30&&p[2]<.02+lift&&z<.95&&(j>=28&&j<=31||j>=55&&j<=58||j===1)){
  if(part===39||part===30&&(j===1||z>.12)){
   const excess=.02+lift-p[2],settle=smoothstep(0,.048,excess)
   const ridge=.007+.004*cos(36*x+20*z+excess*54)
   const u=x*3.1*excess*settle,d=(.36-y)*excess*settle,r=bed?1+9*hypot(u,d):1
   p[0]+=u/r;p[1]+=d/r;p[2]=lift+mix(.02/(1+50*excess),ridge,settle)
  }else p[2]=max(lift,p[2])
 }
 if(bed)p[2]=max(lift,p[2])
 return p
}
let original
function native(){
 if(original)return original
 const folder=path.resolve(root,'../kyoto-life-r20/actor-01/n')
 const {pieces,reports}=require(path.join(folder,'inputs.json'))
 const html=fs.readFileSync(path.join(folder,reports[0].file),'utf8')
 const tag='const people=await actorRenderer(',k=html.indexOf(tag)+tag.length
 const [body]=JSON.parse(html.slice(k,html.indexOf(',anim)',k))).meshes
 const unpack=(s,stride)=>require('../kyoto-actor/columns.js').columns(require('node:zlib').gunzipSync(Buffer.from(s,'base64')),stride,true).buffer
 const v=old.wardrobeTailor(new Float32Array(unpack(body.v,12)),pieces,2)
 const i=new Uint32Array(unpack(body.i,1))
 function group(pattern){
  const points=[],faces=[]
  for(const {name,first,triangles,count,base} of pieces){
   if(!pattern.test(name))continue
   const offset=points.length/18
   for(let n=0;n<count;n++)points.push(...v.subarray(12*(base+n),12*(base+n+1)),0,0,0,0,0,0)
   for(let n=first;n<first+triangles*3;n++)faces.push(i[n]-base+offset)
  }
  assert(points.length&&faces.length&&faces.every(p=>p>=0&&p<points.length/18))
  return {v:new Float32Array(points),i:new Uint32Array(faces)}
 }
 return original={feet:group(/Tabi|Sole|Waraji/),hands:group(/Wrist|Finger|Thumb/)}
}
function model(id,l){
 const nativeFoot=args.includes('--native')||(args.includes('--mixed')&&id==='hakama')
 const {i,v}=get(id,l),feet=nativeFoot?native().feet:get('tabi',l)
 const first=i.findIndex(a=>v[a*18+8]===39)
 assert(first>0&&first%3===0)
 const edges=[],base=[],seen=new Set()
 for(let j=0;j<v.length;j+=18)base.push(v.slice(j,j+3))
 for(let j=first;j<i.length;j+=3)for(let k=0;k<3;k++){
  const a=i[j+k],b=i[j+(k+1)%3],key=min(a,b)*65536+max(a,b)
  if(seen.has(key))continue
  seen.add(key)
  if(v[18*a+8]!==39||abs(v[18*a])>.20||v[18*a+1]<.035||v[18*a+2]>.68)continue
  const rest=dist(base[a],base[b])
  if(rest>.008)edges.push({a,b,rest})
 }
 const indices=new Uint32Array(i.length+feet.i.length)
 indices.set(i)
 for(let k=0;k<feet.i.length;k++)indices[i.length+k]=base.length+feet.i[k]
 return {i,v,feet,edges,first,indices,id,l,nativeFoot}
}
function pose(model,m,lap,bed=false){
 const points=[]
 for(const stream of [model.v,model.feet.v])for(let k=0;k<stream.length;k+=18)points.push(at(stream,k,m,lap,bed))
 return points
}
function probe(model,p){
 const ratios=[],lengths=[],hot=[]
 for(const {a,b,rest} of model.edges){
  const d=dist(p[a],p[b])
  ratios.push(d/rest);lengths.push(d)
  if(process.argv.includes('--hot')&&(d>.12||d>1.78*rest)){
   const edge=i=>Array.from(model.v.slice(18*i,18*i+3),mm).join(',')
   hot.push({d:mm(d),rest:mm(rest),ratio:quant(d/rest),a:edge(a),b:edge(b)})
  }
 }
 ratios.sort((a,b)=>a-b)
 const z=min(...p.slice(0,model.v.length/18).map(v=>v[2]))
 assert(z>=0)
 return {low:mm(z),shoeLow:mm(min(...p.slice(model.v.length/18).map(v=>v[2]))),edges:ratios.length,over2:ratios.filter(v=>v>2).length,maxStretch:quant(ratios.at(-1)),hot:hot.sort((a,b)=>b.ratio-a.ratio).slice(0,8),
  p95:quant(ratios[Math.floor(ratios.length*.95)]),longest:mm(max(...lengths))}
}
// Compare interpolated shading direction with geometric triangle normals.
// This is in the actor's local frame. The eventual screen result also
// depends on anisotropic scale, texture, backface policy and the lighting.
function normals({v,i,first},p,m,lap){
 const length=a=>hypot(...a),unit=a=>{const n=length(a);return a.map(x=>x/(n||1))}
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
 const cache=new Map()
 let low=1,flipped=0,area=0,cosine=0,count=0,opposed=0
 function atVertex(j){
  if(cache.has(j))return cache.get(j)
  const k=j*18,x=v[k],y=v[k+1],z=v[k+2],a=v[k+9]*16,b=v[k+10]*16,t=v[k+11]
  const f=i=>v[k+3]*m[i]+v[k+4]*m[i+4]+v[k+5]*m[i+8]
  let n=[0,1,2].map(i=>mix(f(a+i),f(b+i),t))
  const h=.887*m[26]+m[30]
  if(lap&&h<.516&&z<.842&&y>-.108&&[28,29,55,56].includes(a/16)){
   // Pressure depends on skinned position before the floor correction.
   const g=i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]
   const [,,,w,pressure,c,r,s]=profile(x,y,z,h,m[904],m[472],...[0,1,2].map(i=>mix(g(a+i),g(b+i),t)))
   if(w+pressure>.001){
    const target=unit([2.25*x-.19*cos(49*x+13*z),mix(1,.21+2.24*s*(1-s),c),mix(r/sqrt(r*r+.0016),.91,c)])
    const palm=unit([.108*sin(66*x),mix(.682,.437,c),1])
    n=n.map((q,i)=>mix(mix(q,target[i],w*.82),palm[i],pressure*.73))
   }
  }
  low=min(low,length(n))
  cache.set(j,n)
  return n
 }
 for(let k=first;k<i.length;k+=3){
  const a=i[k],b=i[k+1],c=i[k+2]
  if(v[18*a+8]!==39||abs(v[18*a])>.2||v[18*a+1]<.035||v[18*a+2]>.68)continue
  const face=cross(sub(p[b],p[a]),sub(p[c],p[a]))
  if(length(face)<1e-10)continue
  const n=unit([0,1,2].map(i=>atVertex(a)[i]+atVertex(b)[i]+atVertex(c)[i]))
  const dot=face[0]*n[0]+face[1]*n[1]+face[2]*n[2]
  if(dot<0){flipped++;opposed+=length(face)}
  area+=length(face);cosine+=dot;count++
 }
 assert(count>0&&low>.0001)
 return {count,flipped,minLength:quant(low),weightedCosine:quant(cosine/area),opposedFraction:quant(opposed/area)}
}
function contact(model,p,m){
 const cloth=createMeshQuery(p.flat(),model.i,{first:model.first,count:model.i.length-model.first})
 const shoe=createMeshQuery(p.flat(),model.indices,{first:model.i.length,count:model.feet.i.length})
 const mesh=args.includes('--sight')?createMeshQuery(p.flat(),model.indices):null
 const [width,height]=model.id==='kasane'?[1,1]:[.92,.945]
 const sight=mesh?[[3.12,.64,.54],[2.54,.5,-1.37],[2.24,.38,0],[2.24,.38,-.54]].map(([d,z,q])=>({
  eye:[-sin(q)*d/width,cos(q)*d/width,z+.31/height],q,visible:0,nearest:1
 })):[]
 const samples=[],shoeSamples=[]
 function lines(i,start,end,mesh){
  let count=0,hit=0
  const seen=new Set()
  for(let k=start;k<end;k+=3)for(let j=0;j<3;j++){
   const a=i[k+j],b=i[k+(j+1)%3],key=min(a,b)*65536+max(a,b)
   if(seen.has(key))continue
   seen.add(key);count++
   const c=mesh.cast(p[a],p[b])
   if(c){
    hit++
    // The two edge directions meet at the same physical seam. Count
    // samples near the silhouette only when no other cloth, shin or shoe
    // face lies more than 0.5 mm in front of the intersection.
    if(mesh){
     const point=p[a].map((u,j)=>mix(u,p[b][j],c.t))
     for(const view of sight){
      const {eye}=view
      const hit=mesh.cast(eye,point.map((u,j)=>u+.01*(u-eye[j])))
      if(!hit)continue
      const hide=dist(eye,point)*(1-1.01*hit.t)
      view.nearest=min(view.nearest,hide)
      if(hide<.0005)view.visible++
     }
    }
    if(process.argv.includes('--hot')&&mesh===shoe)samples.push({a,b,
     original:[0,1,2].map(j=>mm(mix(model.v[a*18+j],model.v[b*18+j],c.t))),
     world:[0,1,2].map(j=>mm(mix(p[a][j],p[b][j],c.t)))})
    if(process.argv.includes('--hot')&&mesh===cloth)shoeSamples.push({a,b,
     original:Array.from(model.i.slice(c.offset,c.offset+3),id=>Array.from(model.v.slice(18*id,18*id+3),mm)),
     world:[0,1,2].map(j=>mm(mix(p[a][j],p[b][j],c.t)))})
   }
  }
  return {count,hit}
 }
 const a=lines(model.indices,model.i.length,model.indices.length,cloth)
 const b=lines(model.i,model.first,model.i.length,shoe)
 let hand
 if(process.argv.includes('--hands')){
  const {v,i}=native().hands
  const points=[]
  let n=0,tested=0,palm=0
  for(let k=0;k<v.length;k+=18)points.push(at(v,k,m,false))
  const seen=new Set()
  for(let k=0;k<i.length;k+=3)for(let j=0;j<3;j++){
   const x=i[k+j],y=i[k+(j+1)%3],key=min(x,y)*65536+max(x,y)
   if(seen.has(key))continue
   seen.add(key);tested++
   if(cloth.cast(points[x],points[y])){
    n++
    if(max(v[18*x+2],v[18*y+2])<.85)palm++
   }
  }
  let worst=1,target=null,forearm=1
  for(const [j,p] of points.entries()){
   const [x,y,z]=p
   if(z>.59)continue
   const a=[x,y,.65],b=[x,y,.04],hit=cloth.cast(a,b)
   if(!hit)continue
   const gap=z-(.65-.61*hit.t)
   if(v[18*j+2]>=.85){forearm=min(forearm,gap);continue}
   if(gap<worst){
    worst=gap;target={point:p.map(mm),tri:Array.from(model.i.slice(hit.offset,hit.offset+3),id=>Array.from(model.v.slice(18*id,18*id+3),mm))}
   }
  }
  hand={tested,hit:n,palm,gap:mm(worst),forearm:mm(forearm),target}
 }
 for(const v of sight)v.nearest=mm(v.nearest)
 return {edges:a.count+b.count,shoe:a.hit,cloth:b.hit,samples,shoeSamples,hand,sight}
}
function view(model,p,q){
 const c=cos(q),s=sin(q),eye=[-s*3.12,c*3.12,.96]
 const mesh=createMeshQuery(p.flat(),model.indices)
 const stats={q,cloth:0,lining:0,shoe:0,empty:0,widestLining:0}
 const diagram=[]
 // Intersect a local 560 by 328 mm window in front of the knees at
 // 4 mm spacing. Keep intended toe exposure separate from shin lining.
 for(let z=10;z<338;z+=4){
  let width=0,line=''
  for(let x=-278;x<=278;x+=4){
   const target=[x*.001*c,.31+x*.001*s,z*.001]
   const hit=mesh.cast(eye,target.map((u,i)=>u+.65*(u-eye[i])))
   const key=!hit?'empty':hit.offset<model.first?'lining':hit.offset<model.i.length?'cloth':'shoe'
   if(key==='lining'){width+=4;stats.widestLining=max(width,stats.widestLining)}else width=0
   stats[key]++
   if(q===0&&(x+278)%8===0)line+=({cloth:'.',lining:'L',shoe:'S',empty:' '})[key]
  }
  if(q===0&&z%16===10)diagram.unshift(line)
 }
 if(q===0&&process.argv.includes('--hot'))stats.diagram=diagram
 return stats
}
// Transition samples deliberately avoid the mesh query tree. Track the same
// subset of front-panel vertices on the way in and out and look for motion
// introduced outside the target poses. Include the bedding bypass.
function transitions(id,l,actor){
 const {v}=get(id,l),keys=[]
 for(let k=0;k<v.length;k+=18){
  if(v[k+8]!==39||v[k+1]<=.035||v[k+2]>=.842||abs(v[k])>.2)continue
  if(k%90===0)keys.push(k)
 }
 assert(keys.length>5)
 const tests=[]
 for(const [motion,duration,rate,active] of [
  ['正坐',8,30,true],['盘坐',8,30,true],['打盹',8,4,true],
  ['行走',2,4],['奔跑',2,4],['蹲下',4,4],['坐下',5,4],['起身',5,4],['侧卧',16,4]
 ]){
  const a={id:actor,motion},bed=motion==='侧卧',peaks={},raw={}
  let changed=0,frames=0,lowest=1,height=1.2,prev=null
  function peak(name,val,k,time){
   if(peaks[name]&&val<=raw[name])return
   raw[name]=val
   peaks[name]={mm:mm(val),time:quant(time),vertex:k/18,bind:Array.from(v.slice(k,k+3),mm)}
  }
  for(let i=0;i<=duration*rate;i++){
   const time=i/rate,m=rig.sample(a,time),pts=[]
   height=min(height,.887*m[26]+m[30])
   let moved=false
   for(const [j,k] of keys.entries()){
    const p=at(v,k,m,false,bed),q=at(v,k,m,true,bed),d=dist(p,q)
    assert(Number.isFinite(d)&&q[2]>=0)
    lowest=min(lowest,q[2])
    if(d>1e-7){moved=true;peak('offset',d,k,time)}
    if(prev){
     const [b,c]=prev[j]
     peak('before',dist(p,b),k,time)
     peak('after',dist(q,c),k,time)
     peak('shift',dist(sub(q,p),sub(c,b)),k,time)
    }
    pts.push([p,q])
   }
   prev=pts;frames++;if(moved)changed++
  }
  assert(active?changed>0:changed===0,motion+' affected frames '+changed)
  tests.push({motion,rate,frames,changed,low:mm(lowest),pelvis:mm(height),peaks})
 }
 return {id,l,actor,vertices:keys.length,tests}
}
const actor=Number(args.find(k=>k.startsWith('--actor='))?.slice(8)??(args.includes('--odd')?41:42))
const selected=all?['suso','kasane','hakama']:[args.find(k=>k.startsWith('--item='))?.slice(7)||'suso']
const levels=all?[0,1,2]:[+(args.find(k=>k.startsWith('--lod='))?.slice(6)||0)]
const stats=[],sequences=[]
const times=args.includes('--window')?[1.4,1.45,1.5,1.55,1.6,1.65,1.7,1.75,1.8]:args.includes('--stages')?[1.3,1.55,1.85,2.1,4]:[3]
for(const id of selected)for(const l of levels){
 if(args.includes('--transition'))sequences.push(transitions(id,l,actor))
 const cut=model(id,l)
 for(const motion of args.includes('--window')?['盘坐']:['盘坐','正坐'])for(const age of times){
  const m=rig.sample({id:actor,motion},age)
  function record(lap){
   const p=pose(cut,m,lap)
   const angles=args.includes('--quick')?[]:[.54,0,-.54]
   return {...probe(cut,p),normals:normals(cut,p,m,lap),contact:contact(cut,p,m),views:angles.map(q=>view(cut,p,q))}
  }
  stats.push({id,l,motion,age,nativeFoot:cut.nativeFoot,before:record(false),after:record(true)})
 }
}
const result={args,actor,instep,baseline:hash(baseline),motion:hash(motion),wardrobe:hash(candidate),probe:hash(__filename),stats,sequences}
if(args.includes('--json'))console.log(JSON.stringify(result,null,2))
else for(const row of stats){
 const summary=({views,...s})=>[s.over2,s.maxStretch,s.p95,s.longest,'contact',s.contact.shoe,s.contact.cloth,...views.map(v=>v.lining+'/'+v.shoe+'/'+v.widestLining)]
 console.log(row.id,row.l,row.motion,summary(row.before).join(' '),'->',summary(row.after).join(' '))
}
