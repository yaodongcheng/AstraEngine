// Articulated rack audit. CPU only. The active and parked meshes share
// three sockets; the bound goods are measured separately at ik_hand_gun.
const assert=require('node:assert/strict')
const {h,rig}=require('./motion-bed.cjs'),{wrist}=require('./motion-ledger.cjs'),{wardrobe}=require('./wardrobe.js'),w=wardrobe(h,true,true,true)
rig.bindTools(w.parts)
const {sin,cos,PI,max,min,hypot}=Math
const point=(m,k,x,y,z)=>{const j=16*h.index[k];return [0,1,2].map(i=>m[j+12+i]+m[j+i]*x+m[j+4+i]*y+m[j+8+i]*z)}
const grip=(m,s)=>point(m,s<0?'hand_l':'hand_r',.264*s,.069,.739)
const center=m=>point(m,'ik_hand_gun',0,.37,1.02)
const dis=(p,q)=>hypot(...p.map((v,i)=>v-q[i]))
const actor=(cargo='靛布',phase='lower')=>{const a={id:10020,x:0,y:0,z:0,angle:0,age:37,sex:'男',width:.968,height:.967,role:'脚夫',rank:2,carry:!!cargo,cargo,yoke:{phase,duration:3.1,elapsed:0,x:0,y:0,z:0,angle:0,item:cargo,loaded:!!cargo},lod:0};a.suit=w.dress(a);a.handTool=a.suit.tool;return a}
const get=(a,t)=>{a.yoke.elapsed=t;return rig.sample(a,t)}
const round=v=>Math.round(v*1e3)/1e3
// Distances are millimetres. Preserve raw time of each maximum.
const parked=new Float32Array(16*h.n)
function trace(item='靛布',phase='lower',age=37,lod=0){
 const a=actor(item,phase)
 a.age=age;a.lod=lod
 const row={item,phase,lod,age}
 const report=(key,val,t)=>{if(row[key]===undefined||row[key]<val){row[key]=val;row[key+'At']=round(t)}}
 rig.compactLOD(true)
 rig.parkYoke(a,parked)
 let prior
 for(let i=0;i<=186;i++){
  const t=i/60,d=phase==='lower'?t:3.1-t,m=get(a,t)
  const c=center(m),x=point(m,'ik_hand_root',.193,0,1.374)
  const L=grip(m,-1),R=grip(m,1),B=point(m,'ik_hand_r',.193,.76,.735+a.suit.yokeBase)
  const sole=['l','r'].map((k,j)=>point(m,'foot_'+k,j?.103:-.103,.105,0))
  report('shoe',max(...sole.map((p,j)=>1000*dis(p,[j?.103:-.103,.105,0]))),t)
  if(d<=1.08)report('shaft',1000*dis(point(m,'hand_r',.243,.069,.730),point(m,'ik_hand_root',.193,.411,1.352)),t)
  if(item&&d>=1.87)for(const s of [-1,1])report('grasp',1000*dis(s<0?L:R,[c[0]+s*.236,c[1],c[2]]),t)
  if(item&&d<=1.87)report('tray',1000*dis(c,B),t)
  if(d>=1.08)report('park',1000*dis(x,point(parked,'ik_hand_root',.193,0,1.374)),t)
  for(const s of ['l','r'])report('flex'+s,wrist(m,s),t)
  if(prior){
   if(item)report('step',1000*dis(c,prior.c),t)
   report('beam',1000*dis(x,prior.x),t)
   report('hand',1000*max(dis(L,prior.L),dis(R,prior.R)),t)
  }
  prior={c,x,L,R}
 }
 for(const k in row)if(typeof row[k]==='number')row[k]=round(row[k])
 return row
}
function street(dir='r32',hz=12,uid='R10020',length=112,legacy=false){
 const path=require('node:path'),file=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21',dir,'京之町.html')
 const W=require('./district-map.cjs')(file,legacy,{yoke:!legacy,rites:true,sliding:true,craftRows:true})
 const sim=W.create(),f=sim.trail=sim.byId.get(uid)
 let wear=w
 if(legacy){
  const page=require('node:fs').readFileSync(file,'utf8').replaceAll('\r','')
  const i=page.indexOf('function wardrobe('),j=page.indexOf('\n}',i)
  assert(i>0&&j>i)
  wear=Function('return '+page.slice(i,j+2))()(h,true,true)
 }
 rig.linkActors(sim.byId)
 const a={},events=[],metrics={},park=new Float32Array(16*h.n)
 const peak=(k,x)=>metrics[k]=max(metrics[k]||0,x)
 let last,start=null,ended=false
 for(let i=0;i<hz*length;i++){
  if(i)sim.tick(1/hz,[f.x,f.y,1.56],10.9,false)
  Object.assign(a,f,{lod:0,poseLOD:0})
  const t=sim.clock,q=a.yoke,suit=a.suit=wear.dress(a)
  a.handTool=suit.tool
  const phase=q?.phase
  const state=[phase,suit.tool,suit.prop,a.exchange?.holder,a.cargo].join('/')
  if(last?.state!==state)events.push({time:round(t),state,activity:a.activity,cargo:a.cargo,site:q?.site||a.destination?.id})
  if(legacy){last={state};continue}
  rig.contacts(a,()=>a.z)
  const m=rig.sample(a,t),fixed=phase==='parked'
  if(fixed)rig.parkYoke(a,park)
  const world=(pose,v)=>{
   const c=cos(pose.angle),d=sin(pose.angle)
   return [pose.x+a.width*(v[0]*d+v[1]*c),pose.y+a.width*(-v[0]*c+v[1]*d),pose.z+a.height*v[2]]
  }
  const shaft=world(fixed?q:a,point(fixed?park:m,'ik_hand_root',.193,0,1.374))
  const anchor=world(fixed?q:a,point(fixed?park:m,'ik_hand_r',.193,.76,.735))
  const cargo=suit.prop?world(a,center(m)):null
  if(phase==='lower'||phase==='raise'){
   const s=phase==='lower'?q.elapsed:q.duration-q.elapsed
   if(s<=1.08)peak('grip',1000*dis(world(a,point(m,'hand_r',.243,.069,.730)),world(a,point(m,'ik_hand_root',.193,.411,1.352))))
   if(s>=1.08){
    rig.parkYoke(a,park)
    peak('frame',1000*dis(shaft,world(q,point(park,'ik_hand_root',.193,0,1.374))))
   }
   if(q.loaded&&s<=1.87){
    const bottom=world(a,point(m,'ik_hand_gun',0,.37,1.02-suit.yokeBase))
    peak('tray',1000*dis(anchor,bottom))
   }
   if(q.loaded&&s>=1.87)for(const j of [-1,1]){
    const hand=world(a,grip(m,j))
    const side=world(a,[j*.236+center(m)[0],...center(m).slice(1)])
    peak('palm',1000*dis(hand,side))
   }
  }
  if(last&&last.phase!==phase){
   const boundary=fixed||last.phase==='parked'?'static':'shoulder'
   peak(boundary,1000*dis(last.shaft,shaft))
   if(last.cargo&&cargo)peak(boundary+'Cargo',1000*dis(last.cargo,cargo))
   if(last.phase==='raise'&&phase==='carry')ended=true
  }
  if(fixed&&last?.phase==='parked')peak('drift',1000*dis(last.shaft,shaft))
  if(a.exchange&&!start)start=a.exchange.id
  last={state,phase,shaft,cargo}
  if(ended&&start)break
 }
 for(const k in metrics)metrics[k]=round(metrics[k])
 return {dir,hz,uid,legacy,events,metrics,complete:ended&&!!start}
}
// Six authentic parcels plus the return trip with an empty front tray.
const items=['靛布','木札','白米','青菜','铁器','竹笼','']
function bench(){
 const rows=[],worst={}
 for(const phase of ['lower','raise'])for(const age of [20,56])for(const lod of [0,2])for(const item of items){
  const q=trace(item,phase,age,lod)
  rows.push(q)
  for(const k of ['shoe','shaft','grasp','tray','park','flexl','flexr','beam','step','hand']){
   if(q[k]!==undefined)worst[k]=max(worst[k]||0,q[k])
  }
 }
 return {rows,worst,count:rows.length*187}
}
if(require.main===module){
 const legacy=process.argv.includes('--legacy')
 if(process.argv.includes('--city')||legacy){
  const q=street(process.argv.find(x=>/^r\d+[a-z]*$/.test(x)),12,process.argv.find(x=>/^R\d+$/.test(x)),112,legacy)
  console.log(JSON.stringify(q,null,2))
  if(!legacy&&q.uid==='R10020'){
   assert(q.complete,'unload, exchange and recovery must all be present')
   for(const k of ['grip','tray','palm','frame','static','drift'])assert(q.metrics[k]<1,k)
  }
 }else{
  const {rows,worst,count}=bench()
  console.log(JSON.stringify({count,worst,rows:process.argv.includes('--json')?rows:undefined},null,2))
  for(const k of ['shoe','shaft','grasp','tray','park'])assert(worst[k]<.1,k)
  assert(worst.flexl<72&&worst.flexr<72)
  assert(worst.step<22&&worst.hand<38)
 }
}
module.exports={street,trace,bench}
