// Validate the retargeted arm separately from the unmodified GLB channels.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gunzipSync}=require('node:zlib')
const {samplePose,createPoseWriter}=require('../../src/animation.js')
const rig=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
const [rev,capture]=process.argv.slice(2)
assert.match(rev,/^r\d+[a-z]?$/)
const file=path.resolve(__dirname,'../../ResourceLibrary/characters/studies/kyoto-cast-local',rev,'京之町.html')
const page=fs.readFileSync(file,'utf8')
const {library,props}=JSON.parse(page.split('const people=await actorRenderer(')[1].split(',anim)')[0])
const decode=s=>new Float32Array(Uint8Array.from(gunzipSync(Buffer.from(s,'base64'))).buffer)
const raw=decode(library.data),tool=decode(props.find(p=>p.id==='hammer').v)
const arm=['upperarm_r','lowerarm_r','hand_r'].map(k=>rig.index[k])
const writer=createPoseWriter(rig.parents,rig.bind),pose=rig.rest.slice()
const seen=capture&&JSON.parse(fs.readFileSync(capture))
const palette=new Float32Array(rig.bind.length),orig=palette.slice()
const iron=[]
for(let i=0;i<tool.length;i+=12)if(tool[i+11]===34)iron.push(tool.slice(i,i+3))
assert.equal(iron.length,24)
const at=(p,v)=>[0,1,2].map(i=>{
 const k=16*rig.index.hand_r+i
 return 1000*(p[k]*v[0]+p[k+4]*v[1]+p[k+8]*v[2]+p[k+12])
})
let offset=0,maxError=0,contact=0
for(const c of library.manifest.clips){
 const source=raw.subarray(offset,offset+c.frames*pose.length)
 offset+=source.length
 const mapped=source.slice()
 if(c.name==='称米'&&library.rice){
  const joints=['upperarm_l','lowerarm_l','hand_l'].map(k=>rig.index[k]).concat(arm)
  const masu=props.find(p=>p.id==='masu')
  assert.deepEqual(masu.labels,['称米'])
  assert.equal(c.frames,121)
  assert.equal(library.rice.length,c.frames*24)
  const v=decode(masu.v)
  let worst=0
  for(let i=0;i<c.frames;i++){
   const first=i*pose.length
   for(const [k,joint] of joints.entries()){
    const p=i*24+k*4,q=library.rice.slice(p,p+4)
    assert(Math.abs(Math.hypot(...q)-1)<1e-6)
    mapped.set(q,first+joint*7+3)
   }
   writer.write(orig,0,source.subarray(first,first+pose.length))
   writer.write(palette,0,mapped.subarray(first,first+pose.length))
   const base=Array.from({length:24},(_,i)=>at(palette,v.subarray(i*12,i*12+3)))
   const center=[0,1,2].map(k=>base.reduce((n,a)=>n+a[k],0)/base.length)
   const target=at(orig,[.220,.106,.729])
   worst=Math.max(worst,Math.hypot(...center.map((x,i)=>x-target[i])))
  }
  assert(worst<.1)
  console.log('Rice measure, max trajectory error in mm',worst)
 }
 if(c.name==='锻打'){
  assert.equal(c.frames,105)
  assert.equal(library.strike.length,c.frames*12)
  const centers=[],targets=[]
  for(let f=0;f<c.frames;f++){
   const j=f*pose.length
   for(const [k,bone] of arm.entries()){
    const p=f*12+k*4,q=library.strike.slice(p,p+4)
    assert(Math.abs(Math.hypot(...q)-1)<1e-6)
    mapped.set(q,j+bone*7+3)
   }
   writer.write(orig,0,source.subarray(j,j+pose.length))
   writer.write(palette,0,mapped.subarray(j,j+pose.length))
   const points=iron.map(v=>at(palette,v))
   const low=Math.min(...points.map(p=>p[2]))
   assert(low>=963,'iron passes through the anvil')
   centers.push([0,1,2].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length))
   targets.push(at(orig,[.264,.110,.528]))
   if(f)assert(Math.hypot(...centers[f].map((v,i)=>v-centers[f-1][i]))<140)
  }
  for(const start of [0,52]){
   const lowest=a=>a.slice(start,start+53).reduce((m,p,i)=>p[2]<a[m][2]?i+start:m,start)
   const f=lowest(targets)
   assert.equal(lowest(centers),f)
   const error=Math.hypot(...centers[f].map((v,i)=>v-targets[f][i]))
   assert(error<.1)
   console.log('Impact',f,'time',c.duration*f/104,'head error mm',error)
   contact++
  }
 }
 if(seen){
  const [name,f,draws,actual,errors]=seen[c.name]
  assert(name===c.name&&draws>0&&f>0&&f<c.frames-1&&!errors.length)
  samplePose(pose,mapped,c.frames,f)
  writer.write(palette,0,pose)
  assert.equal(actual.length,palette.length)
  for(let i=0;i<actual.length;i++)maxError=Math.max(maxError,Math.abs(actual[i]-palette[i]))
 }
}
assert.equal(contact,2)
assert.equal(offset,raw.length)
assert(maxError<1e-5)
console.log({captures:seen?Object.keys(seen).length:0,maxError})
