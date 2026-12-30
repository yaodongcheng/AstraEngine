// Offline, explicit, rigid joint tracks only. Never infer an unknown bind from
// the first frame of a performance. Reuse resource-kit for aligned local axes.
const assert=require('node:assert/strict')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {manifest}=require('../kyoto-actor/bind.cjs')
const {retargetLocal}=require('../resource-kit/motion.js')
const {createPoseWriter}=require('@astra/engine/animation')
const product=([x,y,z,w],[u,v,s,t])=>[w*u+x*t+y*s-z*v,w*v+y*t+z*u-x*s,w*s+z*t+x*v-y*u,w*t-x*u-y*v-z*s]
const inverse=([x,y,z,w])=>[-x,-y,-z,w]
const identity=[0,0,0,1]

// basis lists the signed one-based source axes that become target XYZ.
// e.g. Y up, -Z forward, +X right maps to [1,-3,2]. Scale is metres/unit.
function convert({names,parents,rest,poses,unit,basis,map={},bind,scale,travel}){
 const target=humanoid(),n=names.length,size=n*7,m=target.n
 assert(n>0&&new Set(names).size===n&&names.every(s=>typeof s==='string'&&s),'Unique bone names')
 assert(parents.length===n&&parents.every((p,i)=>Number.isInteger(p)&&p<i&&p>=(i?0:-1)),'One ordered root')
 assert(!scale||scale.length===3*n&&scale.every(v=>v===1),'Non-unit scale must be baked offline')
 assert(Number.isFinite(unit)&&unit>0&&Array.isArray(basis),'Axes and metres per unit are required')
 assert.deepEqual(basis.map(Math.abs).sort(),[1,2,3],'Signed permutation of XYZ')
 const frames=poses.length/size
 assert(Number.isSafeInteger(frames)&&frames>0&&rest.length===size,'Source frame length')
 const mapped=target.names.map(k=>Object.hasOwn(map,k)?names.indexOf(map[k]):names.indexOf(k))
 for(const [k,v] of Object.entries(map))assert(target.names.includes(k)&&(v===null||names.includes(v)),'Unknown alias '+k)
 const selected=mapped.filter(i=>i>=0)
 assert(selected.length&&new Set(selected).size===selected.length,'Need unique mapped joints')
 const pathIndex=new Map(selected.map(i=>[i,mapped.indexOf(i)]))
 for(let j=0;j<m;j++)if(mapped[j]>=0){
  let p=target.parents[j],q=parents[mapped[j]]
  while(p>=0&&mapped[p]<0)p=target.parents[p]
  while(q>=0&&!pathIndex.has(q))q=parents[q]
  assert.equal(p<0?-1:mapped[p],q,'Incompatible parent chain at '+target.names[j])
 }
 const axes=basis.map(x=>Math.abs(x)-1),signs=basis.map(Math.sign)
 const det=signs[0]*signs[1]*signs[2]*((axes[1]+3-axes[0])%3===1?1:-1)
 function normalize(data){
  const out=new Float32Array(data.length)
  for(let j=0;j<data.length;j+=7){
   const norm=Math.hypot(data[j+3],data[j+4],data[j+5],data[j+6])
   assert(Number.isFinite(norm)&&norm>1e-7,'Invalid source quaternion')
   for(let d=0;d<3;d++){
    out[j+d]=data[j+axes[d]]*unit*signs[d]
    out[j+d+3]=data[j+3+axes[d]]*signs[d]*det/norm
   }
   out[j+6]=data[j+6]/norm
  }
  assert(out.every(Number.isFinite),'Invalid source pose')
  return out
 }
 if(bind){
  assert.equal(bind.length,n*16,'Source inverse bind length')
  const skin=new Float32Array(bind.length)
  createPoseWriter(parents,bind).write(skin,0,rest)
  assert(skin.every((v,i)=>Math.abs(v-+(i%16%5===0))<.0001),'Inverse bind disagrees with reference pose')
 }
 const input=normalize(poses),reference=normalize(rest)
 const aligned=selected.length===n&&reference.every((v,i)=>i%7<3||i%7===6||Math.abs(v)<1e-7)
 const source={bones:n,up:'Z',unit:1},destination={bones:m,up:'Z',unit:1}
 let pose
 if(aligned)pose=retargetLocal({sourceRest:reference,targetRest:target.rest,map:mapped,source,target:destination},input)
 else{
  // Retain world-space rotation DELTAS of mapped joints. This absorbs
  // intervening source helper rotations without applying them twice.
  const global=(array,start)=>{
   const world=[]
   for(let j=0;j<n;j++){
    const o=start+7*j+3
    world.push(product(world[parents[j]]||identity,array.subarray(o,o+4)))
   }
   return world
  }
  const inverses=global(reference,0).map(inverse)
  pose=new Float32Array(frames*m*7)
  for(let f=0;f<frames;f++){
   const world=global(input,f*size),o=f*m*7,deltas=[]
   pose.set(target.rest,o)
   for(let j=0;j<m;j++){
    const src=mapped[j],parent=deltas[target.parents[j]]||identity
    const delta=src<0?parent:product(world[src],inverses[src])
    deltas.push(delta)
    if(src>=0)pose.set(product(inverse(parent),delta),o+7*j+3)
   }
  }
 }
 // Translation policy is explicit. Only the motion root moves horizontally.
 // Keep vertical displacement and local pelvis translations on body tracks.
 const root=new Float32Array(2*frames)
 const origin=travel===undefined?0:names.indexOf(travel)
 assert(origin===0,'Root travel must be on the source root')
 const pelvis=target.index.pelvis,p=mapped[pelvis],omittedTranslations=new Set()
 for(let f=0;f<frames;f++){
  const i=f*size,k=f*m*7
  for(let d=0;d<2;d++)root[f*2+d]=input[i+d]-input[d]
  pose[k+2]=input[i+2]-reference[2]
  for(let bone=1;bone<n;bone++)if(bone!==p){
   const o=bone*7
   for(let d=0;d<3;d++)if(Math.abs(input[i+o+d]-reference[o+d])>1e-6)omittedTranslations.add(names[bone])
  }
  if(p>0){
   assert(parents[p]===0,'Pelvis translation requires a direct root parent')
   for(let d=0;d<3;d++)pose[k+pelvis*7+d]+=input[i+p*7+d]-reference[p*7+d]
  }
 }
 return {target:manifest(target),pose,root,frames,method:aligned?'local':'world',mapped:selected.length,
  ignored:names.filter((_,i)=>!pathIndex.has(i)),omittedTranslations:[...omittedTranslations]}
}
module.exports={convert}
if(require.main===module){
 const fs=require('node:fs')
 const [src,dest]=process.argv.slice(2)
 assert(src&&dest,'node motion-retarget.cjs source.json fresh-output.json')
 const result=convert(JSON.parse(fs.readFileSync(src,'utf8')))
 const {pose,root}=result
 fs.writeFileSync(dest,JSON.stringify({...result,pose:Array.from(pose),root:Array.from(root)}),{flag:'wx'})
 console.log(result.method,result.frames,result.mapped,result.target.hash)
}
