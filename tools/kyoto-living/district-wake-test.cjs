// Offline regression of the published R19e contact code in an unpatched R21 page.
// No GPU or shader emulation. WebGL uniform uploads are recorded in local arrays.
const assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const source=process.argv[2]||path.join(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/e/京之町.html')
const original=fs.readFileSync(source,'utf8').replace(/\r/g,'')
let page=original
const edit=(from,to)=>{
 assert.ok(page.includes(from),'anchor missing '+from)
 assert.equal(page.indexOf(from),page.lastIndexOf(from),'ambiguous anchor '+from)
 page=page.replace(from,()=>to)
}
require('./district-wake.cjs')(edit,(from,to)=>edit(from,to+'\n'+from))
function solver(mode){
 let probes=0
 const s=mode==='original'?original:page
 const shader={}
 const gl={
  uniform3f(loc,...values){shader[loc]=values},
  uniform4iv(loc,values){shader[loc]=values.slice()},
  uniform4fv(loc,values,start,n){shader[loc]=values.slice(start,start+n)}
 }
 const fn=new Function('paramsK','gl',s.slice(s.indexOf('function shoeWater(depth){'),s.indexOf('const stamps=new Float32Array(64)'))+'\nreturn shoeWater')
 const wake=fn(new URLSearchParams(mode==='legacy'?'legacyWake':''),gl)((x,y)=>{probes++;return .016+.005*Math.cos(23*x+7*y)})
 const u={shoeOrigin:'origin','shoeCells[0]':'cells','shoeFront[0]':'front'}
 function step(dt=1/30){
   wake.crowdStep?.(dt,[0,0,1.6]);wake.advance(dt);wake.bindCrowd?.(u)
 }
 return {wake,step,shader,probes:()=>probes}
}
function sample({wake},n=48){
 const p=new Float32Array(n*4),c=wake.points(p,0)
 return p.slice(0,4*c)
}
function equalHero(a,b){
 assert.deepEqual(a.wake.origin,b.wake.origin)
 assert.equal(a.wake.revision,b.wake.revision)
 assert.deepEqual(a.wake.height,b.wake.height)
 const a1=new Uint8Array(4*256*256),b1=a1.slice()
 a.wake.slopes(a1);b.wake.slopes(b1)
 assert.deepEqual(a1,b1)
 assert.deepEqual(sample(a),sample(b).slice(0,sample(a).length))
}
const hero=solver('original'),next=solver('multi')
for(const w of [hero,next])w.wake.hit(0,0,.14,1.35,0,1)
for(let f=0;f<22;f++){
 if(f===2)next.wake.npc(3,2,-.9,1.21,0,-1)
 if(f===3){
  const args=[.19,.06,.14,1.3,0,1]
  hero.wake.hit(...args);next.wake.npc(...args)
 }
 if(f===6)for(const w of [hero,next])w.wake.release(0,0,.14)
 for(const w of [hero,next])w.step()
 if(f%4===0)equalHero(hero,next)
}
assert.equal(next.wake.report.shared,1)
assert.equal(next.wake.report.packets,1)
assert.equal(next.shader.origin[2],1)
assert.equal(next.shader.front.length,8)
const busy=solver('multi')
for(let i=0;i<60;i++)busy.wake.npc(1.25,1.31,.5,1.02,0,1)
busy.step(.093)
assert.equal(busy.shader.origin[2],48)
assert.equal(busy.wake.report.overflow,12)
assert.equal(busy.wake.report.dropOverflow,132)
assert.equal(busy.wake.report.cellOverflow,32)
assert.equal(sample(busy).length,48*4)
const slots=[]
for(const ref of busy.shader.cells.slice(144,148))for(let k=0;k<4;k++)slots.push(ref>>(k*8)&255)
assert.deepEqual(slots,Array.from({length:16},(_,i)=>48-i))
for(let i=0;i<50;i++)busy.step()
assert.equal(busy.shader.origin[2],0)
assert.equal(busy.wake.report.cpuMs,0)
assert.equal(sample(busy).length,0)
const legacy=solver('legacy'),control=solver('original')
for(const x of [1,3,-4,2]){
 const args=[x,0,.1,1.11,0,-1]
 legacy.wake.npc(...args);control.wake.hit(...args)
 for(const w of [legacy,control])w.step()
 equalHero(legacy,control)
 assert.deepEqual(sample(legacy),sample(control))
}
assert.equal(legacy.probes(),control.probes())
function replay(mode){
 const run=solver(mode),samples=[]
 for(let i=0;i<72;i++){
   const start=performance.now()
   run.wake.npc((i%6)-3.4,(i%4)-1.6,i*.03,1.22,0,i%2?1:-1)
   run.step(1/30)
   samples.push(performance.now()-start)
 }
 samples.sort((a,b)=>a-b)
 return {mode,probes:run.probes(),medianMs:+samples[36].toFixed(4),p95Ms:+samples[68].toFixed(4),report:run.wake.report}
}
console.log(JSON.stringify({source,heroHeightSlopesAndBeads:'matched',legacy:'matched',boundedAndDrained:true,
  contactReplayAt30Hz:[replay('legacy'),replay('multi')]},null,2))
