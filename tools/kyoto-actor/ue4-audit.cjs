// Read-only metadata comparison for the UE4.26 uncooked template. No pose,
// mesh or skeleton data is exported. Refuse ambiguous or different formats.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {humanoid}=require('./humanoid.js')

function readReference(bytes){
 const int=i=>bytes.readInt32LE(i)
 assert(bytes.readUInt32LE(0)===0x9e2a83c1&&int(4)===-7&&[520,521].includes(int(12)),'Expected a UE4.26 editor package')
 const summary=24+20*int(20)
 const fields=summary+8+int(summary+4)
 const count=int(fields+4),names=[]
 let off=int(fields+8)
 assert(count>0&&count<65536&&off>fields,'Invalid name table')
 for(let i=0;i<count;i++){
  const size=int(off),wide=size<0,end=off+4+Math.abs(size)*(wide?2:1)
  assert(size&&end+4<=bytes.length,'Invalid name length')
  names.push(bytes.toString(wide?'utf16le':'utf8',off+4,end-(wide?2:1)))
  off=end+4
 }
 // Uncooked FMeshBoneInfo has an export name as well as a serialized FName.
 const root=Buffer.from('ffffffff05000000726f6f7400','hex')
 const start=bytes.indexOf(root,off)
 assert(start>=off+12&&bytes.indexOf(root,start+1)===-1,'Missing or ambiguous reference skeleton')
 const n=int(start-12),bones=[]
 assert(n>0&&n<=count,'Invalid bone count')
 off=start-8
 for(let j=0;j<n;j++){
  const name=names[int(off)],p=int(off+8),len=int(off+12)
  assert(name&&int(off+4)===0&&len===name.length+1&&
   bytes.toString('utf8',off+16,off+16+len)===name+'\0','Inconsistent bone name')
  assert(p<j&&p>=(j?0:-1)&&(!j?name==='root':true),'Invalid parent order')
  bones.push({name,parent:bones[p]?.name})
  off+=16+len
 }
 assert(new Set(bones.map(b=>b.name)).size===n&&int(off)===n,'Reference track count')
 off+=4
 for(const b of bones){
  const t=Array.from({length:10},(_,k)=>bytes.readFloatLE(off+4*k))
  off+=40
  b.rotation=t.slice(0,4)
  b.translation=t.slice(4,7)
  b.length=Math.hypot(...b.translation)*.01
  assert(t.every(Number.isFinite)&&Math.abs(Math.hypot(...b.rotation)-1)<1e-5&&
   t.slice(7).every(s=>Math.abs(s-1)<1e-5),'Unsupported reference transform')
 }
 assert(int(off)===n,'Reference index count')
 const indices=new Set()
 for(let i=0;i<n;i++){
  const k=off+4+12*i,j=int(k+8)
  assert(int(k+4)===0&&bones[j]&&bones[j].name===names[int(k)]&&!indices.has(j),'Invalid bone index map')
  indices.add(j)
 }
 return {bones,poseHash:createHash('sha256').update(bytes.subarray(off-40*n,off)).digest('hex')}
}

function compare(a,b){
 const lookup=new Map(b.map((v,i)=>[v.name,{...v,i}]))
 const result={missing:[],extra:b.filter(v=>!a.some(w=>w.name===v.name)).map(v=>v.name),
  parentMismatch:[],differentIndex:0,lengthDeltaOver1mm:0}
 a.forEach((v,i)=>{
  const next=lookup.get(v.name)
  if(!next){result.missing.push(v.name);return}
  if(next.parent!==v.parent)result.parentMismatch.push(v.name)
  if(next.i!==i)result.differentIndex++
  if(Math.abs(next.length-v.length)>.001)result.lengthDeltaOver1mm++
 })
 return result
}

// Optional independent check of a supplied target. Compare in place and
// return only its validated fingerprint. Never write template transforms.
function checkTarget(bones,target,basis){
 assert.deepEqual(basis.map(Math.abs).sort(),[1,2,3],'Declare UE local axes in destination XYZ order')
 const axes=basis.map(x=>Math.abs(x)-1),sign=basis.map(Math.sign)
 const det=sign[0]*sign[1]*sign[2]*((axes[1]+3-axes[0])%3===1?1:-1)
 assert.equal(target.names.length,bones.length,'Target bone count')
 for(const [j,b] of bones.entries()){
  assert(target.names[j]===b.name&&target.names[target.parents[j]]===b.parent,'Template bone order or hierarchy at '+j)
  const t=j*7,q=target.rest
  const dot=axes.reduce((sum,k,d)=>sum+det*sign[d]*b.rotation[k]*q[t+3+d],b.rotation[3]*q[t+6])
  const direction=dot<0?-1:1
  assert(Math.abs(q[t+6]-direction*b.rotation[3])<1e-5,'Reference rotation at '+b.name)
  for(const [d,k] of axes.entries()){
   assert(Math.abs(q[t+d]-sign[d]*b.translation[k]*.01)<1e-5,'Reference translation at '+b.name)
   assert(Math.abs(q[t+3+d]-direction*det*sign[d]*b.rotation[k])<1e-5,'Reference axis at '+b.name)
  }
 }
}

function audit(folder,file,calibrate){
 const files=['UE4_Mannequin_Skeleton','SK_Mannequin','SK_Mannequin_Female']
 const results=files.map(name=>{
  const bytes=fs.readFileSync(path.join(folder,name+'.uasset'))
  const {bones,poseHash}=readReference(bytes)
  return {name,bones,poseHash,sha256:createHash('sha256').update(bytes).digest('hex')}
 })
 const reference=results[0],h=humanoid()
 if(calibrate){
  assert.equal(reference.sha256,'b4011542c4c068b62f1367ca55066cf63d226bac7754da032dc5c47aaa1f0259')
  // In-process coordinate calibration only. Never serialize the template.
  const target=calibrate(reference.bones)
  checkTarget(reference.bones,target,target.ueBasis)
 }
 const {cityRigOrder}=require('../kyoto-living/rig-order.js')
 const layout=rig=>rig.names.map((name,i)=>({name,parent:rig.names[rig.parents[i]],length:Math.hypot(...rig.rest.subarray(i*7,i*7+3))}))
 const report={templates:results.map(({name,bones,sha256,poseHash})=>({
  name,sha256,count:bones.length,nonIdentityLocalRotations:bones.filter(b=>Math.hypot(...b.rotation.slice(0,3))>1e-5).length,
  ...compare(reference.bones,bones),samePoseBytes:poseHash===reference.poseHash
 })),kyoto:compare(reference.bones,layout(h)),cityOrder:compare(reference.bones,layout(cityRigOrder(h).human))}
 if(file){
  const {manifest}=require('./bind.cjs')
  const {importBatch}=require('../kyoto-living/motion-retarget.cjs')
  const target=JSON.parse(fs.readFileSync(file,'utf8'))
  checkTarget(reference.bones,target,target.ueBasis)
  report.targetHash=manifest({...target,bind:Float32Array.from(target.bind)}).hash
  importBatch(target,report.targetHash)
 }
 return report
}
if(require.main===module)console.log(JSON.stringify(audit(process.argv[2],process.argv[3]),null,2))
module.exports={audit,compare,checkTarget}
