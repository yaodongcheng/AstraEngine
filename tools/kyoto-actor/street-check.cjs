// Check the built street against the current scheduler. Optional browser
// readback is taken at the WebGL palette upload, after visibility compaction.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {streetPeople}=require('./street-people.js')
const [revision,capture]=process.argv.slice(2)
assert.match(revision,/^r\d+[a-z]?$/)
const dir=path.resolve(__dirname,'../../ResourceLibrary/characters/studies/kyoto-cast-local',revision)
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')))
const html=fs.readFileSync(path.join(dir,'京之町.html'),'utf8')
assert.equal(require('node:crypto').createHash('sha256').update(html).digest('hex'),manifest.html)
const data=JSON.parse(html.split('const people=await actorRenderer(')[1].split(',anim)')[0])
assert(data.crowd)
assert.equal(manifest.library.clips.length,49)
assert.deepEqual(data.library.manifest,manifest.library)
const floor=()=>0,open=()=>true
for(const size of manifest.crowd.sizes){
 const sim=streetPeople(manifest.library,floor,open,size)
 const movers=sim.actors.filter(a=>a.role==='traveller')
 assert.equal(sim.actors.length,size)
 assert.equal(movers.length,size*2/3)
 const clips=new Map(manifest.library.clips.map(c=>[c.name,c.duration]))
 const seen=new Set()
 const observer=[movers[1].x,movers[1].y]
 let nearest=Infinity,stopped=false
 for(let frame=0;frame<6000;frame++){
  sim.tick(.04,frame<600?observer:null)
  if(sim.info.moving<movers.length)stopped=true
  for(let i=0;i<size;i++){
   const a=sim.actors[i]
   assert(Number.isFinite(a.x+a.y+a.angle+a.z))
   assert(a.motionTime>=0&&a.motionTime<clips.get(a.motion))
   seen.add(a.motion)
   if(a.partner&&a.speech>=0)assert(sim.actors[a.partner-1].speech<0)
   for(let j=0;j<i;j++){
    const b=sim.actors[j]
    const d=(a.x-b.x)**2+(a.y-b.y)**2
    if(d<nearest)nearest=d
   }
  }
 }
 assert(stopped)
 assert.equal(sim.info.moving,movers.length)
 assert(movers.every(a=>a.travelled>a.length))
 assert(seen.size>=9)
 console.log(size,'people',seen.size,'clips',Math.sqrt(nearest).toFixed(3),'m minimum centre distance')
 assert(nearest>.7**2)
 const snapshot=JSON.stringify(sim.actors)
 sim.paused=true;sim.tick(1)
 assert.equal(JSON.stringify(sim.actors),snapshot)
}
async function readback(){
 const anim=require('../../src/animation.js')
 const human=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
 const rig=await require('./town-player.js').townPlayer(anim,human,data.library)
 const width=28+12*rig.n
 let checked=0,maxError=0
 const views=JSON.parse(fs.readFileSync(capture))
 for(const {stats,actors,palette,errors} of views){
  assert.deepEqual(errors,[0])
  assert.equal(palette.length,width*stats.submitted)
  assert.equal(actors.length,stats.submitted)
  assert.equal(new Set(actors.map(a=>a[1])).size,actors.length)
  for(const [id,slot,label,frame,x,y,z,hat,role,motion] of actors){
   const offset=slot*width
   assert.equal(label,motion)
   assert.deepEqual(palette.slice(offset+12,offset+15),[x,y,z].map(Math.fround))
   const clip=rig.clips.get(label),t=frame*clip.duration/(clip.frames-1)
   // Crossfades require the previous pose. Single snapshots only certify
   // stable playback, plus the transform and slot above for every actor.
   if(['交谈','点头','观察','行走','小跑'].includes(label)&&t<.15)continue
   const skin=rig.sample({motion,motionTime:t},0)
   for(let i=0;i<rig.n;i++)for(let j=0;j<12;j++){
    const expected=skin[i*16+(j%4===3?12+(j>>2):j)]
    const error=Math.abs(expected-palette[offset+28+i*12+j])
    assert(error<.00001,[id,label,frame,slot,i,j,error].join(' '))
    maxError=Math.max(error,maxError)
   }
   checked++
  }
 }
 assert(checked>0)
 console.log(views.length,'views',checked,'poses, max error',maxError)
}
if(capture)readback().catch(e=>{console.error(e);process.exitCode=1})
