// CPU replay in the original roll socket frame. The same three dyed rolls
// must survive the hand, belt and umbrella transitions without a proxy.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const assert=require('node:assert/strict')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {params,warp}=require('./wardrobe-parasol.cjs')
const {min,max,hypot,round}=Math
const args=process.argv.slice(2),quick=args.includes('--quick')
const floorDiff=Number(args.find(x=>x.startsWith('--floor-mm='))?.slice(11)||0)
assert(Number.isFinite(floorDiff))
try{os.setPriority(process.pid,os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const candidate=args.find(a=>a.startsWith('--candidate='))?.slice(12)
if(candidate)assert(/^r\d+[a-z]*$/.test(candidate))
const filename=path.join(root,candidate||'r42','京之町.html')
function sources(){
 if(!candidate)return {...require('./wardrobe.js'),...require('./motion.js'),...require('./textiles.js')}
 // Only local, versioned study pages. Preserve all candidate functions
 // even if the working tree has changed since the comparison.
 const s=fs.readFileSync(filename,'utf8').replaceAll('\r','')
 const map=s.indexOf('const boltTints=new Map('),last=s.indexOf('function boltLot(',map)
 assert(map>0&&last>map)
 const f={}
 for(const name of ['wardrobe','wardrobeElbows','wardrobeTailor','livingRig','boltLot','boltColors']){
  const start=s.indexOf('function '+name+'('),end=s.indexOf('\n}',start)
  assert(start>0&&end>start)
  f[name]=new Function((name.startsWith('bolt')?s.slice(map,last):'')+'\nreturn '+s.slice(start,end+2))()
 }
 return f
}
const {wardrobe,wardrobeElbows,wardrobeTailor,livingRig,boltLot,boltColors}=sources()
const W=require('./district-map.cjs')(filename,!!candidate||!args.includes('--city'),{craftRows:true,sliding:true,rites:true,yoke:true,
 showers:true,parasols:true,bundle:true,bedDepth:args.includes('--city'),shift:true})
W.network.bundle=true
const L=W.create(),actor=L.byId.get('R62208')
const h=require('../kyoto-actor/humanoid.js').humanoid()
const w=wardrobe(h,true,true,true,true,true,true),base=wardrobe(h,true,true,true,true,true)
const rig=livingRig(require('@astra/engine/animation'),h)
rig.bindTools(w.parts);rig.enableParasols();rig.enableStride();rig.compactLOD()
const hash=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const hashes=Object.fromEntries(['wardrobe.js','wardrobe-parasol.cjs','wardrobe-bundle.cjs','motion.js','district.js','render.js','textiles.js'].map(k=>[k,hash(path.join(__dirname,k))]))
if(candidate){
 const modules=require(path.join(root,candidate,'sources.json')).modules
 for(const k of ['wardrobe.js','motion.js','district.js','render.js','textiles.js'])hashes[candidate+'/'+k]=modules[k]
 hashes[candidate]=hash(filename)
}
const part=(id,l=0,source=w)=>source.parts.find(x=>x.id===id).lods[l]
const mm=x=>round(x*1e6)/1e3
const fit={...actor,pack:{item:'细绢',phase:'worn',elapsed:1,duration:1.45}}
assert(!base.parts.some(p=>p.id==='tazuna'))
assert.deepEqual(base.dress(fit),base.dress(actor))
assert.deepEqual(base.dress(actor),w.dress(actor))
for(const alt of [{motion:'行走'},{exchange:{item:'白米',giver:false}},{carry:true},{bedding:true},
 {station:{kind:'greens'}},{yoke:{phase:'carry'}},{rite:{kind:'chant'}},{lantern:true},{cart:true},{rescue:true}]){
 const s=w.dress({...fit,...alt})
 assert(!s.packed&&!s.items.includes('tazuna'))
}
assert(!w.dress(fit,{tool:'ledger'}).packed)
assert(!Object.keys(w.slots).includes('sling'))
assert(!w.dress(actor,{sling:'tazuna'}).items.includes('tazuna'))
const geo=[0,1,2].map(l=>{
 const {v,i}=part('tazuna',l)
 assert(v.every(Number.isFinite)&&i.every(k=>k*18<v.length))
 assert.deepEqual(part('bolt',l),part('bolt',l,base))
 assert.deepEqual(boltColors(part('bolt',l).v,'细绢'),boltColors(part('bolt',l,base).v,'细绢'))
 for(let k=0;k<v.length;k+=18){
  assert([h.index.pelvis,h.index.ik_hand_gun].includes(v[k+9]))
  assert([h.index.spine_01,h.index.ik_hand_gun].includes(v[k+10]))
  assert(Math.abs(hypot(v[k+3],v[k+4],v[k+5])-1)<1e-5)
 }
 return {l,vertices:v.length/18,triangles:i.length/3,bytes:v.byteLength+i.byteLength}
})
function edges(i){
 const set=new Set(),pairs=[]
 for(let j=0;j<i.length;j+=3)for(let k=0;k<3;k++){
  const a=i[j+k],b=i[j+(k+1)%3],s=min(a,b)*65536+max(a,b)
  if(!set.has(s)){pairs.push(a,b);set.add(s)}
 }
 return pairs
}
function surface(id,v,i,stride=18){
 return {id,v,i,stride,pairs:edges(i),p:new Float32Array(3*v.length/stride)}
}
function body(){
 const folder=path.resolve(root,'../kyoto-life-r20/actor-01/n')
 const {pieces,reports}=require(path.join(folder,'inputs.json'))
 const html=fs.readFileSync(path.join(folder,reports[0].file),'utf8')
 const tag='const people=await actorRenderer(',k=html.indexOf(tag)+tag.length
 const [b,head]=JSON.parse(html.slice(k,html.indexOf(',anim)',k))).meshes
 const raw=(s,n)=>require('../kyoto-actor/columns.js').columns(require('node:zlib').gunzipSync(Buffer.from(s,'base64')),n,true).buffer
 const i=new Uint32Array(raw(b.i,1)),v=wardrobeTailor(new Float32Array(raw(b.v,12)),pieces,2)
 wardrobeElbows(v,pieces,h)
 const layers=pieces.flatMap(({name,base,count,first,triangles},j)=>{
  if(!/Wrist|Finger|Thumb|Sleeve|Kosode|Collar/.test(name))return []
  const side=v[base*12]<0?'L':'R'
  return [surface(name+side+(j+1),v.subarray(base*12,(base+count)*12),i.slice(first,first+3*triangles).map(k=>k-base),12)]
 })
 const neutral=new Float32Array(raw(head.v,18)),start=neutral.length/18-801
 const face=require('../kyoto-actor/portrait-fit.js').fitPortrait(neutral,new Uint32Array(raw(head.i,1)),start)
 require('./collar.js').bindNeck(face.vertices,start)
 const faces=face.indices.filter(i=>face.vertices[i*18+8]>=14)
 assert.equal(faces.length%3,0)
 layers.push(surface('face',face.vertices,faces))
 return layers
}
const native=body(),maps=new Map(),cargo=h.index.ik_hand_gun*16
function layer(id,l){
 const key=id+'/'+l
 if(!maps.has(key)){const {v,i}=part(id,l);maps.set(key,surface(id,v,i))}
 return maps.get(key)
}
function transform(s,m,open){
 const {v,p,stride}=s,q=s.id==='parasol'?params(open):null
 const lo=[2,2,2],hi=[-2,-2,-2]
 // The store action scales the orthogonal axes to match a world instance.
 const inverse=[cargo,cargo+4,cargo+8].map(k=>1/(m[k]**2+m[k+1]**2+m[k+2]**2))
 for(let k=0,t=0;k<v.length;k+=stride,t+=3){
  const a=v[k+9]*16,b=v[k+10]*16,f=v[k+11],e=1-f
  let x=v[k],y=v[k+1],z=v[k+2]
  if(q&&v[k+8]===49)[x,y,z]=warp(x,y,z,Math.floor(v[k+6]),v[k+6],v[k+7],q)
  const X=e*(m[a]*x+m[a+4]*y+m[a+8]*z+m[a+12])+f*(m[b]*x+m[b+4]*y+m[b+8]*z+m[b+12])-m[cargo+12]
  const Y=e*(m[a+1]*x+m[a+5]*y+m[a+9]*z+m[a+13])+f*(m[b+1]*x+m[b+5]*y+m[b+9]*z+m[b+13])-m[cargo+13]
  const Z=e*(m[a+2]*x+m[a+6]*y+m[a+10]*z+m[a+14])+f*(m[b+2]*x+m[b+6]*y+m[b+10]*z+m[b+14])-m[cargo+14]
  for(let j=0;j<3;j++){
   const i=cargo+4*j,r=(X*m[i]+Y*m[i+1]+Z*m[i+2])*inverse[j]
   p[t+j]=r;lo[j]=min(lo[j],r);hi[j]=max(hi[j],r)
  }
 }
 s.lo=lo;s.hi=hi;s.mesh=null
 return s
}
function intersect(s,t,points=null){
 const {p,pairs}=s,{lo,hi}=t
 for(let j=0;j<3;j++)if(s.hi[j]<lo[j]||s.lo[j]>hi[j])return 0
 let hits=0
 outer:for(let k=0;k<pairs.length;k+=2){
  const a=pairs[k]*3,b=pairs[k+1]*3
  for(let j=0;j<3;j++){
   const x=p[a+j],y=p[b+j]
   if(x<lo[j]&&y<lo[j]||x>hi[j]&&y>hi[j])continue outer
  }
  const mesh=t.mesh??=createMeshQuery(t.p,t.i)
  const hit=mesh.cast([p[a],p[a+1],p[a+2]],[p[b],p[b+1],p[b+2]])
  if(hit){
   hits++
   if(points&&points.length<4)points.push([0,1,2].map(j=>mm(p[a+j]+(p[b+j]-p[a+j])*hit.t)))
  }
 }
 return hits
}
// A point inside the body of a roll has a negative gap. The cloth radius
// is 58 mm, the two original trim rings extend 2 mm further.
function depths(s){
 const {v,p,stride}=s
 let depth=0,vertex=-1
 for(let k=0;k<p.length;k+=3){
  const x=Math.abs(p[k])
  if(x>.207||p[k+1]<.247||p[k+1]>.482||p[k+2]<.92||p[k+2]>1.136)continue
  const r=x>.090&&x<.112?.060:.058
  const d=max(x-.207,min(hypot(p[k+1]-.307,p[k+2]-.980),hypot(p[k+1]-.422,p[k+2]-.980),
    hypot(p[k+1]-.360,p[k+2]-1.076))-r)
  if(d<depth){depth=d;vertex=k}
 }
 if(vertex<0)return null
 const k=vertex/3*stride
 return {depth:mm(depth),point:Array.from(p.slice(vertex,vertex+3),mm),bind:Array.from(v.slice(k,k+3),mm)}
}
const rows=[]
function inspect(a,time,l,kind){
 const suit=a.suit=w.dress(a)
 assert.equal(suit.items.filter(id=>id==='bolt').length,1)
 assert.equal(suit.items.filter(id=>id==='parasol').length,1)
 a.handTool=suit.tool;a.lod=a.poseLOD=l
 const m=rig.sample(a,time),open=suit.parasol==='hand'?a.parasol.open:0
 const cargoes=[transform(layer('bolt',l),m)]
 if(suit.items.includes('tazuna'))cargoes.push(transform(layer('tazuna',l),m))
 const hits={},anchors={},hands={},inside={},samples={}
 for(const s of [...native,...suit.items.filter(k=>k!=='bolt'&&k!=='tazuna').map(k=>layer(k,l))]){
  transform(s,m,open)
  for(const t of cargoes){
   const point=[]
   const n=intersect(s,t,point)+(quick?0:intersect(t,s,point))
   if(!n)continue
   const target=t.id==='tazuna'&&s.id==='ameObi'?anchors:/Wrist|Finger|Thumb/.test(s.id)?hands:hits
   target[s.id+'/'+t.id]=n
   if(args.includes('--hot'))samples[s.id+'/'+t.id]=point
   if(t.id==='bolt')inside[s.id]=depths(s)
  }
 }
 if(open>0||suit.parasol==='hand'){
  const shade=layer('parasol',l)
  for(const hat of [layer(suit.selected.head,l),native.at(-1)]){
   const n=intersect(hat,shade)+(quick?0:intersect(shade,hat))
   if(n)hits[hat.id+'/parasol']=n
  }
 }
 rows.push({kind,time,phase:a.pack?.phase,t:a.pack?.elapsed,back:a.parasol.back,open,l,items:suit.items,
  activity:a.activity,action:a.action,door:a.shutter?.handle,hits,hands,anchors,inside,samples})
}
function replay(l){
 const a={...actor,speed:0,strength:0,phase:0,activity:'等待'}
 const back=t=>({phase:'folded',elapsed:0,duration:0,back:t,open:0,stowed:t===1})
 let time=100
 const run=(kind,n,fn)=>{
  if(quick)n=Math.ceil(n/4)
  for(let k=0;k<=n;k++){fn(k/n);a.phase+=.055;inspect(a,time+=1/30,l,kind)}
 }
 a.parasol=back(1);a.purchaseItem='细绢'
 const pack=(phase,u)=>a.pack={phase,item:'细绢',elapsed:u*1.45,duration:1.45}
 run('fasten',44,t=>pack('fasten',t))
 a.purchaseItem=null;pack('worn',1)
 run('recover',36,t=>a.parasol=back(1-t))
 run('opening',50,t=>a.parasol=rig.parasolDemo(.75+t*1.68))
 a.speed=1.12;a.strength=1
 run('walking',48,t=>a.parasol=rig.parasolDemo(3+t))
 a.speed=a.strength=0
 run('closing',40,t=>a.parasol=rig.parasolDemo(5.78+t*1.32))
 run('stow',36,t=>a.parasol=back(t))
 a.purchaseItem='细绢'
 run('unfasten',44,t=>pack('unfasten',t))
 // Stress the final 0.96 s of the placement at three vertical offsets.
 // Coordinates reproduced from the R62208 back-room stop, in actor space.
 if(args.includes('--store')){
  a.x=0;a.y=0;a.z=0;a.angle=0
  for(const delta of [0,.062,.09]){
   run('store/'+delta,29,t=>a.pack={item:'细绢',phase:'store',elapsed:t*.9599,
    duration:1.5,anchor:[.51,0,delta],yaw:0})
  }
 }
}
function street(){
 const fps=12,a=L.trail=actor,log=[],errors=[],counts={},proxy={}
 const step=quick?6:args.includes('--dense')?1:2
 assert.equal(L.bundleOwners[0],a)
 let prev='',sold=false
 for(let frame=0;frame<245*fps;frame++){
  const t=frame/fps
  L.tick(1/fps,[a.x,a.y,1.56],t<181?10.9:16.5,t>=6&&t<183)
  const s=w.dress(a),p=a.pack
  const held=s.items.filter(x=>x==='bolt').length
  const tied=s.items.filter(x=>x==='tazuna').length
  const stored=+(a.putAway?.item==='细绢'),umbrella=s.items.filter(x=>x==='parasol').length
  const lot=s.packed?p.item:boltLot(a,a.exchange)
  if(a.purchaseItem==='细绢'||p)sold=true
  const key=[a.activity,p?.phase,s.prop,s.parasol,a.parasol?.phase,held,tied,stored].join('/')
  const row={time:mm(t)/1000,key,tag:held?lot:null,p:p?{...p}:null,items:s.items}
  if(key!==prev)log.push(row)
  if((held&&lot!=='细绢')||held>1||tied>1||tied&&!held||sold&&held+stored!==1||umbrella!==1)errors.push(row)
  if(sold){
   const state=stored?'stored':p?.phase||'held'
   counts[state]=(counts[state]||0)+1
   if(held&&!a.exchange&&(key!==prev||frame%step===0)){
    // Keep the same identity for motion graph transitions. Never feed
    // the sampled suit or animation state back into the district.
    for(const k in proxy)if(!Object.hasOwn(a,k))delete proxy[k]
    const b=Object.assign(proxy,a,{lod:0,poseLOD:0})
    // district-map uses z=0 for the entire district. The delivery point
    // has a world height. Vary only the relative floor in this pose copy,
    // never the route, the sim actor or any other step.
    if(p?.phase==='store'&&!args.includes('--raw-ground'))b.z=p.anchor[2]-floorDiff*.001
    inspect(b,L.clock,0,'city/'+state+'/'+a.parasol.phase)
   }
  }
  prev=key
 }
 assert(log.some(e=>e.key.includes('worn'))&&a.putAway,'Incomplete purchase and storage')
 return {uid:a.uid,seconds:245,fps,frames:fps*245,step,counts,log,errors,putAway:a.putAway,
  storeRootBelowFloorMm:args.includes('--raw-ground')?null:floorDiff,info:W.info}
}
const city=args.includes('--city')?street():null
if(!city)for(const l of args.includes('--all')?[0,1,2]:[0])replay(l)
const summary={}
for(const row of rows){
 const group=summary[row.kind]??={n:0,hits:{},hands:{},anchors:{}}
 group.n++
 for(const key of ['hits','hands','anchors'])for(const id in row[key])group[key][id]=(group[key][id]||0)+1
}
const failures=rows.filter(r=>Object.keys(r.hits).length||r.phase==='worn'&&Object.keys(r.hands).length||
 r.items.includes('tazuna')&&!Object.keys(r.anchors).length||Object.values(r.inside).some(q=>q?.depth<-.5)).length
const failed=failures+(city?.errors.length||0)
console.log(JSON.stringify(args.includes('--json')?{args,hashes,geo,failed,summary,rows,city}:
 {geo,summary,failed,counts:city?.counts,errors:city?.errors.slice(0,3)},null,args.includes('--json')?2:0))
if(args.includes('--strict')&&failed)process.exitCode=1
