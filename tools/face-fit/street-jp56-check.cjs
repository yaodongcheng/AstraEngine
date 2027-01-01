// Compare the library before and after conversion. The source and the
// candidate retain their own binds. Reference poses include the arm fits.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {gunzipSync}=require('node:zlib')
const {root,read,sha}=require('./inputs.cjs')
const {infantrySource}=require('./street-jp56.cjs')
const {cityRigOrder}=require('../kyoto-living/rig-order.js')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {townPlayer}=require('../kyoto-actor/town-player.js')
const {cityInfantry}=require('../kyoto-actor/shijo-jp56.js')
const revision=process.argv[2]
assert.match(revision,/^r\d+[a-z]?$/)
const dir=path.join(root,revision)
const meta=JSON.parse(read(revision+'/lod.json'))
const {hash,code}=infantrySource()
assert.equal(meta.jp56,hash)
const page=read(revision+'/京之町.html',meta.html)
assert(page.includes(code))
const pack=JSON.parse(read(revision+'/residents.js',meta.residents).slice('window.shijoPool='.length,-2))
const input=JSON.parse(page.split('const people=await actorRenderer(Object.assign(shijoAttach(')[1].split(',window.shijoPool,shijoSurfaces)')[0])
// Execute reviewed source files only. Do not run scripts from a character pack.
const core=fs.readFileSync(path.resolve(__dirname,'../../src/animation.js'),'utf8').replaceAll('\r','').replaceAll('export function','function')
assert(page.includes(core))
const anim=Function(core+'\nreturn {samplePose,mixPose,createPoseWriter,animationLOD,samplePoseRows,normalized,product,rotate}')()
const front=Function('return '+code)()(anim.createPoseWriter)
const human=cityRigOrder(humanoid()).human,jp=cityInfantry(anim,human,front)
const decode=s=>Uint8Array.from(gunzipSync(Buffer.from(s,'base64')))
async function main(){
 const legacy=await townPlayer(anim,human,input.library)
 const writer=anim.createPoseWriter(human.parents,human.bind)
 const ref=new Float32Array(writer.stride),pose=human.rest.slice(),packed=new Float32Array(16*jp.n)
 const usage=Array(human.n).fill(0)
 const meshes=[...input.meshes,...pack.meshes,...input.props]
 for(const mesh of meshes){
  const ids=decode(mesh.j),weights=new Float32Array(decode(mesh.w).buffer)
  assert.equal(ids.length,weights.length)
  for(let i=0;i<ids.length;i++)if(weights[i])usage[ids[i]]++
  jp.remap(ids,weights)
  assert(ids.every(i=>i<jp.n))
 }
 const results=[]
 function compare(clip,frame,baked){
  anim.samplePose(pose,clip.keys,clip.frames,frame)
  writer.write(ref,0,pose)
  jp.pack(packed,0,baked?jp.sample(clip,frame):jp.live(pose))
  let max=0
  for(let j=0;j<human.n;j++)if(jp.map[j]>=0){
   for(let k=0;k<16;k++)max=Math.max(max,Math.abs(ref[16*j+k]-packed[16*jp.map[j]+k]))
  }
  for(const [grip,hand] of [[56,'hand_l'],[57,'hand_r']]){
   const m=writer.matrices[human.index[hand]]
   for(let k=0;k<16;k++)max=Math.max(max,Math.abs(m[k]-packed[grip*16+k]))
  }
  assert(max<2e-6,clip.name+' '+frame+' '+max)
  return max
 }
 for(const clip of new Set(legacy.clips.values())){
  let live=0,baked=0
  for(let i=0;i<clip.frames;i++){
   baked=Math.max(baked,compare(clip,i,true))
   live=Math.max(live,compare(clip,i,false))
   if(i+1<clip.frames)live=Math.max(live,compare(clip,i+.5,false))
  }
  results.push({name:clip.name,frames:clip.frames,live,baked})
 }
 const frames=results.reduce((s,c)=>s+c.frames,0)
 assert.equal(results.length,49)
 assert.equal(frames,5830)
 const summary={hash,animation:sha(core),frames,meshes:meshes.length,weights:usage.reduce((a,b)=>a+b),
  error:Math.max(...results.flatMap(r=>[r.live,r.baked]))}
 console.log(summary)
 fs.writeFileSync(path.join(dir,'jp56.json'),JSON.stringify({summary,results,joints:human.names.map((name,i)=>({name,slot:jp.map[i],usage:usage[i]}))},null,2),{flag:'wx'})
}
main().catch(e=>{console.error(e);process.exitCode=1})
