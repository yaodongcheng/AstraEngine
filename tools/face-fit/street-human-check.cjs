const fs=require('fs'),assert=require('assert/strict'),path=require('path')
const base=path.resolve(__dirname,'../..'),get=file=>require(path.resolve(base,file))
const {townPlayer}=get('tools/kyoto-actor/town-player.js')
const {calibration,resource}=get('tools/kyoto-actor/human-calibration.cjs')
const {cityRigOrder}=get('tools/kyoto-living/rig-order.js')
const {humanoid}=get('tools/kyoto-actor/humanoid.js')
const {root}=get('tools/face-fit/inputs.cjs')
const anim=get('src/animation.js')
const tk=path.resolve(process.env.TAIKOU_ROOT||'D:/AstraProjects/Taikou3d')+'/'
const {standardHuman,humanWriter}=get(tk+'src/web/shared/character-render.mjs')
const master=calibration(),city=cityRigOrder(humanoid()).human
assert.equal(master.hash,standardHuman.rig.hash)
assert.deepEqual(master.bind,standardHuman.rig.bind)
assert.equal(resource(master),fs.readFileSync(tk+'vendor/.local/human-2.mjs','utf8'))
const bank=id=>{
 const page=fs.readFileSync(path.join(root,id,'京之町.html'),'utf8')
 return JSON.parse(page.split('const people=await actorRenderer(Object.assign(shijoAttach(')[1].split(',window.shijoPool,shijoSurfaces)')[0]).library
}
const floats=s=>new Float32Array(Uint8Array.from(Buffer.from(s,'base64')).buffer)
const data=get(tk+'labs/front/assets.json')
const bind=floats(data.bind),writer=humanWriter(data.parents,bind,[20,21])
const prev=anim.createPoseWriter(data.parents,bind,[20,21])
function delta(a,b){let d=0;for(let i=0;i<a.length;i++)d=Math.max(d,Math.abs(a[i]-b[i]));return d}
;(async()=>{
 const old=await townPlayer(anim,city,bank('r157')),next=await townPlayer(anim,master,bank('r161'))
 const a=anim.createPoseWriter(city.parents,city.bind),b=standardHuman.native()
 const ref=new Float32Array(1088),out=ref.slice(),q=new Float32Array(476),q2=q.slice()
 const check={hash:master.hash,clips:0,frames:0,delta:0,interpolated:0,shared:0,frontClips:0,frontFrames:0,frontDelta:0,grip:0}
 const jp=new Float32Array(928),jp2=jp.slice()
 for(const {name} of old.manifest.clips){
  const c=old.clips.get(name),d=next.clips.get(name)
  if(name==='行礼'&&process.argv[2]&&!process.argv[2].startsWith('--')){
   const poses=[]
   for(let i=0;i<d.frames;i++)poses.push(...next.resolve(d.keys.subarray(i*476,i*476+476)))
   fs.writeFileSync(process.argv[2],JSON.stringify({hash:master.hash,centres:city.parents.map((_,i)=>[-city.bind[i*16+12],-city.bind[i*16+13],-city.bind[i*16+14]]),data:poses,fps:(d.frames-1)/d.duration}),{flag:'wx'})
  }
  check.clips++
  for(let i=0;i<c.frames;i++){
   check.frames++
   a.write(ref,0,c.keys,i*476)
   const solved=next.resolve(d.keys.subarray(i*476,i*476+476));b.write(out,0,solved)
   check.delta=Math.max(check.delta,delta(ref,out))
   writer.writeHuman(jp,0,solved)
   for(const [j,k] of writer.map.entries())if(k>=0){
    const bone=ref.subarray(k*16,k*16+16)
    const order=[0,2,1,3],sign=[-1,1,1,1]
    for(let r=0;r<4;r++)for(let t=0;t<4;t++)check.shared=Math.max(check.shared,Math.abs(jp[16*j+r*4+t]-sign[r]*sign[t]*bone[4*order[r]+order[t]]))
   }
   if(i+1<c.frames){
    anim.samplePose(q,c.keys,c.frames,i+.5)
    anim.samplePose(q2,d.keys,d.frames,i+.5)
    a.write(ref,0,q);b.write(out,0,next.resolve(q2))
    check.interpolated=Math.max(check.interpolated,delta(ref,out))
   }
  }
 }
 console.log(check)
 for(const clip of [...Object.values(data.army),...Object.values(data.clips)]){
  if(!clip.data)continue
  const p=floats(clip.data)
  assert.equal(p.length,clip.n*392)
  check.frontClips++
  for(let i=0;i<p.length;i+=392){
   prev.write(jp,0,p,i)
   writer.write(jp2,0,p,i)
   check.frontFrames++
   check.frontDelta=Math.max(check.frontDelta,delta(jp,jp2))
   check.grip=Math.max(check.grip,delta(jp.subarray(896),jp2.subarray(896)))
  }
 }
 console.log(check)
 if(process.argv.includes('--record'))fs.writeFileSync(path.join(root,'r161','human-check.json'),JSON.stringify(check,null,2),{flag:'wx'})
 for(const key of ['interpolated','delta','frontDelta','shared','grip'])assert(check[key]<1e-4,key)
})().catch(e=>{console.error(e);process.exitCode=1})