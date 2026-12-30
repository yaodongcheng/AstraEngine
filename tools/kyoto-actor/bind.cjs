const assert=require('node:assert/strict')
const {skeleton}=require('../resource-kit/motion.js')
const {sha256}=require('../resource-kit/index.js')
const {humanoid}=require('./humanoid.js')
function manifest(rig){
 const {names,parents,bind,forward}=rig
 const {hash,...meta}=skeleton(rig)
 return {...meta,forward,names,parents,bind:Array.from(bind),hash:sha256(JSON.stringify([hash,names,forward]))}
}
function verify(source,target=humanoid()){
 const expected=manifest(target)
 assert.deepEqual(source,expected,'Human bind, names, order, axes or unit mismatch. Retarget before loading.')
}
const sourceNames=['pelvis','spine_01','head','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r',
 'upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r']
function link(buf,stride,rig,pieces=[]){
 const data=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
 const used=new Set(),index=rig.index
 for(let k=0;k<data.length;k+=stride){
  for(const j of [k+9,k+10]){
   const name=sourceNames[data[j]]
   assert(name&&Number.isInteger(index[name]),'Unmapped joint')
   data[j]=index[name]
  }
  assert(data[k+11]>=0&&data[k+11]<=1)
  if(stride===18&&data[k+9]===index.spine_01)data[k+9]=index.spine_03
 }
 let digit=0
 for(const {name,base,count} of pieces){
  if(name==='Sleeve'){
   for(let i=0;i<count;i++){
    const k=(base+i)*stride,z=data[k+2]
    if(z<1.24)continue
    data[k+10]=data[k+9];data[k+9]=index.spine_03
    data[k+11]=Math.min(1,Math.max(0,(1.375-z)/.115))
   }
  }
  if(name==='Kosode'||name==='Collar'){
   for(let i=0;i<count;i++){
    const k=(base+i)*stride,z=data[k+2]
    if(z<1.14)continue
    data[k+9]=index.spine_01;data[k+10]=index.spine_03
    data[k+11]=Math.min(1,(z-1.14)/.18)
   }
  }
  if(!['Thumb','Finger','Waraji','Sole','Tabi'].includes(name))continue
  const side=data[base*stride]<0?'_l':'_r'
  const finger=name==='Thumb'?'thumb':name==='Finger'?['pinky','ring','middle','index'][digit++%4]:null
  for(let i=0;i<count;i++){
   const k=(base+i)*stride
   if(finger){
    const t=data[k+7]
    const chain=['hand',finger+'_01',finger+'_02',finger+'_03']
    const q=Math.min(3,Math.max(0,t*4.1-.18)),j=Math.min(2,Math.floor(q))
    data[k+9]=index[chain[j]+side];data[k+10]=index[chain[j+1]+side];data[k+11]=q-j
   }else{
    data[k+9]=index['foot'+side];data[k+10]=index['ball'+side]
    data[k+11]=Math.min(1,Math.max(0,(data[k+1]-.101)/.06))
   }
  }
 }
 for(let k=0;k<data.length;k+=stride){
  if(data[k+11]<1)used.add(rig.names[data[k+9]])
  if(data[k+11]>0)used.add(rig.names[data[k+10]])
 }
 return [...used]
}
module.exports={manifest,verify,link}
