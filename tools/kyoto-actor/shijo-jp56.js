// JP56 is the animation tree. City tracks and morph controls retain their
// authoring indices. Only the middle spine and four weighted prop channels
// require extra deformation matrices after the two standard grip sockets.
export function cityInfantry(anim,human,front){
 const {parents,joints,bindInfantry,bakeInfantry}=front
 const names=['root','pelvis','thigh','calf','foot','spine_01','spine_03','neck_01','head']
 const sides=joint=>['l','r'].map(s=>joint+'_'+s)
 const core=[...names.slice(0,2),...names.slice(2,5).flatMap(sides),...names.slice(5),
  ...['clavicle','upperarm','lowerarm','hand'].flatMap(sides),null,null,...sides('ball'),
  ...['thumb_01','index_01','middle_01'].flatMap(sides),null,null,
  ...['thumb_02','index_02','middle_02','ring_01','pinky_01','thumb_03','index_03',
      'middle_03','ring_02','pinky_02','ring_03','pinky_03'].flatMap(sides)]
 const aux=['spine_02','ik_hand_root','ik_hand_gun','ik_hand_l','ik_hand_r']
 const {index,bind,n}=human
 if(n!==68||core.length!==56||parents.length!==56||core[joints.head]!=='head')throw Error('Expected city to JP56 mapping')
 const map=new Int16Array(n).fill(-1),source=[],target=[]
 const inverse=new Float32Array(56*16)
 function assign(name,j){
  const i=index[name]
  if(!Number.isInteger(i)||map[i]!==-1||human.names[i]!==name)throw Error('Unmapped or duplicate city joint '+name)
  map[i]=j;source.push(i);target.push(j)
  return i
 }
 for(let j=0;j<56;j++){
  const i=core[j]?assign(core[j],j):index[core[parents[j]]]
  inverse.set(bind.subarray(i*16,i*16+16),j*16)
  if(core[j]){
   let p=parents[j]
   while(p>=0&&!core[p])p=parents[p]
   const actual=human.parents[i]===index.spine_02?index.spine_01:human.parents[i]
   if(actual!==(p<0?-1:index[core[p]]))throw Error('Incompatible JP56 parent '+core[j])
  }
 }
 aux.forEach((name,i)=>assign(name,58+i))
 const {poseWriter}=bindInfantry({parents,bind:btoa(String.fromCharCode(...new Uint8Array(inverse.buffer)))},
  class Matrix{elements=new Float64Array(16)})
 // Keep the exact branch from the original library for the cloth pivot and
 // props. Reuse the engine writer, including its quaternion normalization.
 const branch=['root','pelvis','spine_01',...aux].map(name=>index[name])
 const local=new Float64Array(7*branch.length),branchBind=new Float32Array(16*branch.length)
 const tree=branch.map((i,j)=>{
  branchBind.set(bind.subarray(16*i,16*i+16),16*j)
  const p=branch.indexOf(human.parents[i])
  if(j&&p<0)throw Error('Missing prop ancestor')
  return p
 })
 const helpers=anim.createPoseWriter(tree,branchBind),extras=new Float32Array(helpers.stride)
 const scratch=new Float64Array(392),palette=new Float32Array(poseWriter.stride)
 const city=new Float32Array(n*16)
 function convert(pose,offset,out,start){
  for(let j=0;j<56;j++){
   const k=start+j*7
   if(!core[j]){out.fill(0,k,k+6);out[k+6]=1;continue}
   const a=offset+7*index[core[j]]
   for(let c=0;c<7;c++)out[k+c]=pose[a+c]
  }
  // Fold the third spine segment after sampling, not before interpolation.
  const a=offset+7*index.spine_02,b=start+9*7
  const q=anim.normalized(Array.from(pose.subarray(a+3,a+7)))
  const t=anim.rotate(q,out.subarray(b,b+3))
  for(let c=0;c<3;c++)out[b+c]=pose[a+c]+t[c]
  out.set(anim.product(q,out.subarray(b+3,b+7)),b+3)
 }
 function resolve(pose,offset,rows,start){
  for(let j=0;j<branch.length;j++){
   const a=offset+7*branch[j]
   for(let c=0;c<7;c++)local[j*7+c]=pose[a+c]
  }
  helpers.write(extras,0,local)
  if(rows!==palette)palette.set(rows.subarray(start,start+palette.length))
  for(let j=0;j<source.length;j++){
   const k=target[j],a=k<56?k*16:(k-58+3)*16
   const data=k<56?palette:extras
   city.set(data.subarray(a,a+16),source[j]*16)
  }
  return city
 }
 function live(pose){
  convert(pose,0,scratch,0)
  poseWriter.write(palette,0,scratch)
  return resolve(pose,0,palette,0)
 }
 const baked=new WeakMap(),tiers=new WeakMap(),display={}
 function level(actor,pixels,protect){
  if(protect||pixels>=24)return 0
  const l=anim.animationLOD(pixels,[12],tiers.get(actor),.1)
  tiers.set(actor,l)
  return l+1
 }
 function select(clip,frame,l,kind){
  const rate=(clip.frames-1)/clip.duration
  const stride=Math.max(1,Math.round(rate/(l===2?15:30)))
  const {row}=anim.samplePoseRows(display,{first:0,n:clip.frames},frame,{stride,interpolate:false})
  return {clip,row,kind,level:l}
 }
 function sample(clip,row){
  let rows=baked.get(clip)
  if(!rows){
   const data=new Float64Array(clip.frames*392)
   for(let i=0;i<clip.frames;i++)convert(clip.keys,i*n*7,data,i*392)
   rows=new Float32Array(clip.frames*poseWriter.stride)
   bakeInfantry(poseWriter,rows,[{first:0,n:clip.frames,data}])
   baked.set(clip,rows)
  }
  return resolve(clip.keys,row*n*7,rows,row*poseWriter.stride)
 }
 function pack(out,start,pose){
  out.set(palette,start)
  for(let j=0;j<source.length;j++){
   const a=source[j]*16
   out.set(pose.subarray(a,a+16),start+target[j]*16)
  }
  // Grip and palm helpers follow their adapted hand. Sockets are unbound.
  for(const hand of [18,19]){
   const a=start+hand*16
   out.copyWithin(start+(hand+2)*16,a,a+16)
   out.copyWithin(start+(hand+12)*16,a,a+16)
   const s=start+(hand+38)*16
   out.copyWithin(s,a,a+16)
   for(let k=0;k<3;k++)out[s+12+k]-=out[s+k]*inverse[hand*16+12]+out[s+4+k]*inverse[hand*16+13]+out[s+8+k]*inverse[hand*16+14]
  }
 }
 function remap(ids,weights){
  for(let k=0;k<ids.length;k++){
   const j=map[ids[k]]
   if(!(j>=0)&&(!weights||weights[k]))throw Error('Unsupported weighted city joint '+ids[k])
   ids[k]=j>=0?j:0
  }
 }
 return {n:63,parents,map,live,sample,pack,remap,level,select}
}

// The first ten texels per instance hold world, dye and facial controls.
// The remaining columns are independent, persistent JP56 rows. Only misses
// and live poses are uploaded, as one run (two on wrap). Protect all rows
// which may be overwritten later in this frame from being returned as hits.
export function streetMotionAtlas(infantry,capacity,stats){
 const rows=capacity*8,n=infantry.n,stride=28+n*16,width=7+n*3
 const data=new Float32Array(capacity*stride),meta=new Float32Array(capacity*40)
 const ids=new Uint32Array(capacity),keys=new Array(rows),lookup=new Map()
 let cursor=0,pending=0
 function begin(){
  pending=0
  Object.assign(stats,{livePoses:0,sharedPoses:0,poseHits:0,slowPoses:0})
 }
 function write(slot,pose,adapt){
  let key
  if(pose.clip){
   stats.sharedPoses++
   if(pose.level===2)stats.slowPoses++
   key=pose.clip.name+'/'+pose.row+'/'+(adapt?pose.kind:'base')
   const hit=lookup.get(key)
   if(hit!=null){
    const distance=(hit+rows-cursor)%rows
    if(distance<pending||distance>=capacity){
     stats.poseHits++
     ids[slot]=slot+hit*capacity
     return
    }
   }
   pose=infantry.sample(pose.clip,pose.row)
   if(adapt)adapt(pose)
  }else stats.livePoses++
  const row=(cursor+pending)%rows
  if(keys[row]!=null&&lookup.get(keys[row])===row)lookup.delete(keys[row])
  keys[row]=key
  if(key!=null)lookup.set(key,row)
  ids[slot]=slot+row*capacity
  infantry.pack(data,pending*stride+28,pose)
  pending++
 }
 function upload(gl,poses,controls,count,pack){
  for(let i=0;i<count;i++){
   meta.set(poses.subarray(i*stride,i*stride+28),i*40)
   meta.set(controls.subarray(i*12,i*12+12),i*40+28)
  }
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,10,count,gl.RGBA,gl.FLOAT,meta)
  if(pending){
   pack(data,pending,n)
   const first=Math.min(rows-cursor,pending)
   gl.pixelStorei(gl.UNPACK_ROW_LENGTH,width)
   try{
    gl.texSubImage2D(gl.TEXTURE_2D,0,10,cursor,width-7,first,gl.RGBA,gl.FLOAT,data,28)
    if(first<pending)gl.texSubImage2D(gl.TEXTURE_2D,0,10,0,width-7,pending-first,gl.RGBA,gl.FLOAT,data,first*width*4+28)
   }finally{gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0)}
   cursor=(cursor+pending)%rows
  }
  stats.poseUploadBytes=(10*count+pending*(width-7))*16
 }
 return {rows,begin,write,ids,upload}
}
