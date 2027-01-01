// Local interoperability calibration. Keep reference files, art and motion out of packages.
const {audit}=require('./ue4-audit.cjs')
const {cityRigOrder}=require('../kyoto-living/rig-order.js')
const {humanoid}=require('./humanoid.js')
const {manifest}=require('./bind.cjs')
const {importBatch}=require('../kyoto-living/motion-retarget.cjs')
const {createPoseWriter}=require('@astra/engine/animation')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')

function calibration(folder=process.env.ASTRA_UE4_MESH||'D:/UNREAL/UE_4.26/Templates/TemplateResources/High/Mannequin/Content/Character/Mesh'){
 const h=cityRigOrder(humanoid()).human
 const {n,index,parents,rest,bind}=h
 const fk=createPoseWriter(parents,bind)
 const skin=new Float32Array(n*16)
 audit(folder,null,bones=>{
  // Detect the forward direction from both feet and lateral axis from hands.
  for(const basis of [[2,1,3],[-1,2,3],[1,-2,3],[-2,-1,3]]){
   const axes=basis.map(v=>Math.abs(v)-1)
   const sign=basis.map(Math.sign)
   bones.forEach((b,i)=>{
    for(let k=0;k<3;k++){
     rest[7*i+k]=sign[k]*b.translation[axes[k]]*.01
     rest[7*i+3+k]=-sign[k]*b.rotation[axes[k]]
    }
    rest[7*i+6]=b.rotation[3]
   })
   fk.write(skin,0,rest)
   const at=name=>fk.matrices[index[name]]
   if(at('hand_r')[12]-at('hand_l')[12]>.4&&['l','r'].every(s=>at('ball_'+s)[13]-at('foot_'+s)[13]>.04)){
    h.ueBasis=basis
    break
   }
  }
  assert(h.ueBasis,'Unrecognized coordinate convention')
  for(let i=0;i<n;i++){
   const m=fk.matrices[i],p=i*16
   for(let k=0;k<3;k++){
    const j=k*4
    for(let c=0;c<3;c++)bind[p+c*4+k]=m[j+c]
    bind[p+12+k]=-m[j]*m[12]-m[j+1]*m[13]-m[j+2]*m[14]
   }
  }
  return h
 })
 h.hash=manifest(h).hash
 importBatch(h,h.hash)
 return h
}
function resource(h){
 const src=fs.readFileSync(path.join(__dirname,'human-motion.js'),'utf8').replaceAll('\r','')
 const {names,parents,hash}=h
 // Only the functional inverse calibration in Astra coordinates is needed for playback.
 const data=JSON.stringify({names,parents,hash,bind:Buffer.from(h.bind.buffer).toString('base64')})
 return src+'\nexport const humanCalibration='+data+'\n'
}
if(require.main===module){
 const h=calibration()
 console.log(h.hash,h.ueBasis)
 if(process.argv[2])fs.writeFileSync(process.argv[2],resource(h),{flag:'wx'})
}
module.exports={calibration,resource}
