// CPU world-space probe on real wardrobe mesh vertices. No renderer or cache.
const assert=require('node:assert/strict')
const {livingRig}=require('./motion.js'),{humanoid}=require('../kyoto-actor/humanoid.js')
const {wardrobe}=require('./wardrobe.js'),anim=require('@astra/engine/animation')
const {sin,cos,hypot,PI,max,min,abs}=Math
const h=humanoid(),ward=wardrobe(h)
const dist=(p,q)=>hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
const mm=x=>Math.round(x*1e6)/1e3
const cargo='ik_hand_gun'
function world(a,skin,b,x,y,z){
 const k=h.index[b]*16,c=cos(a.angle),s=sin(a.angle)
 const X=a.width*(x*skin[k]+y*skin[k+4]+z*skin[k+8]+skin[k+12])
 const Y=a.width*(x*skin[k+1]+y*skin[k+5]+z*skin[k+9]+skin[k+13])
 return [a.x+s*X+c*Y,a.y-c*X+s*Y,a.z+a.height*(x*skin[k+2]+y*skin[k+6]+z*skin[k+10]+skin[k+14])]
}
function probe(){
 const results={},report={},bad={},props={},owners={},previous=new WeakMap()
 function push(label,value,who){
  if(!(label in results))results[label]=[]
  results[label].push(value)
  if(!(label in bad)||bad[label].value<value)bad[label]={value,...who}
 }
 const rig=livingRig(anim,h)
 rig.bindTools(ward.parts);rig.compactLOD()
 function frame(pair,t){
  rig.linkActors(new Map(pair.map(a=>[a.uid,a])))
  for(const a of pair){
   a.suit=ward.dress(a);a.handTool=a.suit.tool
   a.matrices=rig.sample(a,t).slice()
  }
  const drawn=pair.filter(a=>a.suit.prop)
  assert.equal(drawn.length,1,'one visible load')
  const a=drawn[0],b=pair.find(x=>x!==a),e=a.exchange
  const {elapsed,anchor,direct,holder}=e,prop=a.suit.prop
  const m=a.matrices,sign=!a.rank?-1:1,base=a.suit.exchangeBase
  const who={id:e.id,uid:a.uid,elapsed:+elapsed.toFixed(3),prop}
  assert.equal(prop,ward.exchange(e.item).prop)
  assert.equal(a.exchange.giver,!e.committed)
  props[prop]=(props[prop]||0)+1
  owners[holder]=(owners[holder]||0)+1
  const receive=!direct&&!a.rank&&!e.giver&&e.kind==='送货'
  const offer=!direct&&!a.rank&&e.giver&&e.display&&e.kind!=='送货'
  if(receive||offer){
   const phi=e.yaw??Math.atan2(a.y-b.y,a.x-b.x)
   const check=receive&&elapsed<=1.38?sin(PI*(elapsed-1.12)/.26)**2:0
   const slide=offer&&elapsed>=.46&&elapsed<=.74?sin(PI*(elapsed-.46)/.28)**2:0
   const shift=.022*check+.034*slide
   // The static display model is rotated into the guest's original frame.
   for(const [x,y,z] of [[0,.37,1.02],[.215,.507,1.12],[-.213,.239,.886]]){
    const X=anchor[0]+sin(phi)*x+cos(phi)*(y-.37+shift)
    const Y=anchor[1]-cos(phi)*x+sin(phi)*(y-.37+shift)
    const Z=anchor[2]+base+z-1.02+.036*check
    push(receive?'retained':'offered',dist(world(a,m,cargo,x,y,z),[X,Y,Z]),who)
   }
  }
  if(elapsed>=.74&&elapsed<=1.12){
   const center=world(a,m,cargo,0,.37,1.02)
   push('center',dist(center,[anchor[0],anchor[1],anchor[2]+base]),who)
   for(const p of [[0,.37,1.02],[.212,.52,1.16],[-.214,.22,.87]]){
    push('switch',dist(world(a,m,cargo,...p),world(b,b.matrices,cargo,...p)),who)
   }
   if(!direct){
    const {v}=ward.parts.find(p=>p.id===prop).lods[min(a.lod,2)]
    let low=Infinity
    for(let i=0;i<v.length;i+=18){
     const k=h.index[cargo]*16+2
     low=min(low,a.z+a.height*(v[i]*m[k]+v[i+1]*m[k+4]+v[i+2]*m[k+8]+m[k+12]))
    }
    push('floor',abs(low-anchor[2]),who)
   }
  }
  for(const actor of pair){
   const hand=actor.matrices
   const palms=[world(actor,hand,'hand_l',-.264,.069,.739),world(actor,hand,'hand_r',.264,.069,.739)]
   const prev=previous.get(actor)
   if(prev&&t-prev.t<=1/30+.0001)for(const side of [0,1]){
    push('palmStep30',dist(palms[side],prev.palms[side])/((t-prev.t)*30),{...who,uid:actor.uid,side})
   }
   previous.set(actor,{t,palms})
   if(holder==='counter'||actor!==a||offer&&elapsed<.46||receive&&elapsed>1.38)continue
   const q=offer||receive?1:e.giver?(elapsed-.06)/.68:1-(elapsed-1.12)/.62
   const u=max(0,min(1,q)),at=u*u*(3-2*u)
   const depth=direct?.13:prop==='bolt'?.058:prop==='sack'||prop==='greens'?.047:.073
   const lift=prop==='bolt'?-.013:prop==='greens'?.01:0
   for(const s of [-1,1]){
    const target=world(a,m,cargo,sign*s*.236,.37-sign*at*depth,1.02+at*lift)
    push('palmError',dist(palms[(s+1)/2],target),{...who,s})
   }
  }
 }
 function summary(){
  for(const [key,v] of Object.entries(results)){
   v.sort((a,b)=>a-b)
   report[key]={count:v.length,p95mm:mm(v[Math.floor(v.length*.95)]),maxmm:mm(v.at(-1))}
   if(process.argv.includes('--worst'))report[key].worst=bad[key]
  }
  return {report,props,owners}
 }
 return {frame,summary}
}
function sampleGrid(counter=false){
 const audit=probe()
 let serial=0
 for(const item of ['白米','素绢','青菜','折扇','铁器'])for(const direction of [0,1])for(const direct of counter?[false]:[false,true]){
  for(const lod of [0,1,2])for(const posture of [0,1,2]){
   const id=++serial,A=serial*.709,X=-42.5,Y=-197.11,Z=1.323
   const anchor=[X,Y,Z+(direct?.796:[.639,.704,.761][posture])]
   const pair=[0,1].map(rank=>{
    const s=rank?-1:1,d=[.64,.613,.661][posture]
    const k=rank?2-posture:posture
    return {uid:'R'+(id*10+rank),rank,id:id*10+rank,x:X-s*d*cos(A),y:Y-s*d*sin(A),z:Z,
     width:[.884,1,1.127][k],height:[1.032,1,.922][k],age:25+15*k,angle:A+PI*rank+s*.08,
     lod,activity:'交接',role:rank?'脚夫':'经营者',biz:{type:'米铺'},turnRate:0,work:.8,handoff:.7,
     exchange:{direct,id,item,anchor,giver:rank===direction}}
   })
   for(const a of pair){
    a.exchange.peer=pair[1-a.rank].uid
    if(counter)Object.assign(a.exchange,{kind:direction?'送货':serial%2?'采购':'取货',display:!direction,yaw:A+PI+.024})
   }
   for(let j=0;j<=89;j++){
    const t=j/50
    for(const a of pair)Object.assign(a.exchange,{elapsed:t,committed:t>=1.12,
     holder:t>=1.12?'receive':direct||t<.74?'give':'counter'})
    audit.frame(pair,t)
   }
  }
 }
 return audit.summary()
}
function district(){
 const path=require('node:path')
 const file=process.argv.find(s=>s.endsWith('.html'))||path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r8deskb/京之町.html')
 const W=require('./district-map.cjs')(file),L=W.create(),eye=[...L.eight[0].at(-1.97,4.22),1.95]
 const audit=probe(),actors=new Map(),sessions=new Set(),kinds={},desks=[]
 L.observer=true
 for(let i=0;i<30*31;i++){
  L.tick(1/30,eye,10.9,false)
  for(const [uid,guest] of L.exchanges){
   const host=L.byId.get(uid),e=guest.exchange
   const pair=[host,guest].map(a=>{
    const v=actors.get(a.uid)||{}
    actors.set(a.uid,v)
    // district-map uses a constant 0 terrain sampler. Project both actors
    // to this shop's interior floor, separate from the browser height test.
    return Object.assign(v,a,{lod:0,z:host.biz.floorZ??0})
   })
   if(!sessions.has(e.id)){
    sessions.add(e.id)
    kinds[e.kind]=(kinds[e.kind]||0)+1
    if(!e.direct)desks.push({kind:e.kind,guest:guest.uid,item:e.item,t:+L.clock.toFixed(3)})
   }
   audit.frame(pair,L.clock)
  }
 }
 return {scope:'district-map XY, 31 s at 30 Hz, projected shop floor, no GPU or actual terrain',file,
  sessions:sessions.size,kinds,desks,...audit.summary()}
}
function browserReport(file){
 const path=require('node:path'),fs=require('node:fs')
 const {deal}=JSON.parse(fs.readFileSync(file,'utf8'))
 const W=require('./district-map.cjs')(path.resolve(path.dirname(file),'../京之町.html')),L=W.create()
 const rows=deal.filter(row=>row.client?.x&&row.shop?.x),audit=probe()
 const actors=new Map(),delta=[]
 for(const row of rows){
  const pair=[row.client,row.shop].map(p=>{
   const [x,y,z,angle]=p.pos
   const a=actors.get(p.id)||{...L.byId.get(p.id)}
   assert(a.uid===p.id)
   delta.push(mm(row.floorZ-z))
   Object.assign(a,{x,y,z,angle,lod:p.lod,exchange:p.x,activity:p.active})
   actors.set(p.id,a)
   return a
  })
  audit.frame(pair,row.t)
  assert.equal(pair[0].suit.prop,row.client.prop)
  assert.equal(pair[1].suit.prop,row.shop.prop)
 }
 assert(rows.length>0)
 return {scope:'browser roots, heading, LOD and elapsed only. Current resident bind dimensions. CPU resample, not an image check.',
  file,samples:rows.length,floorMinusRootMm:[min(...delta),max(...delta)],...audit.summary()}
}
if(require.main===module){
 const file=process.argv.find(a=>a.endsWith('.json'))
 console.log(JSON.stringify(file?browserReport(file):process.argv.includes('--district')?district():sampleGrid(process.argv.includes('--counter')),null,2))
}
module.exports={world,probe,sampleGrid,district,browserReport}
