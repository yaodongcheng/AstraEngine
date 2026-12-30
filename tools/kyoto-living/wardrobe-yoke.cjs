// R32 comparison, CPU only. No changes to the candidate page or saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const oldFile=path.join(root,'r32/京之町.html')
const candidate=process.argv.find(x=>x.startsWith('--candidate='))?.slice(12)
if(candidate)assert(/^r[0-9]+[a-z0-9]*$/.test(candidate))
const file=candidate?path.join(root,candidate,'京之町.html'):oldFile
const hash=raw=>require('node:crypto').createHash('sha256').update(raw).digest('hex')
const files=Object.fromEntries(['wardrobe.js','motion.js','wardrobe-yoke.cjs','district.js','district-map.cjs'].map(name=>[name,hash(fs.readFileSync(path.join(__dirname,name)))]))
function embedded(file,name){
 const page=fs.readFileSync(file,'utf8').replaceAll('\r','')
 const i=page.indexOf('function '+name+'('),j=page.indexOf('\n}',i)
 assert(i>0&&j>i)
 files[path.basename(path.dirname(file))+'/'+name]=hash(page.slice(i,j+2))
 return new Function('return '+page.slice(i,j+2))()
}
const h=require('../kyoto-actor/humanoid.js').humanoid()
const old=embedded(oldFile,'wardrobe')(h,true,true)
const wardrobe=candidate?embedded(file,'wardrobe'):require('./wardrobe.js').wardrobe
const w=wardrobe(h,true,true,true),off=wardrobe(h,true,true,false)
const rack=w.parts.find(p=>p.id==='poleRack'),get=(id,l)=>w.parts.find(p=>p.id===id).lods[l]
assert(rack)
assert.deepEqual(off.parts.find(p=>p.id==='pole').lods,old.parts.find(p=>p.id==='pole').lods)
assert.deepEqual(w.parts.find(p=>p.id==='pole').lods,old.parts.find(p=>p.id==='pole').lods)
assert.deepEqual(w.presets,old.presets)
const {min,max,abs,hypot}=Math
const mm=m=>Math.round(1e6*m)/1e3
const items=['白米','靛布','木札','青菜','竹笼','铁器']
const controls=['ik_hand_root','ik_hand_l','ik_hand_r'].map(name=>h.index[name])
function point(m,b,x,y,z){
 const k=16*b
 return [0,1,2].map(j=>m[k+j]*x+m[k+4+j]*y+m[k+8+j]*z+m[k+12+j])
}
function mesh({v,i},m){
 const p=[],edges=[],seen=new Set(),lo=[2,2,2],hi=[-2,-2,-2]
 for(let k=0;k<v.length;k+=18){
  const a=[v[k],v[k+1],v[k+2]]
  const q=m?point(m,v[k+9],...a):a
  for(let j=0;j<3;j++){lo[j]=min(lo[j],q[j]);hi[j]=max(hi[j],q[j])}
  p.push(q)
 }
 for(let k=0;k<i.length;k+=3)for(let j=0;j<3;j++){
  const a=i[k+j],b=i[k+(j+1)%3],key=min(a,b)*65536+max(a,b)
  if(seen.has(key))continue
  seen.add(key);edges.push(a,b)
 }
 return {query:createMeshQuery(p.flat(),i),p,edges,lo,hi}
}
function crosses(A,B,[x,y,z]){
 let n=0
 for(let k=0;k<A.edges.length;k+=2){
  const a=A.p[A.edges[k]],b=A.p[A.edges[k+1]]
  if(max(a[0],b[0])+x<B.lo[0]||min(a[0],b[0])+x>B.hi[0]||max(a[1],b[1])+y<B.lo[1]||min(a[1],b[1])+y>B.hi[1]||
   max(a[2],b[2])+z<B.lo[2]||min(a[2],b[2])+z>B.hi[2])continue
  if(B.query.cast([a[0]+x,a[1]+y,a[2]+z],[b[0]+x,b[1]+y,b[2]+z]))n++
 }
 return n
}
function pair(A,B,t){
 return crosses(A,B,t)+crosses(B,A,t.map(x=>-x))
}
const loft=[.193,.760,.735],center=[0,.37,1.02]
const geometry=rack.lods.map(({v,i},l)=>{
 const arms=[...new Set(Array.from(v).filter((_,j)=>j%18===9))].sort()
 assert.deepEqual(arms,controls)
 const A=mesh({v,i}),props=[]
 // Sample the central slat and both sides after leaving the floor.
 for(const dx of [-.19,0,.19])for(const dy of [-.135,0,.135]){
  const hit=A.query.cast([loft[0]+dx,loft[1]+dy,.85],[loft[0]+dx,loft[1]+dy,.60])
  assert(hit&&abs(.85-.25*hit.t-loft[2])<.0001)
 }
 assert(abs(A.lo[2]-.436)<1e-5)
 for(const item of items){
  const {base,prop}=w.exchange(item),B=mesh(get(prop,l))
  const offset=[loft[0],loft[1]-.37,loft[2]+base-1.02]
  const gap=mm(B.lo[2]+offset[2]-loft[2])
  // The bundled parcel has a rounded base. Preserve the measured
  // sub-millimetre offset per LOD instead of snapping its vertices.
  assert(gap>=0)
  const samples=[]
  // The initial half millimetre clearance avoids counting intended
  // coplanar support. Pull straight through the open side.
  for(let j=0;j<=12;j++){
   const q=offset.slice()
   q[2]+=max(.0005,.075*min(1,j/3))
   q[1]-=.45*max(0,(j-3)/9)
   samples.push(pair(B,A,q))
  }
  props.push({item,prop,gap,samples})
 }
 return {l,vertices:v.length/18,triangles:i.length/3,bytes:v.byteLength+i.byteLength,lo:A.lo.map(mm),hi:A.hi.map(mm),arms,props}
})
function city(){
 const map=require('./district-map.cjs')(file,!!candidate,{yoke:true,rites:true,sliding:true,craftRows:true}),sim=map.create()
 const ids=sim.porters.map(a=>a.uid)
 const focus=sim.trail=sim.byId.get('R10020')
 const goods=new Set(items.map(item=>w.exchange(item).prop))
 const checks=[],events=[],errors=[],prior=new Map(),initial=[]
 const record=(ok,a,why)=>{if(!ok&&errors.length<24)errors.push({t:sim.clock,id:a.uid,why})}
 for(const a of sim.actors){
  const before=old.dress(a),after=w.dress(a)
  if(a.yoke){
   initial.push({id:a.uid,item:a.cargo,old:before.items,current:after.items})
   for(const extra of [{restWeight:.031},{bedding:true},{restWeight:1,sleep:1}]){
    const s=w.dress({...a,...extra})
    assert(!s.prop&&!s.selected.yoke&&!s.items.includes('poleRack'))
   }
   const parked={...a,yoke:{...a.yoke,phase:'parked',loaded:false}}
   for(const tool of ['pole','ledger',null]){
    const s=w.dress(parked,{tool})
    assert(!s.selected.yoke&&s.prop===w.exchange(a.cargo).prop)
   }
  }
  else assert.deepEqual(before,after)
  assert.deepEqual(off.dress(a),before)
 }
 assert.equal(ids.length,11)
 assert(!ids.includes('R21030'))
 assert.equal(w.dress(sim.byId.get('R21030')).prop,'hamper')
 const pause=new Int32Array(new SharedArrayBuffer(4))
 let frames=0,drops=0,lifts=0,transfer=0
 for(let i=0;i<12*112;i++){
  if(i)sim.tick(1/12,[focus.x,focus.y,1.56],10.9,false)
  if(i%240===239)Atomics.wait(pause,0,0,100)
  for(const a of sim.porters){
   const y=a.yoke,s=w.dress(a),phase=y?.phase
   const attached=phase&&phase!=='parked',parked=phase==='parked'
   const stock=s.items.filter(p=>goods.has(p))
   record(!(s.items.includes('pole')||s.items.includes('pack')||s.items.includes('kago')),a,'old pole or overlaid backpack')
   record(+(s.items.includes('poleRack'))+(+parked)===1,a,'rack count')
   if(attached){
    const cargo=a.carry?w.exchange(a.cargo):null
    record(s.tool==='pole'&&s.prop===(cargo?.prop||'')&&s.yokeBase===(cargo?.base||0),a,'mounted goods')
    record(s.selected.yoke==='poleRack'&&stock.length===+a.carry,a,'load count')
    record(y.loaded===!!a.carry&&(!a.carry||a.cargo===y.item),a,'cargo and yoke owner')
   }
   if(a.exchange){
    const peer=sim.byId.get(a.exchange.peer),owned=[...stock,...w.dress(peer).items.filter(p=>goods.has(p))]
    record(owned.length===1&&owned[0]===w.exchange(a.exchange.item).prop,a,'exchange ownership')
    transfer++
   }else if(parked&&a.carry)record(stock.length===1&&s.prop===w.exchange(a.cargo).prop,a,'hand cargo')
   else if(parked&&!a.purchaseItem)record(stock.length===0,a,'empty hands')
   const key=[phase,s.tool,s.prop,a.cargo,a.exchange?.holder,a.carry].join('/')
   if(prior.get(a.uid)!==key){
    events.push({id:a.uid,t:sim.clock,phase,activity:a.activity,cargo:a.cargo,carry:!!a.carry,loaded:y?.loaded,
      tool:s.tool,prop:s.prop,items:s.items,holder:a.exchange?.holder,expectedParked:+parked})
    prior.set(a.uid,key)
    if(a===focus){if(phase==='lower')drops++;if(phase==='raise')lifts++}
   }
   frames++
  }
  if(lifts&&focus.yoke?.phase==='carry')break
 }
 return {info:map.info,initial,events,errors,frames,drops,lifts,transfer,clock:sim.clock}
}
const skinFiles=path.resolve(root,'../kyoto-life-r20/actor-01/n')
function bodyGeometry(){
 const {pieces}=require(path.join(skinFiles,'inputs.json')),{groups}=require('./motion-bed.cjs')
 const page=fs.readFileSync(path.join(skinFiles,'四条町人.html'),'utf8'),tag='const people=await actorRenderer(',p=page.indexOf(tag)+tag.length
 const [body]=JSON.parse(page.slice(p,page.indexOf(',anim)',p))).meshes
 const i=new Uint32Array(require('../kyoto-actor/columns.js').columns(require('node:zlib').gunzipSync(Buffer.from(body.i,'base64')),1,true).buffer)
 const out=[]
 // Accessory combinations use the actual selected slot in contact().
 for(const name of ['mae','apron','hakama','kyahan']){
  const part=get(name,0)
  out.push({name,v:part.v,start:0,end:part.v.length,stride:18,edges:mesh(part).edges,extra:true})
 }
 for(const [index,{name,first,triangles}] of pieces.entries()){
  if(!/Kosode|Obi|Skirt|Trousers|Sleeve|Tabi|Wrist/.test(name))continue
  const {group,v,stride,start,end}=groups[index]
  const seen=new Set(),edges=[]
  for(let j=first;j<first+3*triangles;j+=3)for(let c=0;c<3;c++){
   const a=i[j+c],b=i[j+(c+1)%3],code=min(a,b)*65536+max(a,b)
   if(seen.has(code))continue
   seen.add(code);edges.push(a-start/stride,b-start/stride)
  }
  out.push({name:group,v,stride,start,end,edges,bit:name==='Skirt'?256:name==='Trousers'?8:0})
 }
 return out
}
function posed(p,m){
 const {v,start,end,stride}=p
 const points=[],lo=[2,2,2],hi=[-2,-2,-2]
 for(let i=start;i<end;i+=stride){
  const x=v[i],y=v[i+1],z=v[i+2],a=v[i+9]*16,b=v[i+10]*16,t=v[i+11]
  const f=j=>m[j]*x+m[j+4]*y+m[j+8]*z+m[j+12]
  const q=[f(a)*(1-t)+f(b)*t,f(a+1)*(1-t)+f(b+1)*t,f(a+2)*(1-t)+f(b+2)*t]
  for(let j=0;j<3;j++){lo[j]=min(lo[j],q[j]);hi[j]=max(hi[j],q[j])}
  points.push(q)
 }
 return {name:p.name,p:points,edges:p.edges,lo,hi}
}
function bodyHit(body,B){
 const hits={}
 for(const A of body){
  if(A.hi.some((x,j)=>x<B.lo[j])||A.lo.some((x,j)=>x>B.hi[j]))continue
  const n=crosses(A,B,[0,0,0])
  if(n)hits[A.name]=(hits[A.name]||0)+n
 }
 return hits
}
function contact(fleet=false){
 const rig=(candidate?embedded(file,'livingRig'):require('./motion.js').livingRig)(require('@astra/engine/animation'),h)
 assert(rig.parkYoke)
 rig.bindTools(w.parts);rig.compactLOD()
 const body=bodyGeometry(),rows=[]
 const samples=fleet?require('./district-map.cjs')(file,!!candidate,{yoke:true,rites:true,sliding:true,craftRows:true}).create().porters:
  items.map(cargo=>({cargo}))
 for(const actor of samples){
  const item=actor.cargo
  const a={id:10020,uid:'R10020',rank:2,role:'脚夫',sex:'男',age:48,width:.968,height:.967,carry:true,cargo:item,activity:'卸担',
   yoke:{phase:'lower',loaded:true,item,duration:3.1,elapsed:0},lod:0,poseLOD:0}
  if(fleet)for(const key of ['id','uid','age','sex','height','width','hat','face'])a[key]=actor[key]
  a.suit=w.dress(a);a.handTool=a.suit.tool
  for(let j=0;j<=31;j++){
   if(fleet&&![0,7,9,11,12,13,16,19,20,22,23,24,25,26,27,28,29,31].includes(j))continue
   const t=j/10
   a.yoke.elapsed=t
   const m=rig.sample(a,t)
   const A=mesh(get('poleRack',0),m),B=mesh(get(a.suit.prop,0),m)
   const parts=body.filter(p=>!(p.bit&a.suit.mask)&&(!p.extra||a.suit.items.includes(p.name))).map(p=>posed(p,m))
   const cargo=bodyHit(parts,B),rack=bodyHit(parts,A)
   // Exclude intentional contact on the tray by moving the cargo up
   // half a millimetre only for this edge test.
   const support=point(m,h.index.ik_hand_r,...loft)
   const q=point(m,h.index.ik_hand_gun,...center)
   const stress=pair(B,A,[0,0,.0005])
   rows.push({t,item,id:a.uid,layers:a.suit.items,cargo,rack,stress,center:q.map(mm),support:support.map(mm)})
  }
 }
 return rows
}
function seam(){
 const rig=(candidate?embedded(file,'livingRig'):require('./motion.js').livingRig)(require('@astra/engine/animation'),h)
 rig.bindTools(w.parts);rig.compactLOD()
 const rows=[]
 const corners=[[-.215,.22,.87],[.215,.52,1.17],center]
 for(const item of items)for(const phase of ['lower','raise']){
  const a={id:10020,uid:'R10020',rank:2,role:'脚夫',sex:'男',age:48,width:.968,height:.967,carry:true,cargo:item,activity:'收手',
   yoke:{phase,loaded:true,item,duration:3.1,elapsed:phase==='lower'?3.1:0},lod:0,poseLOD:0}
  const b={...a,yoke:{...a.yoke,phase:'parked',loaded:false}}
  for(const p of [a,b]){p.suit=w.dress(p);p.handTool=p.suit.tool}
  const t=3.1
  const A=rig.sample(a,t).slice(),B=rig.sample(b,t).slice(),P=rig.parkYoke(a,new Float32Array(A.length))
  const diff=(X,Y,bone,points)=>mm(max(...points.map(p=>{
   const x=point(X,bone,...p),y=point(Y,bone,...p)
   return hypot(...x.map((c,j)=>c-y[j]))
  })))
  const cargo=diff(A,B,h.index.ik_hand_gun,corners)
  const frame=max(...controls.map(c=>diff(A,P,c,[[.193,-.76,.436],[.193,.76,1.3],[.193,0,1.374]])))
  rows.push({phase,item,cargo,frame})
 }
 return rows
}
const contacts=process.argv.includes('--contact')?contact():null
const fleet=process.argv.includes('--fleet')?contact(true):null
const boundaries=contacts||process.argv.includes('--seam')?seam():null
const replay=process.argv.includes('--city')?city():null
const summaries=geometry.map(g=>[g.l,g.triangles,g.lo,g.hi,g.props.map(p=>[p.prop,p.gap,max(...p.samples)])])
if(process.argv.includes('--json'))console.log(JSON.stringify({files,geometry,replay,contacts,boundaries,fleet},null,2))
else{
 if(fleet)console.log('fleet',fleet.length,fleet.filter(a=>a.stress||[a.rack,a.cargo].some(obj=>Object.keys(obj).some(k=>!k.startsWith('hand')))).map(a=>[a.id,a.t,a.cargo,a.rack,a.stress]))
 if(boundaries)console.log(boundaries)
 if(contacts)for(const item of items){
  const rows=contacts.filter(q=>q.item===item)
  for(const k of ['cargo','rack','stress'])console.log(item,k,rows.filter(q=>typeof q[k]==='number'?q[k]:Object.keys(q[k]).length).map(q=>q.t+':'+JSON.stringify(q[k])).join(' '))
 }
 console.log(JSON.stringify(summaries))
 if(replay){
  const {frames,drops,lifts,transfer,clock,events,errors}=replay
  console.log({frames,drops,lifts,transfer,clock,errors})
  console.log(events.filter(e=>e.id==='R10020').map(e=>[e.t.toFixed(2),e.phase,e.tool,e.prop,e.holder]))
 }
}
