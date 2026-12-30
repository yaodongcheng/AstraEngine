// Read-only inspection of the packed town clips, resident and equipment.
// Contact tests use physical mesh edges, not the distance between hand sockets.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gunzipSync}=require('node:zlib'),{createHash}=require('node:crypto')
const {createMeshQuery}=require('../../src/mesh-query.js')
const {createPoseWriter}=require('../../src/animation.js')
const rig=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
const rev=process.argv[2]||'r22a'
assert.match(rev,/^r\d+[a-z]?$/)
const root=path.resolve(__dirname,'../../ResourceLibrary/characters/studies/kyoto-cast-local',rev)
const page=fs.readFileSync(path.join(root,'京之町.html'))
const sha=b=>createHash('sha256').update(b).digest('hex')
const report=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')))
assert.equal(sha(page),report.html)
const data=JSON.parse(page.toString().split('const people=await actorRenderer(')[1].split(',anim)')[0])
const read=s=>gunzipSync(Buffer.from(s,'base64'))
const buffer=read(data.library.data)
assert.equal(sha(buffer),report.library.hash)
const M=new Float32Array(rig.n*16),writer=createPoseWriter(rig.parents,rig.bind)
const vec=(k,x,y,z)=>[0,1,2].map(i=>M[16*k+i]*x+M[16*k+4+i]*y+M[16*k+8+i]*z+1000*M[16*k+12+i])
const joint=name=>{
 const i=rig.index[name],b=i*16+12
 return vec(i,-rig.bind[b]*1000,-rig.bind[b+1]*1000,-rig.bind[b+2]*1000)
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const clamp=x=>Math.min(1,Math.max(0,x))
const round=x=>Math.round(x*100)/100
function wrist(side){
 const w=joint('hand_'+side),a=sub(w,joint('lowerarm_'+side)),b=sub(joint('middle_01_'+side),w)
 return Math.acos(Math.min(1,Math.max(-1,dot(a,b)/Math.sqrt(dot(a,a)*dot(b,b)))))*180/Math.PI
}
function unpack(m){
 const typed=(str,type)=>{
  const bytes=read(str)
  return new type(bytes.buffer,bytes.byteOffset,bytes.byteLength/type.BYTES_PER_ELEMENT)
 }
 const v=typed(m.v,Float32Array),ids=read(m.j),weights=typed(m.w,Float32Array)
 const vertices=Array.from({length:m.count},(_,i)=>{
  const k=i*12,s=m.width*i,skin=[]
  for(let n=s;n<s+m.width;n++)if(weights[n])skin.push([ids[n],weights[n]])
  const name=rig.names[skin.reduce((a,b)=>a[1]>b[1]?a:b)[0]]
  return {p:[v[k]*1000,v[k+1]*1000,v[k+2]*1000],skin,name,material:v[k+11],uv:v[k+6]}
 })
 const faces=typed(m.i,Uint16Array)
 assert.equal(v.length,vertices.length*12)
 return {vertices,faces,id:m.id,labels:m.labels}
}
function reframe(q,B){
 const i=rig.index.hand_r*16
 const a=q.map((x,k)=>x-M[i+12+k]*1000)
 const local=[0,4,8].map(k=>M[i+k]*a[0]+M[i+k+1]*a[1]+M[i+k+2]*a[2])
 return vec(rig.index.hand_r,...bindPoint(local,B))
}
const bindPoint=([x,y,z],B)=>[0,1,2].map(i=>B[i]*x+B[i+4]*y+B[i+8]*z+1000*B[i+12])
function skin({p,skin},dx=0,dy=0,bind){
 let x=0,y=0,z=0
 for(const [k,w] of skin){
  let q=vec(k,p[0]+dx,p[1]+dy,p[2])
  if(bind&&k===rig.index.lowerarm_r){
   const x=clamp((p[2]-809)/76),t=x*x*(3-2*x)
   const a=bindPoint(p,bind.arm),b=bindPoint(p,bind.cuff)
   q=vec(k,...a.map((v,i)=>v+(b[i]-v)*t))
  }
  if(bind&&k>=rig.index.hand_r&&k<=rig.index.thumb_03_r)q=reframe(q,bind.hand)
  x+=q[0]*w;y+=q[1]*w;z+=q[2]*w
 }
 return [x,y,z]
}
const handMesh=data.meshes.find(m=>m.part===3)
const baseline=process.argv.includes('--unfitted')
if(baseline){
 assert(data.library.contacts&&!handMesh.grips&&!data.library.rice&&!data.library.strike)
 const zip=x=>require('node:zlib').gzipSync(x).toString('base64')
 data.props=require('./town-props.cjs')(rig,report.library,zip)
}
const props=data.props.map(unpack)
function split(vertices,faces){return ['l','r'].map(side=>{
 const ids=[],idx=[],edges=new Set()
 const pick=vertices.map((v,i)=>{
  if(!/^(thumb|index|middle|ring|pinky|hand)_/.test(v.name)||!v.name.endsWith('_'+side))return -1
  return ids.push(i)-1
 })
 for(let i=0;i<faces.length;i+=3){
  const tri=[pick[faces[i]],pick[faces[i+1]],pick[faces[i+2]]]
  if(tri.includes(-1))continue
  idx.push(...tri)
  for(let j=0;j<3;j++){
   const a=tri[j],b=tri[(j+1)%3]
   edges.add(Math.min(a,b)*65536+Math.max(a,b))
  }
 }
 assert(idx.length>0)
 return {side,verts:ids.map(i=>vertices[i]),idx,edges:[...edges].map(e=>[e>>>16,e&65535])}
})}
// Isolate mesh/weight changes: skin the source GLB's hand primitive with
// the exact same city-order palettes and the same scene props as the cast.
function reference(){
 const glb=fs.readFileSync(path.resolve(__dirname,'../../ResourceLibrary/animation/jp-sengoku/packages/town-1.0.0/市井动作.glb'))
 assert.equal(sha(glb),report.library.sourceHash)
 const size=glb.readUInt32LE(12),doc=JSON.parse(glb.subarray(20,20+size))
 const hand=doc.meshes[0].primitives[3]
 const map=doc.skins[0].joints.map(i=>rig.index[doc.nodes[i].name])
 assert(map.every(Number.isInteger))
 function readField(i,type,n){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView]
  assert(!a.sparse&&!v.byteStride&&a.componentType===({Uint32Array:5125,Uint16Array:5123,Float32Array:5126})[type.name])
  return new type(glb.buffer,glb.byteOffset+28+size+(v.byteOffset||0)+(a.byteOffset||0),a.count*n)
 }
 const a=hand.attributes
 const v=readField(a.POSITION,Float32Array,3),j=readField(a.JOINTS_0,Uint16Array,4),w=readField(a.WEIGHTS_0,Float32Array,4)
 const idx=readField(hand.indices,Uint32Array,1)
 assert.equal(v.length,4468*3)
 const out=Array.from({length:v.length/3},(_,i)=>{
  const skin=[]
  for(let s=4*i;s<4*i+4;s++)if(w[s])skin.push([map[j[s]],w[s]])
  const name=rig.names[skin.reduce((a,b)=>a[1]>b[1]?a:b)[0]]
  return {p:[1000*v[i*3],-1000*v[i*3+2],1000*v[i*3+1]],skin,name}
 })
 return split(out,idx)
}
const ref=reference()
function cross(hand,query){
 for(const [a,b] of hand.edges)if(query.cast(hand.points[a],hand.points[b]))return true
 return false
}
// A positive result witnesses a real prop triangle within 3 mm. A negative
// result is inconclusive (edge contacts and oblique faces can be missed).
function witnesses(hand,query){
 const groups=new Set()
 for(let i=0;i<hand.points.length;i++){
  const id=hand.verts[i].name.split('_')[0]
  if(groups.has(id))continue
  const p=hand.points[i]
  for(let k=0;k<3;k++){
   const a=p.slice(),b=p.slice()
   a[k]-=3;b[k]+=3
   if(query.cast(a,b)){groups.add(id);break}
  }
 }
 return groups
}
function pair(a,b){
 const query=createMeshQuery(b.points.flat(),b.idx)
 for(const [u,v] of a.edges){
  const hit=query.cast(a.points[u],a.points[v])
  if(!hit)continue
  const from=a.verts[hit.t<.5?u:v].name
  const to=b.verts[b.idx[hit.offset]].name
  return a.side==='l'?[from,to]:[to,from]
 }
}
function model(prop,t,name){
 const pass=name==='交接'
 if(pass&&(t<.24||t>1.51))return null
 const shift=pass?joint('hand_l').map((x,i)=>(x+joint('hand_r')[i])*.5+[0,92,12][i]):null
 const x=clamp((t-.44)/1.76),slide=x*x*(3-2*x)
 const dx=prop.id==='door'?-1420*.84*(name==='开门'?slide:1-slide):0
 const u=clamp(((t<4?(t-.75)/1.68:(7.1-t)/1.32)-.25)/.51)
 const lift=Math.round(u*u*(3-2*u)*4095)/4095
 const xyz=new Float64Array(prop.vertices.length*3)
 for(const [i,a] of prop.vertices.entries()){
  const dy=prop.id==='parasol'&&a.material===49&&Math.floor(a.uv)===3?-368*(1-lift):0
  const p=pass?a.p.map((x,k)=>(x-[0,370,1022][k])*.76+shift[k]):skin(a,dx,dy)
  xyz.set(p,i*3)
 }
 // Restrict the umbrella to its shaft and sliding grip. Fabric folds in GLSL.
 return createMeshQuery(xyz,prop.faces,{include:i=>prop.id!=='parasol'||[0,1,2].every(k=>{
  const a=prop.vertices[prop.faces[i+k]]
  return a.material!==49||Math.floor(a.uv)===3
 })})
}
function digitParts(h){
 return ['thumb','index','middle','ring','pinky'].map(prefix=>{
  const use=h.verts.map(v=>v.name.startsWith(prefix))
  return {verts:h.verts,edges:h.edges.filter(([a,b])=>use[a]&&use[b]),
   idx:h.idx.filter((v,i)=>h.idx.slice(i-i%3,i-i%3+3).every(k=>use[k]))}
 })
}
function digitCross(parts,h){
 for(const digit of parts)digit.points=h.points
 for(let i=0;i<5;i++)for(let j=0;j<i;j++){
  const a=parts[i],b=parts[j],hit=pair(a,b)||pair(b,a)
  if(hit)return hit
 }
}
// The recorded rice measure is level. Use the actual skinned bottom
// rectangle, not the centre of the hand bone or the prop's attachment.
function supports(item,hands,t,measure){
 const points=item.vertices.slice(0,24).map(v=>skin(v))
 const low=[0,1,2].map(k=>Math.min(...points.map(p=>p[k])))
 const high=[0,1,2].map(k=>Math.max(...points.map(p=>p[k])))
 for(const [i,width] of [136,136,10].entries())assert(Math.abs(high[i]-low[i]-width)<.01)
 for(const hand of hands){
  const side=hand.side
  let thumb=Infinity,palm=Infinity,pads=Infinity,n=0
  for(const [j,[x,y,z]] of hand.points.entries()){
   const bone=hand.verts[j].name
   if(bone.startsWith('thumb')){
    if(z>high[2]&&z<low[2]+90&&y>low[1]+10&&y<high[1]-10)
     thumb=Math.min(thumb,Math.abs(x-(side==='r'?high[0]:low[0])))
   }else if(x>=low[0]&&x<=high[0]&&y>=low[1]&&y<=high[1]){
    const gap=low[2]-z
    if(bone.startsWith('hand'))palm=Math.min(palm,gap)
    else pads=Math.min(pads,gap)
    if(Math.abs(gap)<.5)n++
   }
  }
  for(const [key,value] of Object.entries({palm,pads,thumb,n}))measure('rice_'+key+'_'+side,value,t)
 }
}
function inspect(clip,keys){
 const {name,duration,frames}=clip
 const {vertices,faces}=unpack({...handMesh,v:handMesh.grips?.[name]||handMesh.v})
 const hands=split(vertices,faces)
 // Track the visible bend independently of the joint angle.
 // Select the same vertex rings on the base skin, even for a displaced grip.
 const base=unpack(handMesh).vertices
 const bands=['l','r'].map(side=>[[858,871],[803,816],[716,733]].map(([lo,hi])=>
  base.flatMap(({p,name},i)=>
   (name==='hand_'+side||name==='lowerarm_'+side)&&p[2]>=lo&&p[2]<=hi?[vertices[i]]:[])))
 const items=props.filter(p=>p.labels.includes(name))
 const grip=name==='锻打'&&data.library.strike
 const rice=name==='称米'&&data.library.rice
 const fingers=hands.map(digitParts)
 const head=grip&&unpack(data.meshes.find(m=>m.part===0)).vertices
 const shaft=grip&&items.find(p=>p.id==='hammer').vertices.filter(v=>v.material===33)
 const values={},hits={},events=[],digitHits={}
 let samples=0
 function measure(key,value,t){
  const r=values[key]??={min:value,max:value,tMin:t,tMax:t}
  if(value<r.min){r.min=value;r.tMin=t}
  if(value>r.max){r.max=value;r.tMax=t}
 }
 function count(key,hit,t){
  const row=hits[key]??={checked:0,hits:0}
  row.checked++
  if(hit){row.hits++;row.first??=round(t);row.last=round(t)}
 }
 for(let f=0;f<frames;f++){
  const t=duration*f/(frames-1)
  writer.write(M,0,keys.subarray(f*rig.rest.length,(f+1)*rig.rest.length))
  assert(M.every(Number.isFinite))
  for(const hand of hands)measure('wrist_'+hand.side,wrist(hand.side),t)
  for(const [i,sections] of bands.entries()){
   const side=hands[i].side
   const [a,b,c]=sections.map(band=>{
    assert(band.length>=6)
    const points=band.map(v=>skin(v,0,0,name==='锻打'?data.hammerBind:null))
    return [0,1,2].map(k=>points.reduce((s,q)=>s+q[k],0)/points.length)
   })
   const u=sub(b,a),v=sub(c,b)
   measure('surface_bend_'+side,Math.acos(Math.max(-1,Math.min(1,dot(u,v)/Math.hypot(...u)/Math.hypot(...v))))*180/Math.PI,t)
   measure('surface_offset_'+side,Math.hypot(...sub(b,joint('hand_'+side))),t)
  }
  samples++
  for(const model of [hands,ref]){
   const bind=model===hands&&name==='锻打'?data.hammerBind:null
   for(const hand of model)hand.points=hand.verts.map(a=>skin(a,0,0,bind))
   const [left,right]=model
   const span=Math.min(...right.points.map(p=>p[0]))-Math.max(...left.points.map(p=>p[0]))
   const overlap=span<=0&&(pair(left,right)||pair(right,left))
   count(model===hands?'hands':'source_hands',overlap,t)
   if(overlap&&model===hands)events.push([round(t),...overlap,f])
  }
  if(rice)supports(items.find(p=>p.id==='masu'),hands,t,measure)
  for(const [i,h] of hands.entries()){
   if(rice||grip&&i===1||process.argv.includes('--digits')){
    const hit=digitCross(fingers[i],h)
    const k=i?'right_digits':'left_digits'
    const d=digitHits[k]??={hits:0,checked:0}
    d.checked++
    if(hit){d.hits++;d.example??=hit;d.first??=round(t);d.last=round(t)}
    if(grip&&i===1||rice)count(k,hit,t)
   }
  }
  if(grip){
   assert.equal(shaft.length,18)
   const [a,b]=[0,9].map(start=>{
    const ring=shaft.slice(start,start+8).map(v=>skin(v))
    return [0,1,2].map(k=>ring.reduce((s,p)=>s+p[k],0)/8)
   })
   let gap=Infinity
   for(const v of head){
    const p=skin(v)
    gap=Math.min(gap,segment(sub(a,p),sub(b,p)))
   }
   measure('head_shaft_margin',Math.sqrt(gap)-15,t)
   // In the city rig +X points out of the right hand, away from the palm.
   measure('hand_back_outward',M[rig.index.hand_r*16],t)
  }
  for(const item of items){
   const q=model(item,t,name)
   if(!q)continue
   for(const hand of hands){
    const key=item.id+'_'+hand.side
    count(key,cross(hand,q),t)
    if(!baseline&&data.library.contacts?.[clip.hash]?.info.some(a=>a.item===item.id&&a.hand==='hand_'+hand.side)){
     const groups=witnesses(hand,q)
     measure('near_'+key,groups.size,t)
     measure('palm_'+key,Number(groups.has('hand')),t)
    }
   }
   for(const hand of ref)count('source_'+item.id+'_'+hand.side,cross(hand,q),t)
  }
  if(name==='诵念'&&t>=1.45&&t<=8.55){
   for(const [i,h] of hands.entries()){
    const a=i*Math.PI/4,b=vec(rig.index.ik_hand_gun,44*Math.sin(a),370,1020+55*(Math.cos(a)-1))
    for(const finger of ['thumb','index']){
     const key=finger+'_'+h.side
     measure(key+'_surface',gap(h,b,finger)-6.72,t)
     measure(key+'_source_surface',gap(ref[i],b,finger)-6.72,t)
    }
   }
  }
  for(const item of items)probeGrip(item.id,hands,ref,t,measure)
 }
 for(const v of Object.values(values))for(const k in v)v[k]=round(v[k])
 return {name,frames,samples,hits,values,events,digitHits}
}
function gap(hand,b,finger){
 let best=Infinity
 for(let i=0;i<hand.idx.length;i+=3){
  const tri=hand.idx.slice(i,i+3)
  if(!tri.some(n=>hand.verts[n].name.startsWith(finger)))continue
  const [a,c,d]=tri.map(n=>sub(hand.points[n],b))
  const u=sub(c,a),v=sub(d,a),uu=dot(u,u),vv=dot(v,v),uv=dot(u,v),au=dot(a,u),av=dot(a,v)
  const den=uu*vv-uv*uv
  const s=(av*uv-au*vv)/den,t=(au*uv-av*uu)/den
  if(den>0&&s>=0&&t>=0&&s+t<=1)best=Math.min(best,dot(a,a)+s*au+t*av)
  else best=Math.min(best,segment(a,c),segment(a,d),segment(c,d))
 }
 return Math.sqrt(Math.max(0,best))
}
function segment(a,b){
 const d=sub(b,a),t=clamp(-dot(a,d)/(dot(d,d)||1))
 return dot(a,a)+2*t*dot(a,d)+t*t*dot(d,d)
}
function probeGrip(id,hands,ref,t,measure){
 if(id==='pole'){
  const mid=Array.from({length:13},(_,j)=>{
   const u=(j-6)/6
   return vec(rig.index.ik_hand_gun,193,798*u,1374-82*u*u)
  })
  for(const [key,hand] of [['cast',hands[1]],['source',ref[1]]]){
   let best=Infinity
   for(const p of hand.points)for(let j=1;j<mid.length;j++)
    best=Math.min(best,segment(sub(mid[j-1],p),sub(mid[j],p)))
   measure(key+'_axis_r',Math.sqrt(Math.max(0,best)),t)
  }
  return
 }
 const rod={
  bucket:['ik_hand_gun',[213,69,739],[315,69,739],12],
  broom:['hand_r',[264,-849,739],[264,526,739],13],
  hoe:['hand_r',[264,-849,739],[264,526,739],13],
  parasol:['ik_hand_root',[264,-12,739],[264,120,739],11],
  ledger:['ik_hand_r',[264,27,681],[264,203,940],6.5]
 }[id]
 if(!rod)return
 const k=rig.index[rod[0]],a=vec(k,...rod[1]),b=vec(k,...rod[2])
 for(const [i,hand] of hands.entries()){
  for(const [group,points] of [['cast',hand.points],['source',ref[i].points]]){
   const distance=Math.min(...points.map(p=>segment(sub(a,p),sub(b,p))))
   const mm=Math.sqrt(Math.max(0,distance))
   measure(group+'_axis_'+hand.side,mm,t)
   measure(group+'_radius_margin_'+hand.side,mm-rod[3],t)
  }
 }
}
let offset=0
assert.deepEqual(data.library.manifest,report.library)
const rows=report.library.clips.map(clip=>{
 const keys=new Float32Array(buffer.buffer,buffer.byteOffset+offset,clip.frames*rig.rest.length)
 offset+=keys.byteLength
 assert.equal(sha(new Uint8Array(keys.buffer,keys.byteOffset,keys.byteLength)),clip.hash)
 const adapt=data.library.contacts?.[clip.hash]
 if(adapt&&!baseline){
  const {joints,values}=adapt,mapped=keys.slice()
  assert.equal(values.length,clip.frames*joints.length*4)
  for(let f=0;f<clip.frames;f++)for(const [i,j] of joints.entries()){
   const pos=4*(f*joints.length+i)
   mapped.set(values.slice(pos,pos+4),f*rig.rest.length+j*7+3)
  }
  return inspect(clip,mapped)
 }
 if(clip.name==='称米'&&data.library.rice){
  const mapped=keys.slice()
  assert.equal(data.library.rice.length,clip.frames*24)
  for(let f=0;f<clip.frames;f++)for(let k=0;k<6;k++){
   const joint=rig.index[k<3?'upperarm_l':'upperarm_r']+k%3
   mapped.set(data.library.rice.slice(24*f+4*k,24*f+4*k+4),f*rig.rest.length+joint*7+3)
  }
  return inspect(clip,mapped)
 }
 if(clip.name==='锻打'&&data.library.strike){
  const mapped=keys.slice()
  assert.equal(data.library.strike.length,clip.frames*12)
  for(let i=0;i<clip.frames;i++)for(let k=0;k<12;k++){
   const at=i*rig.rest.length+(rig.index.upperarm_r+Math.floor(k/4))*7+3+k%4
   mapped[at]=data.library.strike[12*i+k]
  }
  return inspect(clip,mapped)
 }
 return inspect(clip,keys)
})
assert.equal(offset,buffer.byteLength)
const audit={rev,html:report.html,hash:report.library.hash,source:report.library.sourceHash,rows}
if(data.library.contacts)audit.mode=baseline?'unfitted':'contacts'
if(process.argv.includes('--verify-grips')){
 assert.equal(rows.length,49)
 assert.equal(rows.reduce((sum,r)=>sum+r.samples,0),5830)
 for(const r of rows){
  assert.equal(r.hits.hands.checked,r.frames,r.name)
  assert.equal(r.hits.hands.hits,0,r.name)
  if(process.argv.includes('--digits'))for(const side of ['left_digits','right_digits']){
   const d=r.digitHits[side]
   assert.equal(d.checked,r.frames,r.name+' '+side)
   assert.equal(d.hits,0,[r.name,side,d.first,d.example].join(' '))
  }
 }
 const row=name=>rows.find(r=>r.name===name)
 for(const digit of ['thumb','index'])for(const side of ['l','r']){
  const value=row('诵念').values[digit+'_'+side+'_surface']
  assert(value.min>=0&&value.max<.5,JSON.stringify(value))
 }
 for(const name of ['扫地','锄地','提桶','取水','泼水','记账','撑伞']){
  const value=row(name).values.cast_radius_margin_r
  assert(value.min>=0&&value.max<1,name)
 }
 for(const name of ['扫地','锄地','称米','挑担','锻打']){
  for(const [key,result] of Object.entries(row(name).hits))
   if(!key.startsWith('source_'))assert.equal(result.hits,0,name+' '+key)
 }
 if(data.library.rice){
  const r=row('称米')
  assert.equal(r.samples,121)
  for(const side of ['l','r']){
   for(const key of ['palm','pads','thumb']){
    const value=r.values['rice_'+key+'_'+side]
    assert(value.min>=0&&value.max<.5,'rice support '+side+' '+key)
   }
   assert(r.values['rice_n_'+side].min>=10)
  }
  for(const key of ['left_digits','right_digits'])assert.equal(r.hits[key].hits,0)
 }
 if(data.hammerBind||data.library.strike){
  const r=row('锻打')
  assert.equal(r.samples,105)
  assert(r.values.surface_bend_r.max<45,'hammer wrist bends too sharply')
  assert(r.values.surface_offset_r.max<10,'hammer wrist slides off joint')
  if(data.library.strike){
   assert(r.values.head_shaft_margin.min>50,'handle too close to head')
   assert(r.values.hand_back_outward.min>0,'inverted palm')
   assert.equal(r.hits.right_digits.hits,0)
  }
 }
}
if(process.argv.includes('--review')){
 // The explanatory notes and the video timestamps refer to this exact build.
 assert.equal(report.html,'1b5e347018b0aa01a351db1c54ba02ac6fcba82982786f68ecbdef52fa223c7e')
 const videos=JSON.parse(fs.readFileSync(path.join(root,'motion/viewer.json')))
 const view=rows.map((r,i)=>{
  const v=videos[i],id=String(i+1).padStart(2,'0')
  assert.equal(v.revision,report.html)
  assert.equal(v.source,report.library.clips[i].hash)
  assert.equal(v.clip,r.name)
  assert.equal(sha(fs.readFileSync(path.join(root,'motion/full',id+'.mp4'))),v.full)
  return {...r,id,duration:v.duration}
 })
 const text=fs.readFileSync(path.join(__dirname,'town-hands.html'),'utf8')
  .replace('HAND_ROWS',()=>JSON.stringify(view).replaceAll('<','\\u003c'))
 new (require('node:vm').Script)(text.split('<script>')[1].split('</script>')[0])
 fs.writeFileSync(path.join(root,'手部排查.html'),text)
 fs.writeFileSync(path.join(root,'review/hands.json'),JSON.stringify(audit,null,2))
}
console.log(JSON.stringify(audit,null,2))
