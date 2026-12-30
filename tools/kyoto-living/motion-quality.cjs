// CPU-only checks of final R21 matrices and the original N workwear vertices.
// The high-yaw reversal is a reported stress case. It is not a gate on normal
// walking. Do not drop it from review when reporting results.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {compile}=require('../kyoto-actor/cloth.cjs')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {link}=require('../kyoto-actor/bind.cjs')
const {livingRig}=require('./motion.js')
const {wardrobe}=require('./wardrobe.js')
const source=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01')
const img=fs.readFileSync(path.join(source,'workwear.png'))
const {v,pieces}=compile(require(path.join(source,'cut-m.cjs')),img.readUInt32BE(16),img.readUInt32BE(20))
const h=humanoid(),rig=livingRig(require('@astra/engine/animation'),h),ward=wardrobe(h)
rig.bindTools(ward.parts)
link(v,12,h,pieces)
const body=new Float32Array(v.buffer,v.byteOffset,v.byteLength/4)
const tool=id=>ward.parts.find(p=>p.id===id).v
const mm=x=>Math.round(x*1e6)/1e3
const result={source:'N workwear / R21 L0, metres unless mm specified',path:[],checks:{},failures:[]}
function check(id,observed,pass){
 result.checks[id]=observed
 if(!pass)result.failures.push(id)
}
function point(m,name,x,y,z){
 const i=16*h.index[name]
 return [0,1,2].map(j=>m[i+j]*x+m[i+4+j]*y+m[i+8+j]*z+m[i+12+j])
}
function vertices(m,names,visit){
 for(const p of pieces)if(names.includes(p.name)){
  for(let i=12*p.base;i<12*(p.base+p.count);i+=12){
   const x=body[i],y=body[i+1],z=body[i+2],a=16*body[i+9],b=16*body[i+10],s=body[i+11]
   const axis=j=>(1-s)*(x*m[a+j]+y*m[a+j+4]+z*m[a+j+8]+m[a+j+12])+s*(x*m[b+j]+y*m[b+j+4]+z*m[b+j+8]+m[b+j+12])
   visit(axis(0),axis(1),axis(2),p,x>0,z)
  }
 }
}
function bounds(id,m,material){
 const part=tool(id),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 let low
 for(let k=0;k<part.length;k+=18){
  if(material!==undefined&&part[k+8]!==material)continue
  const p=point(m,h.names[part[k+9]],part[k],part[k+1],part[k+2])
  if(p[2]<lo[2])low=p
  for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}
 }
 return {lo,hi,low}
}
function support(){
 const seat=[]
 for(const [motion,time] of [['坐下',2.5],['起身',0]]){
  const a={id:40,motion},s=rig.sample(a,time)
  assert(ward.dress(a).items.includes('stool'))
  let low=Infinity
  vertices(s,['Trousers'],(x,y,z)=>{if(Math.abs(x)<=.225&&Math.abs(y+.29)<=.1725)low=Math.min(low,z)})
  seat.push(mm(low-.389))
 }
 check('trouserAboveSeatMm',seat,seat.every(x=>Math.abs(x)<1.5))
 let min=Infinity,impact,peak=0,clearance=Infinity
 for(let i=0;i<=120;i++){
  const a={id:40,motion:'锻打'},s=rig.sample(a,i*Math.PI/60/3.61)
  // Material 34 is the iron head. The lowest point of the shaft sits
  // behind the anvil and would give a misleading impact measurement.
  const {lo,low}=bounds('hammer',s,34)
  const floor=bounds('anvil',s).hi[2]
  if(i===60)impact=low.map(mm)
  min=Math.min(min,lo[2]-floor);peak=Math.max(peak,lo[2]-floor)
  vertices(s,['Wrist','Finger','Thumb'],(x,y,z)=>{
   if(Math.abs(x-.055)<=.14&&Math.abs(y-.626)<=.1475)clearance=Math.min(clearance,z-floor)
  })
 }
 check('hammerMm',{impact,min:mm(min),peak:mm(peak),handClearance:mm(clearance)},
  Math.abs(min)<.001&&peak>.38&&clearance>0&&Math.abs(impact[0]-55)<=140&&Math.abs(impact[1]-626)<=147.5&&Math.abs(impact[2]-963)<1)
 const errors=[]
 for(let i=0;i<84;i++){
  const bucketTime=i*.01,a={id:7,uid:'pail',activity:'泼水',handTool:'bucket',bucketTime}
  const s=rig.sample(a,bucketTime)
  if(bucketTime<.24||bucketTime>.6)continue
  const hand=point(s,'hand_l',-.239,.067,.732),rim=point(s,'ik_hand_gun',.142,-.274,.739)
  errors.push(Math.hypot(...hand.map((x,j)=>x-rim[j])))
 }
 check('pailAssistMm',{frames:errors.length,max:mm(Math.max(...errors))},Math.max(...errors)<.001)
 let shoulder=Infinity,peakShoulder=-Infinity,thumb=Infinity,little=0
 for(let i=0;i<96;i++){
  const s=rig.sample({id:40,motion:'挑担'},i/48)
  const center=point(s,'ik_hand_gun',.193,0,1.374)
  let top=0
  vertices(s,['Sleeve','Kosode'],(x,y,z)=>{
   if(Math.abs(x-.193)<.021&&Math.abs(y-center[1])<.054)top=Math.max(top,z)
  })
  shoulder=Math.min(shoulder,center[2]-top);peakShoulder=Math.max(peakShoulder,center[2]-top)
  // Compare finger vertices with the actual piecewise-linear pole axis.
  const grip=new Map()
  const k=h.index.ik_hand_gun*16
  vertices(s,['Thumb','Finger'],(x,y,z,p,right)=>{
   if(!right)return
   const u=(y-s[k+13])*s[k+5]+(z-s[k+14])*s[k+6]
   const v=(y-s[k+13])*s[k+9]+(z-s[k+14])*s[k+10]
   const q=u/.133,n=Math.floor(q),t=q-n
   const axis=1.374-.082*((1-t)*n*n+t*(n+1)**2)/36
   grip.set(p,Math.min(grip.get(p)??Infinity,Math.hypot(x-.193,v-axis)))
  })
  assert.equal(grip.size,5)
  thumb=Math.min(thumb,...grip.values());little=Math.max(little,...grip.values())
 }
 check('poleAxisMm',{shoulder:[mm(shoulder),mm(peakShoulder)],digits:[mm(thumb),mm(little)]},
  shoulder>.008&&peakShoulder<.025&&thumb>.003&&little<.022)
 const minimum={}
 for(const motion of ['挑担','泼水','取水','提桶']){
  let low=Infinity
  for(let j=0;j<12;j++){
   const s=rig.sample({motion,id:40},j/10),ring=[]
   vertices(s,['Wrist'],(x,y,z,p,right,restZ)=>{
    if(right&&Math.abs(restZ-.801)<.003)ring.push([x,y,z])
   })
   assert(ring.length>=8)
   const center=[0,1,2].map(k=>ring.reduce((sum,p)=>sum+p[k],0)/ring.length)
   for(const p of ring)low=Math.min(low,Math.hypot(...p.map((x,i)=>x-center[i])))
  }
  minimum[motion]=mm(low)
 }
 check('rightWristMinRadiusMm',minimum,Object.values(minimum).every(r=>r>18))
}

function trajectory(rig,speed,turn,dt=1/60,width=1,height=1){
 const a={id:7,uid:'U7',phase:0,strength:Math.min(1,speed(0)/1.02),speed:speed(0),angle:0,turnRate:0,x:0,y:0,z:0,width,height}
 let prev,mx=0,sink=0,first=0,motionPeak=0,poses=[]
 const grade=(x,y)=>x*.062+y*.042
 let last=[null,null]
 for(let j=0;j<Math.round(4/dt);j++){
  const t=j*dt
  a.speed=speed(t);a.turnRate=turn(t)
  if(j){
   a.angle+=a.turnRate*dt
   a.x+=Math.cos(a.angle)*a.speed*dt;a.y+=Math.sin(a.angle)*a.speed*dt
   a.z=grade(a.x,a.y)
   a.strength+=(Math.min(1,a.speed/1.02)-a.strength)*Math.min(1,10*dt)
   a.phase+=a.speed*dt/(1.235*width*Math.min(1,Math.max(.45,a.speed/1.02)))
  }
  rig.contacts(a,grade)
  const pass=Math.floor(2*a.phase),s=pass%2?-1:1
  const skin=rig.sample(a,t)
  const point=(s,v)=>{const i=16*rig.human.index[s>0?'foot_r':'foot_l']
   const at=d=>s*.103*skin[i+d]+v*skin[i+4+d]+skin[i+12+d]
   const c=Math.cos(a.angle),d=Math.sin(a.angle)
   return [a.x+width*(d*at(0)+c*at(1)),a.y+width*(-c*at(0)+d*at(1)),a.z+height*at(2)]
  }
  const heel=point(s,-.076),toe=point(s,.181)
  if(pass!==prev){prev=pass;last=[heel,toe]}
  for(const [k,q] of [heel,toe].entries()){
   const [x,y,z]=q
   const slip=Math.hypot(x-last[k][0],y-last[k][1])
   if(slip>mx){mx=slip;first=t}
   sink=Math.max(sink,Math.abs(z-grade(x,y)))
  }
  if(poses.length)for(const [k,q] of [point(-1,0),point(1,0)].entries()){
   motionPeak=Math.max(motionPeak,Math.hypot(...q.map((x,i)=>x-poses[k][i]))/dt)
  }
  poses=[point(-1,0),point(1,0)]
 }
 return {slipMm:mm(mx),gapMm:mm(sink),peakTimeS:+first.toFixed(2),peakSpeedMps:+motionPeak.toFixed(2)}
}


const paths={
 cart:[()=>.96,()=>.9],
 walk:[()=>1.19,t=>.7*Math.cos(t)],
 run:[()=>2.86,t=>1.7*Math.sin(t)],
 slow:[t=>.87+.33*Math.sin(t*3.7),()=>0],
 weave:[t=>1.15+.35*Math.sin(t*3),t=>1.08*Math.cos(t*3)],
 panic:[t=>1.27+1.16*Math.cos(t*2),t=>3.75*Math.sin(t*2)]
}

for(const [name,p] of Object.entries(paths)){
 for(const dt of [1/20,1/60])for(const [width,height] of [[.95,1.06],[1.09,.94]]){
  const observation=trajectory(rig,...p,dt,width,height)
  const stress=name==='panic'
  result.path.push({name,stress,hz:Math.round(1/dt),width,height,...observation})
  if(!stress&&(observation.slipMm>.1||observation.gapMm>.1))result.failures.push(name+' '+width+' '+dt)
  if(observation.peakSpeedMps>14)result.failures.push('snap '+name+' '+width+' '+dt)
 }
}
support()
console.log(JSON.stringify(result,null,2))
assert.deepEqual(result.failures,[])
