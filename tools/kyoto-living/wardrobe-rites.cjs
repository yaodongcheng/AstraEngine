// Local R21 CPU check. Probe the actual tessellated beads with the original
// N hand vertices. A radial clearance is not the full contact manifold.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {h,groups,rig:current}=require('./motion-bed.cjs')
const candidate=process.argv.find(x=>x.startsWith('--candidate='))?.slice(12)
if(candidate)assert(/^r[0-9]+[a-z0-9]*$/.test(candidate))
const file=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21',candidate||'r29','京之町.html')
const page=candidate&&fs.readFileSync(file,'utf8').replaceAll('\r','')
const adapter={}
function fromCandidate(name){
 const i=page.indexOf('function '+name+'('),j=page.indexOf('\n}',i)
 assert(i>0&&j>i)
 const code=page.slice(i,j+2)
 adapter[name]=require('node:crypto').createHash('sha256').update(code).digest('hex')
 return new Function('return '+code)()
}
const wardrobe=candidate?fromCandidate('wardrobe'):require('./wardrobe.js').wardrobe
const rig=candidate?fromCandidate('livingRig')(require('@astra/engine/animation'),h):current
const w=wardrobe(h,false,true),off=wardrobe(h)
const juzu=w.parts.find(p=>p.id==='juzu')
assert(juzu&&!off.parts.some(p=>p.id==='juzu'))
assert.deepEqual(w.presets,off.presets)
const k=h.index.ik_hand_gun*16
const {sin,cos,PI,min,max,abs,hypot}=Math
const mm=x=>Math.round(1e6*x)/1000
const centers=Array.from({length:24},(_,j)=>[.044*sin(PI*j/12),.37,.965+.055*cos(PI*j/12)])
const delta=(p,q)=>hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
for(const [key,j] of [['hold',0],['roll',3]])assert(delta(centers[j],juzu.pinch[key])<1e-7)
const queries=[]
const geometry=juzu.lods.map(({v,i},l)=>{
 const n=[8,6,4][l],rows=[6,4,2][l]
 let first=[6,4,3][l]*24*6
 const bead=centers.map((p,j)=>{
  const count=6*(j===0||j===3?12*6+12-2:n*rows+n-2)
  const query=createMeshQuery(v,i,{stride:18,first,count})
  first+=count
  return query
 })
 queries.push(bead)
 const lo=[1,1,2],hi=[-1,-1,-1]
 for(let a=0;a<v.length;a+=18){
  assert.equal(v[a+9],k/16)
  assert.equal(v[a+10],k/16)
  assert.equal(v[a+11],0)
  for(let j=0;j<3;j++){
   lo[j]=min(lo[j],v[a+j]);hi[j]=max(hi[j],v[a+j])
  }
 }
 let rays=0,small=1,big=0
 for(const [j,p] of centers.entries())for(let a=0;a<56;a++){
  const z=(a+.5)/28-1,r=Math.sqrt(1-z*z),q=a*2.399963
  const hit=bead[j].cast(p,[p[0]+.011*r*sin(q),p[1]+.011*r*cos(q),p[2]+.011*z])
  assert(hit,'open bead '+j+' at L'+l)
  const radius=hit.t*.011
  small=min(small,radius);big=max(big,radius);rays++
 }
 assert(small>.002&&big<.0083)
 return {lod:l,triangles:i.length/3,vertices:v.length/18,bytes:v.byteLength+i.byteLength,lo:lo.map(mm),hi:hi.map(mm),rays,small:mm(small),big:mm(big)}
})
const actor={id:61902,uid:'R61902',sex:'男',age:26,rank:2,role:'僧侣',hat:true,height:1.003,width:.878,face:1,
 journey:{site:'天龙寺',hall:[-2806,420]},activity:'参拜',action:'参拜',wait:15.8,rite:{kind:'chant',duration:15.8,elapsed:0}}
const state=extra=>w.dress({...actor,...extra})
let rules=0
function expect(a,tool){
 assert.equal(a.prop,tool)
 assert.equal(a.items.filter(id=>id==='juzu').length,+(tool==='juzu'))
 rules++
}
expect(off.dress(actor),'')
expect(state({}),'juzu')
expect(state({motion:'诵念',rite:null}),'juzu')
for(const extra of [{rite:null},{rite:{kind:'bow'}},{restWeight:.2},{rescue:true},{bedding:true},{transaction:true},{cart:true},{station:{kind:'silk'}},{inspection:{item:'白米'}},{motion:'行走'}])expect(state(extra),'')
for(const [extra,tool] of [[{purchaseItem:'素绢'},'bolt'],[{carry:true,cargo:'竹笼'},'hamper'],[{carry:true,cargo:'白米'},'sack'],[{activity:'取水'},'bucket'],[{lantern:true},'lantern'],[{exchange:{item:'青菜',giver:true,holder:'counter'}},'greens']])expect(state(extra),tool)
for(const id of ['novice','monk','priest']){
 const a={...actor,outfit:id},old=off.dress(a)
 assert.deepEqual(w.dress(a).items,[...old.items,'juzu'])
 assert.equal(w.dress(a).selected.neck,'beads')
 assert.equal(w.dress(a,{neck:null}).selected.neck,undefined)
 expect(w.dress(a,{tool:null}),'')
 expect(w.dress(a,{tool:'ledger'}),'ledger')
}
const hash=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,file))).digest('hex')
const files=Object.fromEntries(['wardrobe.js','motion.js','motion-bed.cjs','wardrobe-rites.cjs'].map(f=>[f,hash(f)]))
if(candidate)files.embedded={candidate,page:hash(file),adapter,sourceHashes:JSON.parse(fs.readFileSync(path.join(path.dirname(file),'sources.json'),'utf8')).modules}
rig.bindTools(w.parts);rig.compactLOD()
function world(m,p){
 const [x,y,z]=p
 return [0,1,2].map(j=>m[k+j]*x+m[k+4+j]*y+m[k+8+j]*z+m[k+12+j])
}
const finger=groups.filter(p=>p.group==='handL'||p.group==='handR').map(p=>({
 ...p,id:h.names[p.v[p.start+10]].replace('_01',''),j:p.group==='handL'?0:3
}))
function contact(m,lod,{v,stride,start,end,j}){
 const center=centers[j]
 let low=Infinity,target
 for(let a=start;a<end;a+=stride){
  const x=v[a],y=v[a+1],z=v[a+2],f=v[a+11],l=v[a+9]*16,r=v[a+10]*16
  const P=(b,j)=>m[b+j]*x+m[b+4+j]*y+m[b+8+j]*z+m[b+12+j]
  const X=P(l,0)*(1-f)+P(r,0)*f-m[k+12],Y=P(l,1)*(1-f)+P(r,1)*f-m[k+13],Z=P(l,2)*(1-f)+P(r,2)*f-m[k+14]
  const A=m[k]*X+m[k+1]*Y+m[k+2]*Z-center[0]
  const B=m[k+4]*X+m[k+5]*Y+m[k+6]*Z-center[1]
  const C=m[k+8]*X+m[k+9]*Y+m[k+10]*Z-center[2]
  const d=A*A+B*B+C*C
  if(d<low){low=d;target=[A,B,C]}
 }
 const length=Math.sqrt(low)
 if(length<1e-6)return -6.6
 const hit=queries[lod][j].cast(center,center.map((x,q)=>x+target[q]*.012/length))
 assert(hit)
 return mm(length-hit.t*.012)
}
const samples=[]
function run(lod,demo=false){
 const a={...actor,lod,poseLOD:lod,rite:{...actor.rite}}
 if(demo){a.motion='诵念';a.rite=null}
 a.suit=w.dress(a);a.handTool=a.suit.tool
 const rows=[],duration=demo?10:a.rite.duration
 let last,step=0
 for(let i=0;i<=Math.ceil(duration*12);i++){
  const t=min(duration-(demo?1e-5:0),i/12)
  if(demo)a.motionTime=t
  else {a.rite.elapsed=t;a.wait=max(.001,duration-t)}
  const m=rig.sample(a,t)
  assert(m.every(Number.isFinite))
  const held=world(m,centers[0]),bottom=world(m,[0,.37,.851])
  if(last)step=max(step,delta(last,held))
  last=held
  const gaps=Object.fromEntries(finger.map(g=>[g.id,contact(m,lod,g)]))
  rows.push({t,held:held.map(mm),bottom:bottom.map(mm),gaps})
 }
 const range=(select,r=rows)=>{
  const a=r.map(select)
  return [min(...a),max(...a)]
 }
 const active=rows.filter(r=>r.t>=1.45&&r.t<=duration-1.45)
 const summary={demo,lod,step:mm(step),z:range(r=>r.held[2]),drop:range(r=>r.held[2]-r.bottom[2]),
  start:rows[0].held,end:rows.at(-1).held,leftAll:Object.fromEntries(['index_l','thumb_l'].map(id=>[id,range(r=>r.gaps[id])])),
  active:Object.fromEntries(finger.map(({id})=>[id,range(r=>r.gaps[id],active)]))}
 if(process.argv.includes('--json'))summary.rows=rows
 return summary
}
if(!process.argv.includes('--geometry')){
 assert(rig.ritePose,'requires the rites motion adapter')
 for(let lod=0;lod<3;lod++)samples.push(run(lod))
 samples.push(run(0,true))
}
// Index the original N sleeves and torso, plus all active monk layers.
// Transfer their edges into the rigid bead frame. The wrist and fingers
// are excluded, since direct contact is expected there.
function robeTest(profile=actor){
 const old=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n')
 const {pieces}=require(path.join(old,'inputs.json'))
 const source=fs.readFileSync(path.join(old,'四条町人.html'),'utf8')
 const tag='const people=await actorRenderer(',p=source.indexOf(tag)+tag.length
 const [body]=JSON.parse(source.slice(p,source.indexOf(',anim)',p))).meshes
 const raw=require('node:zlib').gunzipSync(Buffer.from(body.i,'base64'))
 const indices=new Uint32Array(require('../kyoto-actor/columns.js').columns(raw,1,true).buffer)
 const shell=createMeshQuery(juzu.v,juzu.i,{stride:18})
 const layers=[]
 function add(name,v,i,stride){
  const seen=new Set(),edges=[]
  for(let k=0;k<i.length;k+=3)for(let j=0;j<3;j++){
   const a=i[k+j],b=i[k+(j+1)%3],key=min(a,b)*65536+max(a,b)
   if(seen.has(key))continue
   seen.add(key)
   edges.push(a,b)
  }
  layers.push({name,v,stride,edges,i})
 }
 const rows=[],a={...profile,lod:0,poseLOD:0,rite:{...profile.rite}}
 a.suit=w.dress(a);a.handTool=a.suit.tool
 for(const [index,{name,first,triangles}] of pieces.entries())if(profile===actor&&['Kosode','Obi','Sleeve','Skirt','Kinchaku'].includes(name))
  add(name+'#'+(index+1),groups[0].v,indices.subarray(first,first+3*triangles),12)
 for(const id of ['beads','kesha','hakama']){
  if(profile!==actor&&!a.suit.items.includes(id))continue
  const {v,i}=w.parts.find(p=>p.id===id)
  add(id,v,i,18)
 }
 const palette=new Float32Array(h.n*16),points=[]
 const summary={}
 const duration=a.rite.duration
 const times=[...Array.from({length:25},(_,i)=>i/30),1,1.25,1.5,2,3,5].filter(t=>t<duration*.5)
 for(const t of [...times,duration*.5,...times.map(t=>duration-t).reverse()]){
  a.rite.elapsed=t;a.wait=max(.001,duration-t)
  const m=rig.sample(a,t)
  for(let b=0;b<m.length;b+=4){
   const q=(b%16===12)?1:0,X=m[b]-q*m[k+12],Y=m[b+1]-q*m[k+13],Z=m[b+2]-q*m[k+14]
   for(let c=0;c<3;c++)palette[b+c]=X*m[k+c*4]+Y*m[k+1+c*4]+Z*m[k+2+c*4]
  }
  const counts={}
  for(const {name,v,stride,edges,i} of layers){
   const list=counts[name]={hits:0,high:0,low:2,tests:0,reverse:0}
   const s=summary[name]??={samples:0,hits:0,tests:0,reverse:0}
   const local=id=>{
    if(points[id])return points[id]
    const j=id*stride,x=v[j],y=v[j+1],z=v[j+2],f=v[j+11],l=v[j+9]*16,r=v[j+10]*16
    const P=b=>palette[b]*x+palette[b+4]*y+palette[b+8]*z+palette[b+12]
    return points[id]=[P(l)*(1-f)+P(r)*f,P(l+1)*(1-f)+P(r+1)*f,P(l+2)*(1-f)+P(r+2)*f]
   }
   points.length=0
   for(let j=0;j<edges.length;j+=2){
    const x=local(edges[j]),y=local(edges[j+1])
    if(max(x[0],y[0])<-.052||min(x[0],y[0])>.052||max(x[1],y[1])<.36||min(x[1],y[1])>.38||
     max(x[2],y[2])<.846||min(x[2],y[2])>1.027)continue
    list.tests++
    const hit=shell.cast(x,y)
    if(!hit)continue
    list.hits++
    const z=hit.t*(y[2]-x[2])+x[2]
    list.high=max(list.high,z);list.low=min(list.low,z)
   }
   // A small bead may cross a large triangle without touching its edges.
   // Test bead edges back against all robe faces near the bead bounds.
   const localVertices=[],localIndices=[]
   for(let j=0;j<i.length;j+=3){
    const a=points[i[j]],b=points[i[j+1]],c=points[i[j+2]]
    if(max(a[0],b[0],c[0])<-.052||min(a[0],b[0],c[0])>.052||
       max(a[1],b[1],c[1])<.36||min(a[1],b[1],c[1])>.38||
       max(a[2],b[2],c[2])<.846||min(a[2],b[2],c[2])>1.027)continue
    const start=localIndices.length
    localVertices.push(...a,...b,...c);localIndices.push(start,start+1,start+2)
   }
   if(localIndices.length){
    const query=createMeshQuery(localVertices,localIndices),{v,i}=juzu
    for(let j=0;j<i.length;j+=3)for(let p=0;p<3;p++){
     const x=18*i[j+p],y=18*i[j+(p+1)%3]
     if(query.cast(v.subarray(x,x+3),v.subarray(y,y+3)))list.reverse++
    }
   }
   s.hits+=list.hits;s.tests+=list.tests;s.reverse+=list.reverse
   if(list.hits||list.reverse)s.samples++
   else delete counts[name]
  }
  rows.push({t,counts})
 }
 return {n:rows.length,summary,...(process.argv.includes('--json')?{rows}:{})}
}
const robe=process.argv.includes('--geometry')?null:robeTest()
// This path checks real timing and inventory selection in the district.
// Pose contact above is an independent 12 Hz local-coordinate replay.
function live(){
 const W=require('./district-map.cjs')(file,!!candidate,{rites:true}),sim=W.create()
 const travelers=[]
 if(process.argv.includes('--travelers')){
  for(const a of sim.actors.filter(a=>a.role==='僧侣'&&a.journey?.hall&&/(寺|寺仁王门)$/.test(a.journey.site))){
   const duration=max(9,6.8+a.id%13)
   const profile={...actor,id:a.id,uid:a.uid,sex:a.sex,age:a.age,rank:a.rank,face:a.face,hat:a.hat,width:a.width,height:a.height,
    journey:a.journey,wait:duration,rite:{kind:'chant',duration,elapsed:0}}
   const {n,summary,rows}=robeTest(profile)
   travelers.push({id:a.uid,site:a.journey.site,duration,age:a.age,n,summary,
    collisions:rows?.filter(r=>Object.keys(r.counts).length)})
  }
 }
 const ids=['R61902','R60003','R60204'],events=[],last=new Map()
 const first=new Map()
 let chants=0,bows=0,restored=0
 const pause=new Int32Array(new SharedArrayBuffer(4))
 for(let j=0;j<60*30;j++){
  const focus=sim.trail=sim.byId.get(ids[0])
  sim.tick(1/30,[focus.x-1.6,focus.y,1.56],10.9,false)
  if(j%300===0)Atomics.wait(pause,0,0,90)
  for(const id of ids){
   const a=sim.byId.get(id),s=w.dress(a),p=a.rite?.kind||'free'
   if(!first.has(id))first.set(id,s.selected.neck)
   if(p!==last.get(id)){
    events.push({id,t:sim.clock,p,site:a.journey.site,items:s.items,duration:a.rite?.duration})
    if(last.get(id)==='chant'||last.get(id)==='bow')restored++
    last.set(id,p)
   }
   assert.equal(s.selected.neck,first.get(id))
   assert.equal(s.items.includes('juzu'),p==='chant')
   if(p==='chant'){
    chants++
    assert.equal(a.uid,actor.uid)
    assert.equal(a.rite.duration,actor.rite.duration)
    assert.equal(a.role,'僧侣')
   }
   if(p==='bow'){bows++;assert.equal(s.tool,'')}
  }
  if(restored===3)break
 }
 return {world:W.info,events,chants,bows,restored,expected:chants>0&&bows>0&&restored===3,travelers}
}
const city=process.argv.includes('--city')?live():undefined
console.log(JSON.stringify({files,rules,geometry,samples,robe,city},null,2))
