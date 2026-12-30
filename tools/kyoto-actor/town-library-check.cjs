// Independent readback of the offline actor and optional browser captures.
// A capture maps the selector label to [clip, frame, draw count, palette, errors].
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gunzipSync}=require('node:zlib')
const anim=require('../../src/animation.js')
const human=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
const root=path.resolve(__dirname,'../../ResourceLibrary')
const [revision,capture]=process.argv.slice(2)
assert.match(revision,/^r\d+[a-z]?$/)
const html=fs.readFileSync(path.join(root,'characters/studies/kyoto-cast-local',revision,'京之町.html'),'utf8')
const {library}=JSON.parse(html.split('const people=await actorRenderer(')[1].split(',anim)')[0])
const raw=gunzipSync(Buffer.from(library.data,'base64'))
const source=fs.readFileSync(path.join(root,'animation/jp-sengoku/packages/town-1.0.0/市井动作.glb'))
const n=source.readUInt32LE(12),doc=JSON.parse(source.subarray(20,20+n))
const seen=capture&&JSON.parse(fs.readFileSync(capture))
const writer=anim.createPoseWriter(human.parents,human.bind)
const pose=human.rest.slice(),palette=new Float32Array(human.bind.length)
let offset=0,frames=0,channels=0,maxError=0
for(const clip of library.manifest.clips){
 const take=doc.animations.find(a=>a.name===clip.name)
 const data=new Float32Array(raw.buffer,raw.byteOffset+offset,clip.frames*pose.length)
 offset+=data.byteLength
 frames+=clip.frames
 for(const {target,sampler} of take.channels){
  const name=doc.nodes[target.node].name,joint=human.names.indexOf(name)
  const acc=doc.accessors[take.samplers[sampler].output],view=doc.bufferViews[acc.bufferView]
  const start=n+28+view.byteOffset+(acc.byteOffset||0)
  const rotation=target.path==='rotation',width=rotation?4:3
  assert(joint>=0&&acc.count===clip.frames)
  channels++
  for(let i=0;i<acc.count;i++){
   const p=i*pose.length+joint*7+(rotation?3:0)
   const v=k=>source.readFloatLE(start+4*(i*width+k))
   assert(data[p]===v(0)&&data[p+2]===v(1)&&data[p+1]===-v(2)&&(!rotation||data[p+3]===v(3)),clip.name+'/'+name)
  }
 }
 if(seen){
  const [name,frame,draws,actual,errors]=seen[clip.name]
  assert(name===clip.name&&draws>0&&frame>0&&frame<clip.frames-1&&!errors.length)
  anim.samplePose(pose,data,clip.frames,frame)
  writer.write(palette,0,pose)
  assert.equal(actual.length,palette.length)
  for(let k=0;k<palette.length;k++){
   assert(Number.isFinite(actual[k]))
   maxError=Math.max(maxError,Math.abs(actual[k]-palette[k]))
  }
 }
}
assert.equal(offset,raw.length)
assert.equal(library.manifest.clips.length,49)
assert(maxError<1e-5)
console.log({frames,channels,clips:49,captured:seen?Object.keys(seen).length:0,maxError})
