// Pinned, in-place Town 68 asset. Copy the authored keys, including the
// final sample and the independent prop sockets, into Astra's city order.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto'),{gzipSync}=require('node:zlib')
const sha=b=>createHash('sha256').update(b).digest('hex')

module.exports=function townLibrary(rig){
 const folder=path.resolve(__dirname,'../../ResourceLibrary/animation/jp-sengoku/packages/general-1.1.4/additional/town-1.0.0')
 const raw=fs.readFileSync(path.join(folder,'市井动作.glb'))
 const table=fs.readFileSync(path.join(folder,'动作表.json'))
 assert.equal(sha(raw),'e52ada03f6147639483f5255560745be2fc183cc5bee12143e0449673022bf06')
 assert.equal(sha(table),'f7816a60b7abe8a1970f8757517e066a3229e34efe9c1a5ef5142c0c43cab154')
 const size=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+size))
 const {clips,bones,unit,up,forward,root}=JSON.parse(table)
 assert.deepEqual([bones,unit,up,forward,root,clips.length],[68,'m','Y','-Z','in-place',49])
 const map=new Map(doc.skins[0].joints.map(i=>[i,rig.index[doc.nodes[i].name]]))
 assert.deepEqual([...map.values()].sort((a,b)=>a-b),Array.from({length:68},(_,i)=>i))
 for(const [i,j] of map){
  const node=doc.nodes[i],parent=doc.nodes.findIndex(n=>n.children?.includes(i))
  assert.equal(map.get(parent)??-1,rig.parents[j])
  const [x,y,z]=node.translation
  assert(!node.rotation&&!node.scale&&!node.matrix)
  assert([x,-z,y].every((v,k)=>Math.abs(rig.rest[7*j+k]-v)<1e-6))
 }
 const blocks=[]
 for(const clip of clips){
  const {frames,duration}=clip
  const anim=doc.animations.find(a=>a.name===clip.name)
  assert(anim?.channels.length)
  const data=new Float32Array(frames*rig.n*7)
  for(let i=0;i<frames;i++)data.set(rig.rest,i*rig.n*7)
  function read(index,width){
   const a=doc.accessors[index],v=doc.bufferViews[a.bufferView]
   assert(a.componentType===5126&&a.count===frames&&!v.byteStride&&!a.sparse)
   assert.equal(a.type,width===1?'SCALAR':'VEC'+width)
   return new Float32Array(raw.buffer,raw.byteOffset+28+size+(v.byteOffset||0)+(a.byteOffset||0),frames*width)
  }
  for(const {target,sampler} of anim.channels){
   const s=anim.samplers[sampler],j=map.get(target.node),rot=target.path==='rotation'
   assert(Number.isInteger(j)&&s.interpolation==='LINEAR'&&(rot||target.path==='translation'))
   const width=rot?4:3,v=read(s.output,width),times=read(s.input,1)
   for(let i=0;i<frames;i++){
    assert(Math.abs(times[i]-i*duration/(frames-1))<1e-6)
    const k=i*width,d=(i*rig.n+j)*7+(rot?3:0)
    data[d]=v[k];data[d+1]=-v[k+2];data[d+2]=v[k+1]
    if(rot)data[d+3]=v[k+3]
   }
  }
  assert(data.every(Number.isFinite))
  const block=Buffer.from(data.buffer)
  clip.hash=sha(block)
  blocks.push(block)
 }
 const bytes=Buffer.concat(blocks)
 const manifest={source:'town-1.0.0/市井动作.glb',sourceHash:sha(raw),tableHash:sha(table),hash:sha(bytes),clips}
 return {manifest,data:gzipSync(bytes).toString('base64')}
}
