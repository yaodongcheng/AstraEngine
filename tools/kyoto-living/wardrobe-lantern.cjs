// Validate the lamp anchor with the actual paper vertices, the rig's
// hand socket, the renderer frame and actors of different body scales.
const assert=require('node:assert/strict')
const human=require('../kyoto-actor/humanoid.js').humanoid()
const rig=require('./motion.js').livingRig(require('@astra/engine/animation'),human)
const w=require('./wardrobe.js').wardrobe(human)
rig.compactLOD()
rig.bindTools(w.parts)
const lamp=w.parts.find(p=>p.id==='lantern')
const states=['巡夜','雨夜巡查','报更','查铺','查看异状','换更']
const frames=90,byAction={},levels=[],slot=human.index.ik_hand_gun
const shared=new Float32Array(28+rig.n*16),dummy={id:10070,role:'武士',lantern:true}
for(const stop of [{cart:true},{lantern:false},{restWeight:.3},{transaction:'送货'},{exchange:{item:'白米',holder:'counter',giver:false}},{purchaseItem:'新货'},{rescue:true,activity:'取水'}]){
 const a={...dummy,...stop}
 a.suit=w.dress(a)
 assert.equal(w.lanternLight(a,shared,28),null)
}
for(const [lod,{v,i}] of lamp.lods.entries()){
 const pieces={},paper=[],idx=new Set(i)
 let radius=0,lo=1,hi=-1
 for(const j of idx){
  const k=j*18,part=v[k+8]
  assert.equal(v[k+9],slot)
  assert.equal(v[k+11],0)
  pieces[part]=(pieces[part]||0)+1
  lo=Math.min(lo,v[k+1]);hi=Math.max(hi,v[k+1])
  radius=Math.max(radius,Math.hypot(v[k]-.264,v[k+2]-.739))
  if(part===42&&v[k+6]<1)paper.push(k)
 }
 assert(pieces[42]&&pieces[43]&&pieces[34]&&pieces[35])
 assert(Math.abs(lo+.349)<1e-5&&radius<=.113)
 const center=[0,1,2].map(d=>paper.reduce((acc,k)=>acc+v[k+d],0)/paper.length)
 levels.push({lod,vertices:v.length/18,triangles:i.length/3,pieces,center,radius,lo,hi})
 for(const activity of states)for(const [width,height,angle] of [[.86,.9,.85],[1,1,-1.36],[1.118,1.079,2.934]]){
  const moving=/巡/.test(activity)
  const a={...dummy,uid:'R10070',activity,width,height,angle,lod,poseLOD:lod,speed:moving?1.29:0,strength:+moving,x:1208,y:-803,z:.173}
  a.suit=w.dress(a)
  a.handTool=a.suit.tool
  assert.equal(a.handTool,'lantern')
  const s=Math.sin(angle),c=Math.cos(angle),joint=16*slot
  const st=byAction[activity]??={poses:0,lightMismatchMM:0,bottom:Infinity,lightMin:Infinity,lightMax:-Infinity}
  for(let frame=0;frame<frames;frame++){
   a.phase=frame/frames
   const palette=rig.sample(a,frame/30)
   shared.set(palette,28)
   const light=w.lanternLight(a,palette)
   assert.deepEqual(light,w.lanternLight(a,shared,28))
   const d=j=>center[0]*palette[joint+j]+center[1]*palette[joint+4+j]+center[2]*palette[joint+8+j]+palette[joint+12+j]
   const dx=a.x+width*(d(0)*s+d(1)*c)-light[0]
   const dy=a.y+width*(-d(0)*c+d(1)*s)-light[1]
   const dz=a.z+height*d(2)-light[2]
   st.lightMismatchMM=Math.max(st.lightMismatchMM,1000*Math.hypot(dx,dy,dz))
   st.lightMin=Math.min(st.lightMin,light[2]-a.z);st.lightMax=Math.max(st.lightMax,light[2]-a.z)
   for(const j of idx){
    const k=j*18
    const z=height*(v[k]*palette[joint+2]+v[k+1]*palette[joint+6]+v[k+2]*palette[joint+10]+palette[joint+14])
    st.bottom=Math.min(st.bottom,z)
   }
   st.poses++
  }
  assert(st.lightMismatchMM<.001&&st.bottom>.1&&st.lightMax<1.4,JSON.stringify(st))
 }
}
const result={scope:'Arithmetic mean of indexed paper nodes, excluding duplicate seam. Current palette and wide range of sizes. No terrain, shadow, pixel or light-response test.',levels,byAction}
if(!process.argv.includes('--synthetic')){
 const file=require('node:path').resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r8deskb/京之町.html')
 const world=require('./district-map.cjs')(file)
 result.city={info:world.info,eye:[-10,-198,1.61],secondsPerRun:20,runs:[]}
 for(const [hour,rain] of [[21.3,false],[.22,false],[4.1,true],[10.9,false]]){
  const sim=world.create(),watchers=new Set(),visited=new Set()
  sim.observer=true
  const run={hour,rain,samples:0,unlit:0,actions:{},holder:[],patrol:[],unlitReasons:{}}
  for(let n=0;n<600;n++){
   sim.tick(1/30,result.city.eye,hour,rain)
   for(const a of sim.actors){
    if(!a.lantern)continue
    const suit=w.dress(a,a.overrides||{})
    if(suit.prop!=='lantern'){
     const why=[a.state,a.activity,suit.prop,a.restWeight>.03?'rest':'standing'].join('/')
     run.unlitReasons[why]=(run.unlitReasons[why]||0)+1
     run.unlit++
     continue
    }
    assert(!a.exchange&&!a.carry&&!a.cart&&!a.rescue&&!a.purchaseItem)
    visited.add(a.uid)
    if(a.watchDuty)watchers.add(a.uid)
    run.samples++
    run.actions[a.activity]=(run.actions[a.activity]||0)+1
   }
  }
  run.holder=[...visited].sort()
  run.patrol=[...watchers].sort()
  if(hour===10.9)assert.equal(run.samples,0)
  else assert(run.patrol.length>0)
  result.city.runs.push(run)
 }
}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else{console.table(levels);console.table(byAction);if(result.city)console.dir(result.city.runs,{depth:4})}
