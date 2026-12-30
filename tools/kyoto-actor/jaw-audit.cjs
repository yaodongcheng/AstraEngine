// Read-only measurements in the source bind pose. Never write mesh, skin,
// textures or transformed vertices. Coordinates are metres in the mesh frame.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {createHash}=require('node:crypto')

// Compare the two triangles in the plane perpendicular to the common edge.
// This also works across split UVs and does not rely on shading normals.
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)
function folds(points,triangles,inside){
 const edges=new Map(),positions=new Map(),ids=points.map((p,i)=>{
  assert(p.length===3&&p.every(Number.isFinite),'Invalid position')
  const key=p.join(',')
  if(!positions.has(key))positions.set(key,i)
  return positions.get(key)
 })
 assert(triangles.length%3===0,'Triangle list required')
 for(let k=0;k<triangles.length;k+=3){
  const t=[0,1,2].map(j=>ids[triangles[k+j]])
  assert(!t.includes(undefined),'Vertex index')
  for(let j=0;j<3;j++){
   const a=t[j],b=t[(j+1)%3],c=t[(j+2)%3]
   if(!inside(points[a])||!inside(points[b]))continue
   const key=Math.min(a,b)+':'+Math.max(a,b)
   if(!edges.has(key))edges.set(key,{a,b,third:[]})
   edges.get(key).third.push(c)
  }
 }
 let open=0,nonManifold=0,degenerate=0
 const angles=[]
 for(const {a,b,third} of edges.values()){
  if(third.length===1){open++;continue}
  if(third.length!==2){nonManifold++;continue}
  const d=sub(points[b],points[a]),length2=dot(d,d)
  if(!length2){degenerate++;continue}
  const [u,v]=third.map(i=>{
   const p=sub(points[i],points[a]),t=dot(p,d)/length2
   return sub(p,d.map(x=>x*t))
  })
  const den=Math.sqrt(dot(u,u)*dot(v,v))
  if(den<1e-16){degenerate++;continue}
  angles.push(Math.acos(Math.max(-1,Math.min(1,-dot(u,v)/den)))*180/Math.PI)
 }
 angles.sort((a,b)=>a-b)
 return {measured:angles.length,open,nonManifold,degenerate,
  max:angles.at(-1)??null,p95:angles[Math.ceil(.95*angles.length)-1]??null,
  over140:angles.filter(x=>x>140).length}
}

// Narrow GLB reader for the uncompressed local studies. Refuse unknown
// layouts rather than returning a clean report for a partial data set.
function inspect(bytes,meshIndex,box){
 const u=i=>bytes.readUInt32LE(i)
 assert(u(0)===0x46546c67&&u(4)===2&&u(8)===bytes.length&&u(16)===0x4e4f534a,'GLB 2 required')
 const start=28+u(12),g=JSON.parse(bytes.toString('utf8',20,start-8))
 assert(u(start-4)===0x004e4942&&start+u(start-8)===bytes.length&&g.buffers.length===1&&
  !g.buffers[0].uri&&g.buffers[0].byteLength<=u(start-8),'Single embedded buffer required')
 const mesh=g.meshes[meshIndex],nodes=g.nodes.filter(n=>n.mesh===meshIndex)
 assert(mesh?.primitives.length===1&&nodes.length===1&&g.skins?.[nodes[0].skin],'Select one skinned primitive')
 const primitive=mesh.primitives[0],a=primitive.attributes,n=g.skins[nodes[0].skin].joints.length
 assert((primitive.mode??4)===4&&!primitive.extensions,'Uncompressed triangles required')
 function read(id,type,types){
  const ac=g.accessors[id],view=g.bufferViews[ac?.bufferView]
  assert(view&&view.buffer===0&&!view.extensions&&!ac.sparse&&!ac.normalized&&ac.type===type&&
   types.includes(ac.componentType),'Unsupported accessor '+id)
  const T=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[ac.componentType]
  const size=({VEC3:3,VEC4:4,SCALAR:1})[type],stride=T.BYTES_PER_ELEMENT*size
  const offset=view.byteOffset??0,base=ac.byteOffset??0
  assert([offset,base,ac.count,view.byteLength].every(i=>Number.isSafeInteger(i)&&i>=0)&&
   (view.byteStride??stride)===stride&&base+ac.count*stride<=view.byteLength&&
   offset+view.byteLength<=g.buffers[0].byteLength,'Invalid or interleaved accessor')
  return new T(bytes.buffer,bytes.byteOffset+start+offset+base,ac.count*size)
 }
 const pos=read(a.POSITION,'VEC3',[5126]),tri=read(primitive.indices,'SCALAR',[5121,5123,5125])
 assert(!Object.keys(a).some(x=>/^(WEIGHTS|JOINTS)_/.test(x)&&!x.endsWith('_0')&&!x.endsWith('_1')),'More than two skin sets')
 const sets=[0,1].filter(i=>!i||a.JOINTS_1!=null||a.WEIGHTS_1!=null).map(i=>{
  const j=read(a['JOINTS_'+i],'VEC4',[5121,5123]),w=read(a['WEIGHTS_'+i],'VEC4',[5126])
  assert(j.length===w.length&&w.length===pos.length/3*4,'Skin count mismatch')
  return {j,w}
 })
 const points=Array.from({length:pos.length/3},(_,i)=>Array.from(pos.subarray(i*3,i*3+3)))
 assert(box.length===6&&box.every(Number.isFinite)&&[0,1,2].every(i=>box[i]<box[i+3]),'Use xmin ymin zmin xmax ymax zmax')
 const inside=p=>p.every((v,i)=>v>=box[i]&&v<=box[i+3])
 const region=folds(points,tri,inside)
 assert(region.measured>0,'No adjacent triangles in selected region')
 const stats=()=>({vertices:0,over4:0,maxInfluences:0,maxLoss:0})
 const all=stats(),local=stats()
 for(const i of new Set(tri)){
  const joints=new Map()
  for(const {j,w} of sets)for(let k=i*4;k<i*4+4;k++){
   assert(j[k]<n&&Number.isFinite(w[k])&&w[k]>=0,'Invalid skin data')
   if(w[k])joints.set(j[k],(joints.get(j[k])||0)+w[k])
  }
  const weights=[...joints.values()].sort((a,b)=>b-a)
  const total=weights.reduce((s,v)=>s+v,0)
  assert(Math.abs(total-1)<.001,'Unnormalized source')
  for(const s of inside(points[i])?[all,local]:[all]){
   s.vertices++;s.over4+=+(weights.length>4)
   s.maxInfluences=Math.max(s.maxInfluences,weights.length)
   s.maxLoss=Math.max(s.maxLoss,weights.slice(4).reduce((s,v)=>s+v,0)/total)
  }
 }
 return {sha256:createHash('sha256').update(bytes).digest('hex'),meshIndex,box,all,local,region}
}
module.exports={folds,inspect}
if(require.main===module){
 const [file,mesh,...box]=process.argv.slice(2)
 console.log(JSON.stringify(inspect(fs.readFileSync(file),Number(mesh),box.map(Number)),null,2))
}
