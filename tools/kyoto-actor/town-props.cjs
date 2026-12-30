// Share the existing street equipment. Only pack the selected fixtures;
// their vertex slots already refer to the city-order GLB helper joints.
const {wardrobe}=require('../kyoto-living/wardrobe.js')
const {tailor}=require('../kyoto-life/tailor.js')
const {shojiLeaf}=require('../kyoto-living/shutters.js')
module.exports=function props(rig,manifest,zip,crowd=false){
 const {parts}=wardrobe(rig,true,true,true,true,true,true)
 const extra={'诵念':['juzu'],'撑伞':['parasol'],'侧卧':['bedding'],'推车':['cart'],
  '开门':['panel','door'],'关门':['panel','door']}
 const selected=new Map()
 for(const clip of manifest.clips)for(const id of [...clip.items,...extra[clip.name]||[]]){
  if(!selected.has(id))selected.set(id,[])
  selected.get(id).push(clip.name)
 }
 if(crowd)for(const id of ['suge','sandogasa','tenugui'])selected.set(id,[])
 return [...selected].map(([id,labels])=>{
  const cart=id==='cart',door=id==='panel'||id==='door'
  const {v,i}=cart?tailor(0,'cart'):door?shojiLeaf(id==='panel'):parts.find(x=>x.id===id)
  const stride=cart?12:18,count=v.length/stride
  const out=new Float32Array(count*12),joints=new Uint8Array(count*4),weights=new Float32Array(count*4)
  for(let k=0;k<count;k++){
   const s=k*stride,o=k*12
   out.set(v.subarray(s,s+8),o)
   const material=v[s+8]
   out.set(cart?(material===21?[.31,.23,.16]:[.52,.36,.21]):v.subarray(s+12,s+15),o+8)
   out[o+11]=material
   if(door){
    out[o]=(-1.055-v[s])*.84;out[o+1]=(-3.825-v[s+1])*.84;out[o+2]*=.84
    out[o+3]*=-1;out[o+4]*=-1
   }
   if(!cart&&!door){
    joints.set([v[s+9],v[s+10]],4*k)
    weights.set([1-v[s+11],v[s+11]],4*k)
   }else weights[4*k]=1
  }
  return {id,labels,count,part:12,width:4,v:zip(out),i:zip(new Uint16Array(i)),j:zip(joints),w:zip(weights)}
 })
}
