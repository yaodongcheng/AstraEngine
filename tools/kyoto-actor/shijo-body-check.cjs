// Compare the street palette adjustment with an independently rebound FK rig.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const anim=require('../../src/animation.js')
const {bodyPalette}=require('./shijo-body.js')
const {townPlayer}=require('./town-player.js')
const h=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
const rev=process.argv[2]
assert.match(rev,/^r\d+[a-z]?$/)
const root=path.resolve(__dirname,'../../ResourceLibrary/characters/studies/kyoto-cast-local',rev)
async function check(){
 const html=fs.readFileSync(path.join(root,'京之町.html'),'utf8')
 const data=JSON.parse(html.split('const people=await actorRenderer(')[1].split(',anim)')[0])
 assert(html.includes(bodyPalette.toString().replaceAll('\r','')))
 const player=await townPlayer(anim,h,data.library)
 const clips=new Set(player.clips.values())
 assert.equal(clips.size,49)
 const source=anim.createPoseWriter(h.parents,h.bind)
 const standard=new Float32Array(h.n*16),expected=standard.slice()
 for(const kind of [4,5]){
  const centres=data.bodies[kind]
  const adapt=bodyPalette(h,centres),bind=h.bind.slice()
  for(const [name,pos] of Object.entries(centres))bind.set(pos.map(x=>-x),16*h.index[name]+12)
  const out=anim.createPoseWriter(h.parents,bind)
  let frames=0,error=0
  const shift=(j,k)=>h.bind[16*j+12+k]-bind[16*j+12+k]
  for(const clip of clips)for(let f=0;f<clip.frames;f++){
   const pose=clip.keys.slice(f*h.n*7,(f+1)*h.n*7)
   source.write(standard,0,pose)
   adapt(standard)
   for(let i=1;i<h.n;i++)for(let k=0;k<3;k++)pose[7*i+k]+=shift(i,k)-shift(h.parents[i],k)
   out.write(expected,0,pose)
   for(let i=0;i<expected.length;i++)error=Math.max(error,Math.abs(standard[i]-expected[i]))
   frames++
  }
  assert(error<2e-6)
  console.log({kind,frames,error,stride:adapt.stride})
 }
}
check().catch(e=>{console.error(e);process.exitCode=1})
