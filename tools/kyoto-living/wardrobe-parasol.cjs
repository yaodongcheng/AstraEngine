// Reproduce wardrobeParasolGLSL in CPU socket space. Keep all shade
// triangles and test the visible garment edges, including the sleeves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const h=require('../kyoto-actor/humanoid.js').humanoid()
const candidate=process.argv.find(x=>x.startsWith('--candidate='))?.slice(12)
if(candidate)assert(/^r\d+[a-z]*$/.test(candidate))
const {sin,cos,hypot,min,max,round,sqrt,PI,abs}=Math
if(require.main!==module){module.exports={params,warp};return}
const hash=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const hashes=Object.fromEntries(['wardrobe.js','motion.js','wardrobe-parasol.cjs','district.js','render.js'].map(n=>[n,hash(path.join(__dirname,n))]))
const filename=path.join(root,candidate||'r36','京之町.html')
hashes[candidate||'r36']=hash(filename)
function source(){
 if(!candidate)return {wardrobe:require('./wardrobe.js').wardrobe,livingRig:require('./motion.js').livingRig}
 const code=fs.readFileSync(filename,'utf8').replaceAll('\r','')
 const release=JSON.parse(fs.readFileSync(path.join(root,candidate,'sources.json'),'utf8')).modules
 for(const key of ['wardrobe.js','motion.js','district.js','render.js'])hashes[candidate+'/'+key]=release[key]
 function embedded(name){
  const start=code.indexOf('function '+name+'('),end=code.indexOf('\n}',start)
  assert(start>0&&end>start)
  return new Function('return '+code.slice(start,end+2))()
 }
 return {wardrobe:embedded('wardrobe'),livingRig:embedded('livingRig')}
}
const {wardrobe,livingRig}=source()
const off=wardrobe(h,true,true,true,true),w=wardrobe(h,true,true,true,true,true)
const rig=livingRig(require('@astra/engine/animation'),h)
rig.bindTools(w.parts);rig.enableParasols();rig.compactLOD()
const get=(name,l=0)=>w.parts.find(p=>p.id===name).lods[l]
const mm=x=>round(x*1e6)/1e3
const old=path.join(root,'wardrobe-audit/locks-b/wardrobe.js.txt')
assert.equal(hash(old),'8fae2f3a3431d935dc496206966bab62468f7ceaa417d88339447c68ff1cc6e7')
assert(!off.parts.some(p=>p.id==='parasol'))
for(const p of require(old).wardrobe(h,true,true,true,true).parts){
 assert.deepEqual(off.parts.find(q=>q.id===p.id).lods,p.lods)
}
const test={id:5,sex:'女',outfit:'ume',parasol:{open:1}}
const suppressed=[{restWeight:.5},{carry:true},{exchange:{item:'白米',giver:false}},{inspection:{}},{station:{kind:'silk'}},
 {parasol:{stowed:true}},{cart:true},{transaction:true},{bedding:true},{purchaseItem:'木札'},{lantern:true},{rescue:true},{rite:{kind:'bow'}}]
for(const q of suppressed)assert.notEqual(w.dress({...test,...q}).prop,'parasol')
for(const head of ['suge','sandogasa','jingasa','kabuto']){
 const p=w.dress(test,{head})
 assert.equal(p.selected.head,head)
 assert.notEqual(p.prop,'parasol')
}
assert.equal(w.dress(test,{tool:''}).prop,'')
assert.equal(w.dress(test,{tool:'ledger'}).prop,'ledger')
assert.equal(w.dress(test).prop,'parasol')
assert.equal(w.dress({motion:'撑伞',outfit:'rice'}).prop,'parasol')
assert.equal(off.dress(test,{tool:'parasol'}).prop,'')
const socket=h.index.ik_hand_root
function params(open){
 const lift=round(open*4095)/4095,travel=.368*(1-lift),d=.228+travel
 const c=(d*d+.2922161018**2-.3053200515**2)/(2*d*.2922161018),s=sqrt(1-c*c)
 const sr=.2922161018*s/.3053200515,cr=(d-.2922161018*c)/.3053200515
 return {lift,travel,c,s,cr,sr}
}
function warp(x,y,z,kind,u,v,p){
 if(kind===-1)return [x,y,z]
 if(kind===3)return [x,y-p.travel,z]
 const {lift,travel,c,s,sr,cr}=p,tau=2*PI
 const a=(u-kind-.05)/.90*tau,r=cos(a),b=sin(a),stay=kind===2
 const cs=stay?sr*.903010344+cr*.429618806:s*.943504355+c*.331360125
 const sn=stay?cr*.903010344-sr*.429618806:s*.331360125-c*.943504355
 const radius=(x-.264)*r+(z-.739)*b-.014,height=y-(stay?.584:.812)
 const crease=kind===0||kind===4?.020*v*(1-lift):0
 const dx=radius*(cs-1)-height*sn-crease*c
 const dy=height*(cs-1)+radius*sn-crease*s-(stay?travel:0)
 return [x+r*dx,y+dy,z+b*dx]
}
function shade(l,open){
 const p=params(open),{v,i}=get('parasol',l)
 const points=new Float32Array(v.length/6),low=[2,2,2],high=[-2,-2,-2]
 for(let j=0;j<v.length;j+=18){
  assert(v[j+9]===socket&&v[j+10]===socket)
  const q=warp(v[j],v[j+1],v[j+2],v[j+8]===49?Math.floor(v[j+6]):-1,v[j+6],v[j+7],p)
  for(let c=0;c<3;c++){
   points[j/6+c]=q[c]
   low[c]=min(low[c],q[c]);high[c]=max(high[c],q[c])
  }
 }
 return {points,i,low,high,v}
}
function triangle(){
 let gap=0,length=0,steps=0,slide=0
 for(let j=0;j<=4095;j++){
  const u=j/4095,p=params(u)
  const m=Math.fround(511+j/4096)
  assert.equal(Math.floor(m),511)
  assert.equal(round((m-511)*4096),j)
  const x=.278+.2922161018*.943504355,y=.812-.2922161018*.331360125
  const a=warp(x,y,.739,1,1.05,0,p),b=warp(x,y,.739,2,2.05,0,p)
  const tip=warp(.819,.622,.739,1,1.05,0,p)
  gap=max(gap,hypot(a[0]-b[0],a[1]-b[1]))
  length=max(length,abs(hypot(tip[0]-.278,tip[1]-.812)-.5733942797063814))
  slide=max(slide,abs(.368*p.lift-.368*u))
  steps++
 }
 assert(gap<1e-6&&length<1e-6)
 return {steps,pinGap:mm(gap),lengthError:mm(length),runner:mm(slide),runnerQuantizationBound:mm(.368*.5/4095)}
}
const geometry=[]
for(let l=0;l<3;l++)for(let n=0;n<=16;n++){
 const {points:p,v,i}=shade(l,n/16)
 let radius=0,minArea=1,maxArea=0,lower=1
 for(let k=0;k<p.length;k+=3){
  const r=hypot(p[k]-.264,p[k+2]-.739)
  radius=max(radius,r)
  if(v[k*6+8]===49&&![2,3].includes(Math.floor(v[k*6+6])))lower=min(lower,p[k+1]-.069)
 }
 for(let k=0;k<i.length;k+=3){
  const a=i[k]*3,b=i[k+1]*3,c=i[k+2]*3
  const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
  const X=p[c]-p[a],Y=p[c+1]-p[a+1],Z=p[c+2]-p[a+2]
  const area=hypot(x*Y-y*X,x*Z-z*X,y*Z-z*Y)*.5
  minArea=min(minArea,area);maxArea=max(maxArea,area)
 }
 assert(minArea>1e-12)
 geometry.push({l,n,vertices:p.length/3,triangles:i.length/3,bytes:v.byteLength+i.byteLength,
  radius:mm(radius),lower:mm(lower),minArea:minArea*1e6,maxArea:maxArea*1e6})
}
const sim=require('./district-map.cjs')(filename,true,{sliding:true,craftRows:true,rites:true,yoke:true}).create()
const poses=[60104,60300,60500,60608,60704,60800,62208].map(id=>sim.actors.find(a=>a.id===id))
const {groups}=require('./motion-bed.cjs')
const folder=path.resolve(root,'../kyoto-life-r20/actor-01/n')
const page=fs.readFileSync(path.join(folder,'四条町人.html'),'utf8'),tag='const people=await actorRenderer(',begin=page.indexOf(tag)+tag.length
const [body,head]=JSON.parse(page.slice(begin,page.indexOf(',anim)',begin))).meshes
const raw=s=>new Uint32Array(require('../kyoto-actor/columns.js').columns(require('node:zlib').gunzipSync(Buffer.from(s,'base64')),1,true).buffer)
const index=raw(body.i)
const garment=[]
function edges(indices,base=0){
 const seen=new Set(),pairs=[]
 for(let j=0;j<indices.length;j+=3)for(let k=0;k<3;k++){
  const a=indices[j+k]-base,b=indices[j+(k+1)%3]-base,key=min(a,b)*65536+max(a,b)
  if(seen.has(key))continue
  seen.add(key);pairs.push(a,b)
 }
 return pairs
}
for(const [j,{name,first,triangles,base}] of require(path.join(folder,'inputs.json')).pieces.entries()){
 if(!/Kosode|Obi|Collar|Sleeve|Wrist/.test(name))continue
 garment.push({...groups[j],pairs:edges(index.subarray(first,first+3*triangles),base),
  bit:[15,17,29,31].includes(j)?128:[7,8,9,10].includes(j)?1:[11,12,13].includes(j)?2:0})
}
const extra=new Map()
const neutral=groups.at(-1).v
const faceStart=neutral.length/18-801
const face=require('../kyoto-actor/portrait-fit.js').fitPortrait(neutral,raw(head.i),faceStart)
require('./collar.js').bindNeck(face.vertices,faceStart)
const faceIndex=face.indices.filter(i=>face.vertices[i*18+8]>=14)
assert.equal(faceIndex.length%3,0)
garment.push({group:'neutralHead',v:face.vertices,start:0,end:face.vertices.length,stride:18,pairs:edges(faceIndex)})
function outfit(s,l){
 const all=garment.filter(p=>!(p.bit&s.mask))
 for(const id of s.items){
  if(id==='parasol')continue
  const key=id+l
  if(!extra.has(key)){
   const {v,i}=get(id,l)
   extra.set(key,{group:id,v,start:0,end:v.length,stride:18,pairs:edges(i)})
  }
  all.push(extra.get(key))
 }
 return all
}
function crossings(mesh,m,umbrella,contact){
 const j=socket*16,{low,high,query}=umbrella
 const {start,end,stride,v,pairs}=mesh
 const points=[],limits=[]
 let common=63,n=0
 for(let k=start;k<end;k+=stride){
  const a=v[k+9]*16,b=v[k+10]*16,u=v[k+11]
  const sample=i=>m[i]*v[k]+m[i+4]*v[k+1]+m[i+8]*v[k+2]+m[i+12]
  const x=sample(a)*(1-u)+sample(b)*u-m[j+12]
  const y=sample(a+1)*(1-u)+sample(b+1)*u-m[j+13]
  const z=sample(a+2)*(1-u)+sample(b+2)*u-m[j+14]
  const p=[0,4,8].map(q=>x*m[j+q]+y*m[j+q+1]+z*m[j+q+2])
  let limit=0
  for(let c=0;c<3;c++)limit|=(p[c]<low[c]?1:p[c]>high[c]?2:0)<<(2*c)
  common&=limit;limits.push(limit);points.push(p)
 }
 if(common)return 0
 for(let k=0;k<pairs.length;k+=2){
  const a=pairs[k],b=pairs[k+1]
  if(limits[a]&limits[b])continue
  const hit=query.cast(points[a],points[b])
  if(hit){
   n++
   const q=18*umbrella.i[hit.offset],v=umbrella.v
   const kind=v[q+8]===49?['paper','rib','stay','runner','paper'][Math.floor(v[q+6])]:'shaft'
   const key=mesh.group+'/'+kind
   const y=mm(points[a][1]*(1-hit.t)+points[b][1]*hit.t-.069)
   const stat=contact[key]??={n:0,lo:y,hi:y}
   stat.n++;stat.lo=min(stat.lo,y);stat.hi=max(stat.hi,y)
  }
 }
 return n
}
const rows=[]
const offsets=[]
if(process.argv.includes('--offsets')){
 const a=poses[1]
 const b=shade(0,0)
 b.query=createMeshQuery(b.points,b.i)
 for(let dx=0;dx<=90;dx+=10)for(let dy=0;dy>=-50;dy-=5){
  let hits=0
  for(const back of [.75,.775,.8,.85,.9,.95,1]){
   a.parasol={phase:'folded',back,open:0,stowed:back===1}
   a.suit=w.dress(a);a.handTool=a.suit.tool
   const m=rig.sample(a,8+back)
   m[socket*16+12]+=dx*.001
   m[socket*16+13]+=dy*.001
   const band=outfit(a.suit,0).find(p=>p.group==='obi'||p.group==='ameObi')
   hits+=crossings(band,m,b,{})
  }
  offsets.push({dx,dy,hits})
 }
}
const cases=process.argv.includes('--fleet')?poses:[poses[1]]
const styles=process.argv.includes('--styles')?['tenugui','zukin','short','maru','kushi','yui','motodori','shiro','queue']:[]
for(const a of cases){
 a.poseLOD=0;a.lod=0;a.speed=1.12;a.strength=1
 for(const head of [null,...(a===cases[0]?styles:[])]){
  a.parasol=rig.parasolDemo(0)
  a.suit=w.dress(a,head?{head}:{})
  assert.equal(a.suit.prop,'parasol',a.uid+'/'+a.suit.items.join(','))
  a.handTool=a.suit.tool
  const phases=[0,.97,1.13,1.18,1.32,1.49,1.68,1.81,1.93,2.02,2.17,2.28,2.38,2.63,3.15,4.32,5.84,6.23,6.64,6.92]
  const schedule=head?[1.18,1.49,1.93,2.17,2.38,3.15]:phases
  if(process.argv.includes('--back'))schedule.push(...(head?[8.58,8.77,9]:Array.from({length:21},(_,i)=>8+i/20)))
  for(const time of schedule){
   a.parasol=rig.parasolDemo(time)
   if(time>=8){
    a.parasol={phase:'folded',elapsed:0,duration:0,back:time-8,open:0,stowed:time===9}
    a.suit=w.dress(a,head?{head}:{})
    assert.equal(a.suit.items.filter(p=>p==='parasol').length,1)
    assert.equal(a.suit.parasol,time===9?'back':'hand')
    a.handTool=a.suit.tool
   }
   a.phase=time*1.54
   const m=rig.sample(a,time)
   const l=process.argv.includes('--lod')?rows.length%3:0
   const b=shade(l,a.parasol.open)
   b.query=createMeshQuery(b.points,b.i)
   const hits={},contact={}
   for(const layer of outfit(a.suit,l)){
    const n=crossings(layer,m,b,contact)
    if(n)hits[layer.group]=(hits[layer.group]||0)+n
   }
   rows.push({uid:a.uid,time,l,open:a.parasol.open,layers:a.suit.items,hits,contact})
  }
 }
}
function city(){
 const W=require('./district-map.cjs')(filename,!!candidate,{yoke:true,craftRows:true,sliding:true,rites:true,showers:true,parasols:true,bedDepth:true})
 const L=W.create()
 const a=L.trail=L.byId.get('R62208')
 const party=L.actors.filter(a=>a.parasol)
 assert.equal(party.length,7)
 const log=[],errors=[],counts={},prior={},fps=12,seconds=139
 for(let frame=0;frame<seconds*fps;frame++){
  const t=frame/fps
  L.tick(1/fps,[a.x,a.y,1.56],10.9,t>=6)
  for(const b of party){
   const {phase,open,back,stowed}=b.parasol
   const suit=w.dress(b)
   const n=suit.items.filter(x=>x==='parasol').length
   const row={t:round(t*1000)/1000,uid:b.uid,phase,open,back,stowed,tool:suit.tool,
    mode:suit.parasol,items:suit.items,activity:b.activity}
   if(n!==1||stowed&&suit.tool==='parasol'||suit.parasol!==(stowed?'back':'hand'))errors.push(row)
   const kind=suit.parasol+'/'+suit.tool
   counts[kind]=(counts[kind]||0)+1
   const key=kind+'/'+phase+'/'+b.activity
   if(prior[b.uid]!==key)log.push(row)
   prior[b.uid]=key
  }
 }
 return {fps,seconds,uid:a.uid,info:W.info,counts,log,errors}
}
const result={hashes,triangle:triangle(),geometry,rows,offsets,city:process.argv.includes('--city')?city():null}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else console.log(result.triangle,geometry.filter(p=>!p.n||p.n===16),rows.length,rows.filter(x=>Object.keys(x.hits).length).slice(0,12))
