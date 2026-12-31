// Centimetre-scale occlusion in the neutral pose. Keep the head, each
// removable garment and each body separate so changing outfits leaves no ghost.
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {gunzipSync,gzipSync}=require('node:zlib')
const view=(x,T)=>{
 const b=gunzipSync(Buffer.from(x,'base64'))
 return new T(b.buffer,b.byteOffset,b.byteLength/T.BYTES_PER_ELEMENT)
}
const directions=Array.from({length:48},(_,i)=>{
 const z=1-(2*i+1)/48,r=Math.sqrt(1-z*z)
 return [Math.cos(i*2.399963)*r,Math.sin(i*2.399963)*r,z]
})
function visibility(query,vertices,reach){
 const bytes=new Uint8Array(vertices.length/12),a=[],b=[]
 for(let j=0;j<bytes.length;j++){
  const i=12*j,x=vertices[i+3],y=vertices[i+4],z=vertices[i+5]
  const len=Math.hypot(x,y,z)
  if(len<.0001){bytes[j]=255;continue}
  for(let c=0;c<3;c++)a[c]=vertices[i+c]+vertices[i+c+3]*.0015/len
  let total=0,blocked=0
  for(const dir of directions){
   const cosine=(dir[0]*x+dir[1]*y+dir[2]*z)/len
   if(cosine<.06)continue
   for(let c=0;c<3;c++)b[c]=a[c]+dir[c]*reach
   const hit=query.cast(a,b)
   if(hit)blocked+=cosine*(1-hit.t)**2
   total+=cosine
  }
  bytes[j]=Math.round(255*(1-blocked/total))
 }
 return bytes
}
function bake(meshes){
 const groups=new Map(),result=meshes.map(()=>null)
 for(const [index,m] of meshes.entries()){
  if([2,7,8].includes(m.part))continue
  const head=[0,1,6].includes(m.part)
  const key=m.wear?.[0]===0?'headgear'+m.wear[1]:head?'head'+m.model:'surface'+index
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push({index,v:view(m.v,Float32Array),tri:view(m.i,Uint16Array)})
 }
 for(const [key,group] of groups){
  const vertices=[],indices=[]
  for(const {v,tri} of group){
   const offset=vertices.length/3
   for(let j=0;j<v.length;j+=12)vertices.push(v[j],v[j+1],v[j+2])
   for(const i of tri)indices.push(i+offset)
  }
  const query=createMeshQuery(vertices,indices)
  for(const {index,v} of group){
   const mask=visibility(query,v,key.startsWith('head')?.063:.115)
   result[index]=gzipSync(mask).toString('base64')
  }
 }
 return result
}
module.exports={visibility,bake}
