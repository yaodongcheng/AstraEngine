// Local-only comparison on the original N garment stream. No meshes are saved.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const anim=require('@astra/engine/animation')
const {link}=require('../kyoto-actor/bind.cjs'),{compile}=require('../kyoto-actor/cloth.cjs')
const {humanoid,townRig}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01')
const cloth=fs.readFileSync(path.join(root,'workwear.png'))
const {v,pieces}=compile(require(path.join(root,'cut-m.cjs')),cloth.readUInt32BE(16),cloth.readUInt32BE(20))
const human=humanoid(),data=new Float32Array(v.buffer,v.byteOffset,v.byteLength/4)
link(v,12,human,pieces)
function at(skin,i,d){
 const x=data[i],y=data[i+1],z=data[i+2],a=data[i+9]*16+d,b=data[i+10]*16+d,t=data[i+11]
 return (1-t)*(x*skin[a]+y*skin[a+4]+z*skin[a+8]+skin[a+12])+t*(x*skin[b]+y*skin[b+4]+z*skin[b+8]+skin[b+12])
}
const soles=pieces.filter(p=>p.name==='Sole')
assert.equal(soles.length,2)
const peak=a=>Math.max(...a)
const mm=v=>Math.round(v*1e5)/100
function run(rig,speed,slope,legacy=false){
 const gap=[],slip=[],sink=[],lift=[]
 // N increments its phase by a speed-dependent stride and starts its swing
 // with the right leg. Compare each controller's own planted half-cycle.
 const stride=legacy?1.24+Math.max(0,speed-1.25)*.34:1.235
 const a={id:7,phase:0,speed,strength:1,slope,greet:0,greetTime:0,look:0}
 for(const {base,count} of soles){
  const side=Math.sign(data[base*12]),offset=(side>0)!==legacy?0:.5
  const floor=slope*side*.5
  let plant
  for(let f=0;f<180;f++){
   a.phase=offset+f/180
   const skin=rig.sample(a,a.phase*stride/speed)
   let low=Infinity
   for(let i=base*12;i<(base+count)*12;i+=12)low=Math.min(low,at(skin,i,2))
   const y=at(skin,base*12,1)+a.phase*stride
   if(!f)plant=y
   if(f<=90){
    gap.push(Math.abs(low-floor));slip.push(Math.abs(y-plant))
   }
   sink.push(Math.max(0,floor-low));lift.push(low-floor)
  }
 }
 return {speed,slope,stride,supportGapMaxMm:mm(peak(gap)),supportTravelMaxMm:mm(peak(slip)),belowFloorMaxMm:mm(peak(sink)),swingHeightMaxMm:mm(peak(lift))}
}
const n=townRig(anim),r21=livingRig(anim,human),records=[]
for(const speed of [1.235,2.86])for(const slope of [0,.14,-.14]){
 const old=run(n,speed,slope,true),next=run(r21,speed,slope)
 records.push({N:old,R21:next})
 assert(next.supportGapMaxMm<.1&&next.supportTravelMaxMm<.1&&next.belowFloorMaxMm<.1)
}
console.log(JSON.stringify({soleVertices:soles.reduce((s,p)=>s+p.count,0),framesPerFoot:180,records},null,2))
