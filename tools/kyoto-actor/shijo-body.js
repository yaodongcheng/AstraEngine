// Retarget an already sampled skin palette with translation-only rest joints.
// Global rotations stay untouched. Each child uses its own bind, even when
// sharing a motion clip, instance buffer and bone order with the adults.
export function bodyPalette(human,centres){
 const {n,parents,bind,index}=human
 const delta=new Float32Array(3*n),offset=new Float32Array(3*n)
 for(const [name,xyz] of Object.entries(centres)){
  const i=index[name]
  if(!(i>0&&i<n&&parents[i]<i&&xyz.length===3&&xyz.every(Number.isFinite)))throw Error('Invalid body joint '+name)
  for(let k=0;k<3;k++)delta[3*i+k]=xyz[k]+bind[16*i+12+k]
 }
 for(let i=1;i<n;i++){
  if(parents[i]<0||parents[i]>=i)throw Error('Expected parent-first rig')
  for(let k=0;k<12;k++)if(Math.abs(bind[16*i+k]-(k%5===0?1:0))>1e-5)throw Error('Non-translation rest transform')
 }
 // For a bind centre change d, skin translation changes by the parent's
 // correction plus (Rparent - Rjoint) d. Each palette is frame-local.
 const adapt=pose=>{
  for(let i=1;i<n;i++){
   const j=3*i,p=parents[i],a=p*16,b=i*16
   for(let k=0;k<3;k++){
    const v=offset[p*3+k]+(pose[a+k]-pose[b+k])*delta[j]+
     (pose[a+4+k]-pose[b+4+k])*delta[j+1]+(pose[a+8+k]-pose[b+8+k])*delta[j+2]
    offset[j+k]=v
    pose[b+12+k]+=v
   }
  }
  return pose
 }
 const leg=bind[16*index.foot_l+14]-bind[16*index.thigh_l+14]
 if(centres.thigh_l&&centres.foot_l)adapt.stride=(centres.thigh_l[2]-centres.foot_l[2])/leg
 adapt.head=centres.head
 adapt.centres=centres
 return adapt
}
