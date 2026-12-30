// Test the actual N body stream. Restrict all welding to the duplicate
// endpoint on one final UV ring. No proximity-based joining of fingers.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {min,max,hypot,abs,PI,sin,cos}=Math
const base=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n')
const h=require('../kyoto-actor/humanoid.js').humanoid(),{panelLevels}=require('./levels.js')
const {wardrobeFingers,wardrobeTailor,wardrobe}=require('./wardrobe.js')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {columns}=require('../kyoto-actor/columns.js')
const rig=require('./motion.js').livingRig(require('@astra/engine/animation'),h),ward=wardrobe(h)
rig.bindTools(ward.parts);rig.compactLOD()
const page=fs.readFileSync(path.join(base,'四条町人.html'),'utf8'),tag='const people=await actorRenderer(',p=page.indexOf(tag)+tag.length
const [body]=JSON.parse(page.slice(p,page.indexOf(',anim)',p))).meshes
const raw=(str,n)=>columns(require('node:zlib').gunzipSync(Buffer.from(str,'base64')),n,true).buffer
const v=new Float32Array(raw(body.v,12)),i=new Uint32Array(raw(body.i,1)),{pieces}=JSON.parse(fs.readFileSync(path.join(base,'inputs.json'),'utf8'))
wardrobeTailor(v,pieces,2)
const before=v.slice(),old=panelLevels(v,i,12,pieces),current=old.slice()
const report={scope:'Actual N body, four authored panel levels. Each ray probes only the distal ring of this finger. Direction matches bind-space face normals. Warp is checked on the final weighted joint for ten fingers; no hand-to-book contact claim.',levels:[],drawn:0,normalOnly:0,unchanged:0}
const sub=(a,b)=>a.map((n,j)=>n-b[j]),dot=(a,b)=>a.reduce((sum,n,j)=>sum+n*b[j],0)
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=a=>a.map(n=>n/hypot(...a)),offset=(a,d,q)=>a.map((p,j)=>p+d[j]*q)
const point=(id,q=0)=>Array.from(v.slice(12*id+q,12*id+q+3))
const average=ps=>ps[0].map((_,j)=>ps.reduce((sum,p)=>sum+p[j],0)/ps.length)
const ring=new Map()
for(const [idx,{base,count,name,first}] of pieces.entries()){
 if(!['Finger','Thumb'].includes(name))continue
 const region=idx+1,cols=i[first+2]-base-1,stop=base+count,start=stop-cols
 assert([24,25,26,27,28,38,39,40,41,42].includes(region))
 const last=before[12*start+10],bone=h.names[last],chain=h.names[before[12*start+9]]
 assert.equal(chain,bone.replace('_03_','_02_'))
 const radius=name==='Thumb'?.002:.001
 for(let k=start;k<stop;k++)ring.set(k,{start,stop,base,bone,last,region,radius})
}
assert.equal(ring.size,114)
// Deliberately bad rows must never be mistaken for an open fingertip.
for(const [j,value] of [[8,0],[10,h.index.hand_l],[11,.45],[7,.75],[1,.11]]){
 const temp=v.slice(),idx=old.slice()
 temp[ring.keys().next().value*12+j]=value
 assert.throws(()=>wardrobeFingers(temp,idx,pieces,h))
 assert(idx.every((s,l)=>s===old[l]))
}
wardrobeFingers(v,current,pieces,h)
for(let k=0;k<v.length;k++){
 if(v[k]===before[k]){report.unchanged++;continue}
 assert(ring.has(Math.floor(k/12))&&k%12>=3&&k%12<=5)
 report.normalOnly++
}
let globalDot=1,globalArea=Infinity
for(let lod=0;lod<4;lod++){
 const original=old[lod],idx=current[lod],cap=idx.slice(original.length)
 const row={lod,old:original.length/3,added:cap.length/3,bytes:cap.byteLength,tests:0,missBefore:0,missAfter:0,ends:[]}
 assert.deepEqual(original,idx.slice(0,original.length))
 const actual=new Map()
 for(let k=0;k<idx.length;k+=3){
  const tri=[idx[k],idx[k+1],idx[k+2]],info=tri.map(n=>ring.get(n))
  if(!info.some(Boolean)){assert(k<original.length);continue}
  const digit=info.find(Boolean),{base,stop}=digit
  assert(tri.every(n=>n>=base&&n<stop))
  if(k>=original.length)assert(info.every(t=>t?.bone===digit.bone))
  if(!actual.has(digit.bone))actual.set(digit.bone,{...digit,wall:[],lid:[]})
  actual.get(digit.bone)[k>=original.length?'lid':'wall'].push(tri)
 }
 assert.equal(actual.size,10)
 for(const {start,stop,base,bone,last,region,radius,wall,lid} of actual.values()){
  const merge=n=>n===stop-1?start:n
  const rim=[...new Set(wall.flat().filter(i=>i>=start).map(merge))]
  const center=average(rim.map(n=>point(n))),normal=unit(average(rim.map(n=>point(n,3))))
  const edges=new Map(),coords=[]
  for(let n=base;n<stop;n++)coords.push(...point(n))
  for(const tri of [...wall,...lid])for(let j=0;j<3;j++){
   const a=merge(tri[j]),b=merge(tri[(j+1)%3])
   if(a<start||b<start)continue
   const key=min(a,b)+65536*max(a,b)
   if(!edges.has(key))edges.set(key,[])
   edges.get(key).push(a<b?1:-1)
  }
  for(const [key,pair] of edges)assert(pair.length===2&&pair[0]===-pair[1],bone+' '+key)
  assert.equal(lid.length,rim.length-2)
  const query=tris=>createMeshQuery(coords,tris.flat().map(t=>t-base))
  const hollow=query(wall),closed=query([...wall,...lid])
  const x=unit(sub(point(start),center)),y=unit(cross(normal,x))
  for(let j=0;j<33;j++){
   const r=j===32?0:(j%2?.31:.13)*radius,phi=2*PI*j/32
   const c=offset(offset(center,x,r*cos(phi)),y,r*sin(phi))
   const p=offset(c,normal,-.00012),q=offset(c,normal,.00012)
   row.tests++;row.missBefore+=+!hollow.cast(p,q);row.missAfter+=+!closed.cast(p,q)
  }
  for(const [a,b,c] of lid){
   const face=cross(sub(point(b),point(a)),sub(point(c),point(a)))
   globalArea=min(globalArea,.5e6*hypot(...face))
   for(const n of [a,b,c]){
    assert.equal(v[12*n+8],3);assert.equal(v[12*n+10],last);assert.equal(v[12*n+11],1)
    assert(abs(hypot(...point(n,3))-1)<1e-6)
    globalDot=min(globalDot,dot(unit(face),point(n,3)))
   }
  }
  row.ends.push({bone,region,base,start,stop,perimeter:rim.length,triangles:lid.length})
 }
 assert.equal(row.missAfter,0);assert.equal(row.missBefore,row.tests)
 report.levels.push(row)
 for(const motion of ['记账','扫地','挑担','展扇','搬箱','研药','提桶','锻打','行礼','静立']){
  assert(rig.presets.includes(motion))
  const a={id:31,motion,lod,poseLOD:lod,suit:ward.dress({motion})}
  a.handTool=a.suit.tool
  for(let j=0;j<15;j++){
   const m=rig.sample(a,j*.47)
   for(const {last,lid} of actual.values()){
    const b=last*16
    const warp=idx=>{
     const [x,y,z]=point(idx)
     return [0,1,2].map(k=>m[b+k]*x+m[b+k+4]*y+m[b+k+8]*z+m[b+k+12])
    }
    for(const tri of lid){
     const [p,q,r]=tri.map(warp)
     const face=unit(cross(sub(q,p),sub(r,p))),normal=point(tri[0],3)
     const n=[0,1,2].map(k=>m[b+k]*normal[0]+m[b+k+4]*normal[1]+m[b+k+8]*normal[2])
     assert(dot(face,n)>.90)
     report.drawn++
    }
   }
  }
 }
}
assert(globalDot>.90&&globalArea>0)
Object.assign(report,{globalDot,globalAreaMM2:globalArea})
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2))
else console.log({...report,levels:report.levels.map(({ends,...s})=>s)})
