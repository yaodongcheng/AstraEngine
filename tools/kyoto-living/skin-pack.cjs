const {manifest}=require('../kyoto-actor/bind.cjs')
const {cityBoneNames}=require('./rig-order.js')

// Already rebound city primitives only. No guessing missing helper joints or
// folding facial weights into the head. Source slots may be in any order.
function skinStream(rig,source,expectedHash){
 const {hash,jointNames,sets}=source
 if(!expectedHash||expectedHash!==hash||manifest(rig).hash!==expectedHash)throw Error('Different character binding')
 if(rig.n!==68||cityBoneNames().some((name,i)=>rig.names[i]!==name)||new Set(jointNames).size!==jointNames.length)throw Error('Invalid city joint table')
 const map=jointNames.map(name=>{
  const j=rig.index[name]
  if(!Number.isInteger(j)||j<0||j>=rig.n||rig.names[j]!==name)throw Error('Unmapped city joint '+name)
  return j
 })
 if(!sets.length||sets.length>2)throw Error('One or two sets of four weights required')
 const size=sets[0].joints.length
 if(!size||size%4||sets.some(s=>s.joints.length!==size||s.weights.length!==size))throw Error('Invalid skin lengths')
 const count=size/4,joints=new Uint8Array(count*8),weights=new Float32Array(count*8)
 let over4=0
 for(let i=0;i<count;i++){
  let used=0,sum=0
  for(const set of sets)for(let k=4*i;k<4*i+4;k++){
   const j=set.joints[k],w=set.weights[k]
   if(!Number.isInteger(j)||j<0||j>=map.length||!Number.isFinite(w)||w<0)throw Error('Invalid influence at '+i)
   if(!w)continue
   let p=0
   while(p<used&&joints[8*i+p]!==map[j])p++
   if(p===used)used++
   joints[8*i+p]=map[j]
   weights[8*i+p]+=w
   sum+=w
  }
  if(Math.abs(sum-1)>.001)throw Error('Invalid weight sum at '+i)
  for(let p=0;p<used;p++)weights[8*i+p]/=sum
  if(used>4)over4++
 }
 if(over4)return {count,over4,width:8,joints,weights}
 for(let i=1;i<count;i++){
  joints.copyWithin(i*4,i*8,i*8+4)
  weights.copyWithin(i*4,i*8,i*8+4)
 }
 return {count,over4,width:4,joints:joints.slice(0,size),weights:weights.slice(0,size)}
}
module.exports={skinStream}
