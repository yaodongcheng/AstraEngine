// Layout only. Keep the Astra bind and local axes until an independently
// validated reference and the matching mesh weights are supplied together.
export function cityBoneNames(){
 const names=['root','pelvis','spine_01','spine_02','spine_03']
 for(const side of ['l','r']){
  for(const joint of ['clavicle','upperarm','lowerarm','hand'])names.push(joint+'_'+side)
  for(const digit of ['index','middle','pinky','ring','thumb'])
   for(let i=1;i<=3;i++)names.push(digit+'_0'+i+'_'+side)
  names.push('lowerarm_twist_01_'+side,'upperarm_twist_01_'+side)
 }
 names.push('neck_01','head')
 for(const side of ['l','r'])
  for(const joint of ['thigh','calf','calf_twist_01','foot','ball','thigh_twist_01'])names.push(joint+'_'+side)
 names.push('ik_foot_root','ik_foot_l','ik_foot_r','ik_hand_root','ik_hand_gun','ik_hand_l','ik_hand_r')
 return names
}

export function cityRigOrder(source){
 const names=cityBoneNames(),n=names.length,index=Object.create(null)
 if(source.n!==n||source.names.length!==n||new Set(source.names).size!==n||
    source.bind.length!==16*n||source.rest.length!==7*n)throw Error('Incomplete city rig')
 const bind=new Float32Array(16*n),rest=new Float32Array(7*n),parents=[]
 const slots=new Uint8Array(n)
 for(let j=0;j<n;j++){
  const name=names[j],i=source.index[name]
  if(source.names[i]!==name||Object.hasOwn(index,name))throw Error('Missing or duplicate joint '+name)
  const parent=j?index[source.names[source.parents[i]]]:-1
  if(!Number.isInteger(parent)||(!j&&source.parents[i]!==-1))throw Error('Unexpected parent at '+name)
  index[name]=j;parents.push(parent);slots[i]=j
  bind.set(source.bind.subarray(i*16,i*16+16),j*16)
  rest.set(source.rest.subarray(i*7,i*7+7),j*7)
 }
 const human={...source,names,index,parents,bind,rest}
 // Only the archived N streams use the previous indices. The wardrobe
 // compiles against human.index directly and must not be remapped again.
 function reindex(vertices,stride){
  if((stride!==12&&stride!==18)||vertices.length%stride)throw Error('Unexpected N vertex layout')
  let changed=0
  for(let k=9;k<vertices.length;k+=stride){
   const a=slots[vertices[k]],b=slots[vertices[k+1]]
   if(a===undefined||b===undefined)throw Error('Invalid N joint at vertex '+(k-9)/stride)
   if(a!==vertices[k]||b!==vertices[k+1])changed++
   vertices[k]=a;vertices[k+1]=b
  }
  return changed
 }
 return {human,reindex}
}
