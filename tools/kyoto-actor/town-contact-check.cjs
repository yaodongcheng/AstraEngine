// Compare the optional contact pass to the same actor and prop streams.
// Check the material points in world space, including hand-mounted props.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gunzipSync,gzipSync}=require('node:zlib'),{createHash}=require('node:crypto')
const {createPoseWriter,samplePose}=require('../../src/animation.js')
const rig=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
const [rev,capture]=process.argv.slice(2)
assert.match(rev,/^r\d+[a-z]?$/)
const root=path.resolve(__dirname,'../../ResourceLibrary/characters/studies/kyoto-cast-local',rev)
const page=fs.readFileSync(path.join(root,'京之町.html'))
const report=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')))
assert.equal(createHash('sha256').update(page).digest('hex'),report.html)
const {library,props,meshes}=JSON.parse(page.toString().split('const people=await actorRenderer(')[1].split(',anim)')[0])
const hand=meshes.find(m=>m.part===3)
assert(library.contacts&&!library.strike&&!library.rice&&!hand.grips)
const read=(x,T=Float32Array)=>new T(Uint8Array.from(gunzipSync(Buffer.from(x,'base64'))).buffer)
const zip=x=>gzipSync(x).toString('base64')
const pack=require('./town-library.cjs')(rig)
assert.deepEqual(pack.manifest,library.manifest)
assert.deepEqual(read(pack.data),read(library.data))
const pristine=require('./town-props.cjs')(rig,pack.manifest,zip,!!report.crowd)
assert.equal(pristine.length,props.length)
const raw=read(library.data),stride=rig.rest.length
const writer=createPoseWriter(rig.parents,rig.bind),pose=rig.rest.slice()
const A=new Float32Array(rig.bind.length),B=A.slice()
const seen=capture&&JSON.parse(fs.readFileSync(capture))
const obj=props.map((p,i)=>{
 const src=pristine[i]
 for(const k of ['id','labels','count','j','w','i'])assert.deepEqual(p[k],src[k])
 return {labels:p.labels,before:read(src.v),after:read(p.v),bones:read(p.j,Uint8Array),weights:read(p.w),width:p.width}
})
const records=[]
let off=0,captured=0,gpuError=0
for(const clip of library.manifest.clips){
 const {frames,name,hash}=clip
 const keys=raw.subarray(off,off+frames*stride),fit=library.contacts[hash],mapped=keys.slice()
 off+=keys.length
 if(fit){
  const {joints,values}=fit
  assert.equal(new Set(joints).size,joints.length)
  assert.equal(values.length,joints.length*frames*4)
  for(const [i,j] of joints.entries()){
   assert(/^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/.test(rig.names[j]))
   for(let f=0;f<frames;f++){
    const k=(f*joints.length+i)*4,q=values.slice(k,k+4)
    assert(Math.abs(Math.hypot(...q)-1)<1e-5)
    mapped.set(q,f*stride+7*j+3)
   }
  }
 }
 if(seen){
  const [label,at,draws,actual,errors]=seen[name]
  assert(label===name&&draws>0&&at>0&&at<frames-1&&!errors.length)
  samplePose(pose,mapped,frames,at)
  writer.write(B,0,pose)
  assert.equal(B.length,actual.length)
  for(let i=0;i<B.length;i++)gpuError=Math.max(gpuError,Math.abs(actual[i]-B[i]))
  captured++
 }
 if(!fit)continue
 const targets=obj.filter(p=>p.labels.includes(name))
 let worst=0,half=0
 for(let f=0;f<=frames-1;f+=.5){
  samplePose(pose,keys,frames,f);writer.write(A,0,pose)
  samplePose(pose,mapped,frames,f);writer.write(B,0,pose)
  for(const {before,after,bones,weights,width} of targets){
   for(let i=0;i<before.length/12;i++){
    const a=i*12,k=i*width,b=bones[k]*16
    assert.equal(weights[k],1)
    let d2=0
    for(let l=b;l<b+3;l++){
     const x=A[l]*before[a]+A[l+4]*before[a+1]+A[l+8]*before[a+2]+A[l+12]
     const y=B[l]*after[a]+B[l+4]*after[a+1]+B[l+8]*after[a+2]+B[l+12]
     d2+=(x-y)**2
    }
    if(f%1)half=Math.max(half,d2)
    else worst=Math.max(worst,d2)
   }
  }
 }
 records.push({name,frames,hands:fit.info.length,keysMM:Math.sqrt(worst)*1000,midMM:Math.sqrt(half)*1000})
}
assert.equal(off,raw.length)
assert(records.length&&records.length===Object.keys(library.contacts).length)
assert(!seen||captured===49&&gpuError<1e-5)
console.table(records)
console.log({captured,gpuError})
assert(records.every(r=>r.keysMM<.1&&r.midMM<.1))
if(process.argv.includes('--audit')){
 const audit=file=>JSON.parse(fs.readFileSync(path.join(root,'review',file+'.json'),'utf8').replace(/^\uFEFF/,''))
 const raw=audit('raw'),fitted=audit('hands')
 assert.equal(raw.mode,'unfitted')
 assert.equal(fitted.mode,'contacts')
 for(const data of [raw,fitted]){
  assert.equal(data.html,report.html)
  assert.equal(data.rows.length,49)
  assert.equal(data.rows.reduce((n,r)=>n+r.samples,0),5830)
 }
 let hands=0,samples=0,hits=0
 for(const [i,clip] of library.manifest.clips.entries()){
  const a=raw.rows[i],b=fitted.rows[i],fit=library.contacts[clip.hash]
  assert.equal(a.name,clip.name)
  assert.equal(b.name,clip.name)
  if(!fit){assert.deepEqual(a,b);continue}
  assert.equal(b.hits.hands.hits,0)
  for(const k of ['left_digits','right_digits']){
   assert.equal(b.digitHits[k].checked,clip.frames)
   assert.equal(b.digitHits[k].hits,0)
  }
  for(const contact of fit.info){
   const side=contact.hand.slice(-1),key=contact.item+'_'+side
   hands++;samples+=clip.frames;hits+=a.hits[key].hits
   assert.deepEqual(b.hits[key],{checked:clip.frames,hits:0},clip.name+' '+key)
   assert(b.values['near_'+key].min>=5,clip.name+' sparse contact '+side)
   assert(b.values['surface_bend_'+side].max<60,clip.name+' wrist '+side)
  }
 }
 console.log('Stable contacts', {hands,samples,hitsBefore:hits,clips:records.length})
 assert(hands>=17&&records.length>=11)
}
// Replace all labels and lookup keys, including prop IDs. They must only
// link records to geometry, never select the solution or its parameters.
const aliases=new Map(pack.manifest.clips.map((c,i)=>[c.name,'motion'+i]))
for(const [i,c] of pack.manifest.clips.entries()){
 c.name=aliases.get(c.name);c.hash='key'+i;c.aliases=[];c.items=[]
}
for(const [i,p] of pristine.entries()){
 p.id='item'+i;p.labels=p.labels.map(s=>aliases.get(s))
}
const blind=require('./town-contact.cjs').bake(rig,{library:pack,props:pristine,meshes:[hand]},report.gripProfiles)
for(const [i,c] of library.manifest.clips.entries()){
 const x=blind['key'+i],y=library.contacts[c.hash]
 assert.deepEqual(x?.joints,y?.joints)
 assert.deepEqual(x?.values,y?.values)
}
for(const [i,p] of props.entries())assert.deepEqual(read(pristine[i].v),read(p.v))
console.log('Anonymous replay matched all 49 clips and all prop vertices')
