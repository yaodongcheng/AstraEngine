import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,unlinkSync,rmdirSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import * as anim from '@astra/engine/animation'
import {humanoid} from '../kyoto-actor/humanoid.js'
import {expressionController} from '../kyoto-actor/expression.js'
import {townRig as original15} from '../kyoto-life/pose.js'
import {livingRig} from './motion.js'
import {wardrobe} from './wardrobe.js'
import converter from './motion-retarget.cjs'
import binding from '../kyoto-actor/bind.cjs'
const {convert}=converter
const h=humanoid()
const rig=livingRig(anim,h)
const at=(skin,key,p)=>{
 const i=h.index[key]*16
 return p.map((_,j)=>skin[i+12+j]+p[0]*skin[i+j]+p[1]*skin[i+j+4]+p[2]*skin[i+j+8])
}
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const near=(a,b,e=1e-5)=>assert(distance(a,b)<e,JSON.stringify([a,b]))
test('no inherited pose, NaNs or scale across all preset and LOD changes',()=>{
 const a=rig.sample({},.17).slice()
 for(const motion of rig.presets)for(let i=0;i<120;i++){
  const pose=rig.sample({id:i%13,motion,lod:i%4},i/30)
  assert.equal(pose.length,h.n*16)
  assert(pose.every(Number.isFinite))
  for(let j=0;j<pose.length;j+=16){
   for(let k=j;k<j+12;k+=4)assert(Math.abs(Math.hypot(pose[k],pose[k+1],pose[k+2])-1)<1e-5)
   assert.equal(pose[j+15],1)
  }
 }
 assert.deepEqual(rig.sample({},.17),a)
})
test('opt-in distant 23 joint writer restores the full palette and leaves close samples identical',()=>{
 const base=livingRig(anim,h),fast=livingRig(anim,h)
 const parts=wardrobe(h).parts
 base.bindTools(parts);fast.bindTools(parts)
 assert.equal(fast.compactLOD(),23)
 for(const motion of rig.presets)for(const lod of [0,1,2,3])for(let f=0;f<12;f++){
  const a={id:51,motion,lod,height:1.03,width:.94}
  const t=f/4,p=base.sample(a,t),q=fast.sample(a,t)
  if(lod<2)assert.deepEqual(p,q)
  else{
   assert.equal(q.length,68*16)
   for(let i=0;i<q.length;i++)assert(Math.abs(p[i]-q[i])<5e-7)
  }
 }
 assert.equal(fast.compactLOD(false),68)
 assert.deepEqual(base.sample({lod:3},1.22),fast.sample({lod:3},1.22))
})
test('each looping demo returns smoothly through its start, stop or impact boundary',()=>{
 const periods={'起步':3.12,'停步':3.12,'坐下':5,'起身':5,'蹲下':4,'泼水':3.2,'锻打':2*Math.PI/3.61,'扫地':2*Math.PI/2.72,'正坐':8,'盘坐':8,'打盹':8}
 for(const [motion,period] of Object.entries(periods)){
  const a={motion,id:8,uid:motion}
  const b=rig.sample(a,period-.0001).slice(),c=rig.sample(a,period+.0001)
  for(const name of ['foot_l','foot_r','hand_l','hand_r','head','pelvis']){
   const k=h.index[name]*16
   const p=[0,1,2].map(i=>-h.bind[k+12+i])
   near(at(b,name,p),at(c,name,p),.001)
  }
 }
})
test('seated legs are independent of playback history, actor order and breath phase',()=>{
 const cached=livingRig(anim,h)
 for(const motion of ['正坐','盘坐','打盹'])for(const id of [40,41]){
  const a={id,motion}
  cached.sample({id:id+2,motion},2)
  const fresh=livingRig(anim,h),playback=livingRig(anim,h)
  for(let frame=0;frame<120;frame++)playback.sample(a,frame/30)
  const direct=fresh.sample(a,4)
  assert.deepEqual(cached.sample(a,4),direct)
  assert.deepEqual(playback.sample(a,4),direct)
 }
})
test('residents fold and rise with fixed bone lengths, bounded joints and continuous root travel',()=>{
 const xyz=(m,b)=>{
  const k=h.index[b]*16
  return at(m,b,[-h.bind[k+12],-h.bind[k+13],-h.bind[k+14]])
 }
 const delta=(p,q)=>p.map((v,i)=>v-q[i])
 const angle=(u,v)=>Math.acos(Math.min(1,Math.max(-1,u.reduce((a,x,j)=>a+x*v[j],0)/(Math.hypot(...u)*Math.hypot(...v))))) * 180/Math.PI
 for(const id of [40,41])for(const restStyle of ['正坐','盘坐']){
  const a={id,uid:'resident'+id,activity:'坐下',restStyle,restWeight:0,sleep:0,lod:0}
  let peakShift=0,last=0,awake,napping
  for(let i=0;i<=240;i++){
   const w=Math.max(0,Math.min(i/80,1,(240-i)/80))
   a.restWeight=w*w*(3-2*w)
   a.activity=i<80?'坐下':i<=160?'休息':'起身'
   a.sleep=Math.max(0,1-Math.abs(i-120)/35)
   const skin=rig.sample(a,i/60),hip=xyz(skin,'pelvis')
   peakShift=Math.max(peakShift,Math.abs(hip[0]))
   if(i>0)assert(Math.abs(hip[2]-last)<.025)
   if(i===80){
    awake=xyz(skin,'head')
    near([hip[2]],[restStyle==='正坐'?.339:.163])
   }
   if(i===120)napping=xyz(skin,'head')
   last=hip[2]
   for(const side of ['_l','_r']){
    const [hip,knee,ankle,shoulder,elbow,wrist]=['thigh','calf','foot','upperarm','lowerarm','hand'].map(b=>xyz(skin,b+side))
    near([distance(hip,knee),distance(knee,ankle)],[.409,.369])
    near([distance(shoulder,elbow),distance(elbow,wrist)],[Math.hypot(.075,.289),Math.hypot(.055,.247)])
    assert(angle(delta(knee,hip),delta(ankle,knee))<148)
    assert(angle(delta(elbow,shoulder),delta(wrist,elbow))<135)
    const k=h.index['foot'+side]*16+4
    assert(Math.abs(90-angle(delta(ankle,knee),skin.subarray(k,k+3)))<65)
   }
  }
  assert(last>.875&&peakShift>.045)
  assert(napping[1]-awake[1]>.04)
 }
})
test('side sleep keeps the root mat fixed, plants the bracing palm and turns within the limb limits',()=>{
 const xyz=(m,b)=>{
  const k=h.index[b]*16
  return at(m,b,[-h.bind[k+12],-h.bind[k+13],-h.bind[k+14]])
 }
 const delta=(p,q)=>p.map((v,i)=>v-q[i])
 const angle=(u,v)=>Math.acos(Math.min(1,Math.max(-1,u.reduce((a,x,j)=>a+x*v[j],0)/(Math.hypot(...u)*Math.hypot(...v)))))*180/Math.PI
 for(const id of [40,41]){
  const a={id,uid:'bed'+id,bedding:true,restStyle:'正坐',restWeight:1,lying:0,sleep:1,activity:'休息'}
  let last=null
  for(let i=0;i<=306;i++){
   const q=a.lying=Math.min(i,306-i)/153
   const s=rig.sample(a,2.25+i/60)
   near(Array.from(s.subarray(0,16)),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
   if(!i||i===306)near(xyz(s,'pelvis'),[0,-.062,.351])
   if(i===153){
    near(xyz(s,'pelvis'),[.108,.018,.238])
    const [x,y,z]=xyz(s,'head')
    assert(Math.abs(x)<.05&&y>.56&&y<.61&&z>.216&&z<.228)
    assert.deepEqual(livingRig(anim,h).sample({...a},2.25+i/60),s)
   }
   if(q>=.59&&q<=.68)near(xyz(s,'hand_r'),[-.307,.364,.07385])
   for(const side of ['_l','_r']){
    const [hip,knee,ankle,shoulder,elbow,wrist]=['thigh','calf','foot','upperarm','lowerarm','hand'].map(b=>xyz(s,b+side))
    near([distance(hip,knee),distance(knee,ankle)],[.409,.369])
    near([distance(shoulder,elbow),distance(elbow,wrist)],[Math.hypot(.075,.289),Math.hypot(.055,.247)])
    assert(angle(delta(knee,hip),delta(ankle,knee))<148)
    assert(angle(delta(elbow,shoulder),delta(wrist,elbow))<135)
    if(last)for(const b of ['hand','lowerarm','foot','calf'])assert(distance(xyz(last,b+side),xyz(s,b+side))<.03)
   }
   last=s.slice()
  }
  const c={...a,restStyle:'盘坐',bedding:false}
  assert.deepEqual(rig.sample({...c,lying:1},3).slice(),rig.sample(c,3))
  const demo=rig.sample({id,motion:'侧卧'},8).slice()
  assert.deepEqual(demo,rig.sample({...a,lying:1},8))
 }
})
test('both palms travel with the head-side mat roll, then return to seated rest',()=>{
 for(const duration of [2.1,1.7,.42]){
  const a={id:41,uid:'roll',restWeight:1,restStyle:'正坐',sleep:0,bedding:true}
  for(let i=0;i<=120;i++){
   const u=a.bedRoll=duration===2.1?i/120:1-i/120
   const t=duration*i/120,m=rig.sample(a,t).slice()
   if(u>=.26&&u<=.74){
    for(const s of [-1,1])near(at(m,s>0?'hand_r':'hand_l',[s*.275,.055,.808]),[s*.28,.322+.533*rig.bedRoll(u),.191])
   }
   if(!i||i===120)assert.deepEqual(m,rig.sample({...a,bedRoll:undefined},t))
   near([rig.bedDemo(1.8+2.1*u),rig.bedDemo(14.2-2.1*u)],[u,u])
  }
 }
 const nap={id:3,restStyle:'正坐',restWeight:1,sleep:1}
 assert.deepEqual(rig.sample({...nap,bedRoll:0},3).slice(),rig.sample(nap,3))
})
test('simultaneous fire wake-up unfolds through sitting even if both inputs drop together',()=>{
 const a={id:40,uid:'fire-wake',activity:'休息',bedding:true,restStyle:'正坐'}
 for(let i=0;i<=60;i++){
  a.activity=i?'避火':'休息'
  a.lying=a.restWeight=a.sleep=1-i/60
  const s=rig.sample(a,i/60),p=at(s,'pelvis',[0,0,.887])
  assert(s.every(Number.isFinite))
  if(i===0)near(p,[.108,.018,.238])
  if(i===30)near(p,[0,-.062,.351])
  if(i===60)assert(p[2]>.87)
 }
})
test('world-space heel strike stays planted under straight full-stride locomotion',()=>{
 for(const speed of [1.235,2.86])for(const slope of [-.17,0,.17])for(const s of [-1,1]){
  const offset=s>0?0:.5
  for(let i=0;i<=120;i++){
   const phase=i/240+offset,skin=rig.sample({strength:1,phase,speed,slope},phase*1.235/speed)
   const pos=at(skin,s<0?'foot_l':'foot_r',[s*.103,-.076,0])
   pos[1]+=i/240*1.235
   near(pos,[s*.103,1.235/4-.076,s*slope/2])
  }
 }
})
test('tool contact follows loaded torso and hand instead of a world-space marker',()=>{
 for(let i=0;i<80;i++){
  const phase=i/80,skin=rig.sample({handTool:'crate',strength:1,speed:.9,phase},phase)
  for(const s of [-1,1]){
   const hand=at(skin,s<0?'hand_l':'hand_r',[s*.264,.069,.739])
   const parcel=at(skin,'spine_02',[s*.236,.37,1.02])
   near(hand,parcel,.001)
  }
 }
})
test('a loaded carrier bends the knees and catches the parcel on stopping without breaking either grip',()=>{
 const actor={id:14,age:51,handTool:'sack',carry:true,strength:1,speed:1.22,phase:.18}
 const idle=rig.sample({...actor,carry:false},.18).slice()
 const carrying=rig.sample(actor,.18).slice()
 const brake=rig.sample({...actor,speed:.15},.18)
 const center=s=>at(s,'ik_hand_gun',[0,.37,1.02])
 assert(center(carrying)[2]<center(idle)[2]-.012)
 assert(center(brake)[2]<center(carrying)[2]-.008)
 for(const pose of [carrying,brake])for(const s of [-1,1]){
  near(at(pose,s<0?'hand_l':'hand_r',[s*.264,.069,.739]),at(pose,'ik_hand_gun',[s*.236,.37,1.02]),.001)
 }
})
test('tool samples follow wearable bind data, the ledger, dual grip and cart handle',()=>{
 const ward=wardrobe(h)
 rig.bindTools(ward.parts)
 const cases={'记账':'ledger','扫地':'broom','锄地':'hoe','研药':'pestle','称米':'masu','展扇':'fan','提桶':'bucket','锻打':'hammer','推车':''}
 for(const [motion,id] of Object.entries(cases)){
  const a={id:7,motion,height:.97}
  a.handTool=ward.dress(a).tool
  assert.equal(a.handTool,id)
  const part=ward.parts.find(p=>p.id===id)
  let low=Infinity,high=-Infinity
  for(let i=0;i<120;i++){
   a.lod=Math.floor(i/40)
   // Measure the entire four-second writing interval after the ledger
   // opens. Opening, closing and interruptions have their own sweep below.
   const s=rig.sample(a,i/30+(id==='ledger'?1.45:0))
   const right=at(s,'hand_r',[.264,.069,.739]),left=at(s,'hand_l',[-.264,.069,.739])
   let gap=0
   if(id==='broom'||id==='hoe'){
    near(left,at(s,'hand_r',[.264,.319,.739]),.001)
    const v=part.lods[a.lod].v
    gap=Infinity
    for(let j=0;j<v.length;j+=18){
     const q=16*v[j+9]
     gap=Math.min(gap,s[q+2]*v[j]+s[q+6]*v[j+1]+s[q+10]*v[j+2]+s[q+14])
    }
   }else if(id==='ledger'){
    const tip=at(s,'ik_hand_r',[.264,.015,.666]),paper=at(s,'ik_hand_l',[-.165,.078,.728])
    const p=part.trace(i/30),k=16*h.index.ik_hand_l
    near(tip,at(s,'ik_hand_l',[p.x,p.y+p.lift,p.z]),.00001)
    const local=j=>tip.reduce((sum,v,n)=>sum+(v-paper[n])*s[k+j+n],0)
    gap=local(4)
    assert(Math.abs(local(0))<.122&&Math.abs(local(8))<.077)
   }else if(id==='pestle'){
    const end=at(s,'hand_r',[.264,-.055,.739]),bowl=at(s,'hand_l',[-.157,.09,.717])
    gap=end[2]-bowl[2]
    assert(distance(end.slice(0,2),bowl.slice(0,2))<.021)
   }else if(!id){
    for(const palm of [right,left]){
     const d=(palm[1]-.29)/1.6
     assert(d>=0&&d<=1)
     near([Math.abs(palm[0]),palm[2]*a.height],[.211+.114*d,.901-.439*d],.001)
    }
   }
   low=Math.min(low,gap);high=Math.max(high,gap)
  }
  if(id==='broom')assert(low>-.002&&high<.002)
  if(id==='hoe')assert(low>-.002&&low<.003&&high>.2)
  if(id==='ledger')assert(low>-.001&&low<.001&&high<.012)
  if(id==='pestle')assert(low>-.07&&low<-.05&&high>.005)
 }
})
test('held ledger opens before ink, follows both wrists at every level, and closes before it disappears',()=>{
 const ward=wardrobe(h),r=livingRig(anim,h)
 r.bindTools(ward.parts);r.compactLOD(true)
 const actor={id:35,motion:'记账'}
 for(let i=0;i<=420;i++){
  actor.lod=i%4;actor.motionTime=i/60
  const s=r.sample(actor,0),p=ward.ledger.trace((i%420-87)/60)
  assert(Math.abs(actor.ledgerProgress-p.progress)<1e-6)
  if(i<=21||i>=399)assert.equal(actor.ledgerOpen,0)
  if(i>=87&&i<=327){
   assert.equal(actor.ledgerOpen,1)
   near(at(s,'ik_hand_r',[.264,.015,.666]),at(s,'ik_hand_l',[p.x,p.y+p.lift,p.z]),.00001)
  }
  near(at(s,'hand_l',[-.275,.055,.808]),at(s,'ik_hand_l',[-.264,.018,.823]),.00001)
 }
 actor.motion='行礼';r.sample(actor,8)
 assert.equal(actor.ledgerProgress,0);assert.equal(actor.ledgerOpen,0)
})
test('an interrupted proprietor finishes putting away the brush without taking another item',()=>{
 const ward=wardrobe(h),r=livingRig(anim,h)
 r.bindTools(ward.parts)
 const held={tool:'ledger',prop:'ledger'},empty={tool:'',prop:''}
 const a={uid:'rice',id:12,activity:'记账',work:1,assignmentTime:3.45,assignment:{duration:7}}
 let prior,peak=0
 for(let f=0;f<25;f++){
  const t=f/30
  if(f===1){a.assignment=null;a.work=0;a.activity='接待';a.speed=.31}
  a.suit=f?empty:held
  const shown=r.closeLedger(a,t,a.suit)
  assert.equal(a.suit,f?empty:held)
  a.handTool=shown.tool
  const m=r.sample(a,t),p=at(m,'hand_r',[.275,.055,.808])
  if(prior)peak=Math.max(peak,distance(p,prior))
  prior=p
  if(f<=18){
   assert.equal(shown,held);assert.equal(a.ledgerProgress,.5)
   if(f===18)assert.equal(a.ledgerOpen,0)
  }else{
   assert.equal(shown,empty);assert.equal(a.ledgerProgress,0)
  }
 }
 assert(peak<.064)
 for(const item of [{tool:'crate'},{tool:'',exchangeProp:'sack'}]){
  a.handTool='ledger';r.closeLedger(a,1,held);r.sample(a,1)
  assert.equal(r.closeLedger(a,1.01,item),item)
 }
})
test('ink contact follows authored starts even between district updates without repeating events',()=>{
 const ward=wardrobe(h),events=[]
 const r=livingRig(anim,h,(a,event,state,i)=>events.push([event,state,i]))
 r.bindTools(ward.parts)
 const a={uid:'scribe',id:9,activity:'记账',work:1,handTool:'ledger',assignment:{duration:8.3}}
 for(let f=0;f<=249;f++){
  const t=f/30
  if(f%9===0)a.assignmentTime=a.lastTick=t
  r.sample(a,t);r.sample(a,t)
  const progress=Math.max(0,Math.min(1,(7*t/8.3-1.45)/4))
  assert(Math.abs(a.ledgerProgress-progress)<1e-6)
  assert.equal(events.length,ward.ledger.starts.filter(x=>x<=progress).length)
 }
 assert.equal(events.length,13)
 assert.deepEqual(events,ward.ledger.starts.map((_,i)=>['stroke','write',i]))
 a.assignmentTime=6;a.lastTick=21
 r.sample(a,21)
 assert.equal(events.length,13)
})
test('near graph emits each crossed impact once, fades upper body, drops stale activity on return',()=>{
 const events=[]
 const player=livingRig(anim,h,(a,id)=>events.push([a.uid,id]))
 const a={uid:'smith',activity:'锻打',work:1,handTool:'hammer'}
 const b={uid:'helper',activity:'记账',work:1,handTool:'ledger'}
 for(let i=0;i<240;i++){
  player.sample(a,i/60);player.sample(b,i/60);player.sample(a,i/60)
 }
 assert.equal(a.poseState,'strike')
 assert.equal(a.poseEvent,'impact')
 assert.equal(b.poseState,'write')
 assert.equal(events.filter(([id])=>id==='smith').length,2)
 assert.equal(events.filter(([id])=>id==='helper').length,6)
 const before=player.sample(a,4).slice()
 a.handTool='';a.activity='交谈';a.work=0
 const first=player.sample(a,4.001)
 near(at(before,'hand_r',[.264,.069,.739]),at(first,'hand_r',[.264,.069,.739]),.002)
 assert.equal(a.poseState,'talk')
 player.sample(a,45)
 assert.equal(events.length,8)
 assert.equal(a.poseTime,0)
 player.sample(a,45.5);player.sample(a,46);player.sample(a,46.75)
 assert.equal(a.poseEvent,'speaking')
})
test('suspended baskets stay on the pole, delivery grips stay attached and the pail pours forward',()=>{
 const kit=wardrobe(h),actor={id:7,motion:'挑担'}
 actor.handTool=kit.dress(actor).tool
 assert.equal(actor.handTool,'pole')
 let angle=0
 for(let i=0;i<96;i++){
  const s=rig.sample(actor,i/48)
  for(const side of [-1,1]){
   const end=[.193,side*.76,1.30]
   const key=side>0?'ik_hand_r':'ik_hand_l'
   near(at(s,key,end),at(s,'ik_hand_gun',end))
   angle=Math.max(angle,Math.abs(s[16*h.index[key]+6]))
  }
  near(at(s,'hand_r',[.243,.069,.730]),at(s,'ik_hand_gun',[.193,.411,1.352]))
 }
 assert(angle>.05)
 for(const handTool of ['crate','sack','bolt'])for(let i=0;i<=60;i++){
  const s=rig.sample({handTool,activity:'交接',handoff:i/60},i/60)
  for(const side of [-1,1]){
   near(at(s,side<0?'hand_l':'hand_r',[side*.264,.069,.739]),at(s,'ik_hand_gun',[side*.236,.37,1.02]),.001)
  }
 }
 const pail=rig.sample({activity:'泼水',handTool:'bucket',bucketTime:.44},.44)
 const bottom=at(pail,'ik_hand_gun',[.264,.069-.41,.739]),rim=at(pail,'ik_hand_gun',[.264,.069-.155,.739])
 assert(rim[1]-bottom[1]>.23&&rim[2]<bottom[2])
})
test('fist follows independent pail bail and the pole grip does not fold the wrist back',()=>{
 const pail=wardrobe(h).parts.find(p=>p.id==='bucket')
 for(let j=0;j<pail.v.length;j+=18)assert.equal(pail.v[j+9],h.index.ik_hand_gun)
 const sub=(a,b)=>a.map((x,i)=>x-b[i])
 for(const motion of ['挑担','泼水','取水','提桶'])for(let j=0;j<180;j++){
  const s=rig.sample({motion,id:40},j/60)
  const wrist=at(s,'hand_r',[.275,.055,.808]),elbow=at(s,'lowerarm_r',[.275,0,1.055])
  const grip=at(s,'hand_r',[.243,.069,.730])
  const p=motion==='挑担'?[.193,.411,1.352]:[.264,.069,.739]
  near(grip,at(s,'ik_hand_gun',p))
  const u=sub(wrist,elbow),v=sub(grip,wrist)
  const angle=Math.acos(u.reduce((n,x,i)=>n+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v)))
  assert(angle<(motion==='挑担'?.38:1.35))
 }
})
test('lantern light follows the free-hanging mesh and both ends of the lift',()=>{
 const actor={id:48,uid:'R48',role:'足轻',width:.928,height:1.023,x:-10.1,y:215.9,z:.195,angle:2.1,age:44,
  lantern:true,activity:'巡夜',speed:1.2,strength:1,phase:0}
 const w=wardrobe(h),r=livingRig(anim,h)
 r.compactLOD()
 actor.suit=w.dress(actor);actor.handTool=actor.suit.tool
 assert.equal(actor.handTool,'lantern')
 const s=Math.sin(actor.angle),c=Math.cos(actor.angle)
 for(const lod of [0,1,2,3]){
  actor.lod=lod
  let earlier
  for(let j=0;j<180;j++){
   actor.phase=j/60;actor.activity=j<60?'巡夜':j<120?'查铺':'换更'
   const m=r.sample(actor,j/60)
   const joint=at(m,'ik_hand_gun',[.264,.069,.739])
   near(joint,at(m,'hand_r',[.243,.069,.730]))
   const center=at(m,'ik_hand_gun',[.264,-.216,.739])
   const [x,y,z]=center
   assert(Math.abs(distance(joint,center)-.285)<1e-6)
   near(w.lanternLight(actor,m),[actor.x+actor.width*(x*s+y*c),actor.y+actor.width*(y*s-x*c),actor.z+actor.height*z])
   if(j<60)assert(z<.81)
   if(j>107&&j<120)assert(z>.94)
   if(lod<2&&earlier)assert(distance(earlier,center)<.04)
   earlier=center
  }
 }
})
test('only the submitting actor changes when a counter load switches owner',()=>{
 const w=wardrobe(h),r=livingRig(anim,h)
 const pair=[0,1].map(rank=>({uid:'R'+rank,id:rank+41,rank,x:2,y:rank?.64:-.64,z:.62,
  angle:rank?-Math.PI*.5:Math.PI*.5,height:rank?.922:1.03,width:rank?1.1:.881,activity:'交接',
  role:rank?'脚夫':'经营者',exchange:{id:1,peer:'R'+(1-rank),giver:!!rank,anchor:[2,0,1.26]}}))
 r.linkActors(new Map(pair.map(a=>[a.uid,a])))
 r.compactLOD()
 for(const item of ['铁钉','白米','青菜','素绢','折扇'])for(const lod of [0,1,2])for(const t of [.74,.96,1.12]){
  const centers=[],corners=[]
  for(const a of pair){
   a.lod=lod
   Object.assign(a.exchange,{item,elapsed:t,holder:t<1.12?'counter':'receive',committed:t>=1.12})
   a.suit=w.dress(a);a.handTool=a.suit.tool
   const m=r.sample(a,t),sign=a.rank?1:-1
   for(const [list,p] of [[centers,[0,.37,1.02]],[corners,[.211,.5,.93]]]){
    const [x,y,z]=at(m,'ik_hand_gun',p)
    list.push([a.x-sign*a.width*x,a.y-sign*a.width*y,a.z+a.height*z])
   }
  }
  assert.equal(pair.filter(a=>a.suit.prop).length,1)
  near(centers[0],[2,0,1.26+w.exchange(item).base])
  near(centers[0],centers[1]);near(corners[0],corners[1])
 }
})
test('display inventory starts and ends on the same counter surface with the shop yaw',()=>{
 const w=wardrobe(h),r=livingRig(anim,h),A=1.67,anchor=[12,8,1.22]
 const guest={uid:'guest',rank:1,x:12,y:7.36}
 const host={uid:'host',rank:0,x:12,y:8.64,z:.51,id:51,angle:-1.58,height:.937,width:.91,
  role:'经营者',activity:'交接'}
 r.linkActors(new Map([[guest.uid,guest],[host.uid,host]]))
 const target=(kind,t)=>{
  const incoming=kind==='送货'
  host.exchange={peer:guest.uid,id:1,giver:!incoming,kind,item:'白米',elapsed:t,anchor,
   direct:false,committed:t>=1.12,display:!incoming,yaw:A,holder:t>=1.12?'receive':'give'}
  host.suit=w.dress(host);host.handTool=host.suit.tool
  const m=r.sample(host,t)
  const [x,y,z]=at(m,'ik_hand_gun',[.16,.37,1.02-host.suit.exchangeBase])
  const c=Math.cos(host.angle),s=Math.sin(host.angle)
  return [host.x+host.width*(s*x+c*y),host.y+host.width*(s*y-c*x),host.z+host.height*z]
 }
 const rest=[12+.16*Math.sin(A),8-.16*Math.cos(A),1.22]
 for(const kind of ['采购','取货']){
  near(target(kind,0),rest)
  near(target(kind,.6),[rest[0]+.034*Math.cos(A),rest[1]+.034*Math.sin(A),rest[2]])
  near(target(kind,.74),rest)
 }
 near(target('送货',1.12),rest)
 near(target('送货',1.25),[rest[0]+.022*Math.cos(A),rest[1]+.022*Math.sin(A),rest[2]+.036])
 near(target('送货',1.38),rest)
 near(target('送货',1.78),rest)
})
test('inspect the existing display with empty hands above the actual surface',()=>{
 const w=wardrobe(h),r=livingRig(anim,h)
 r.bindTools(w.parts)
 for(const item of ['白米','青菜','铁钉','素绢','折扇'])for(const lod of [0,1,2]){
  const a={uid:'K01',id:35,x:0,y:0,angle:Math.PI/2,z:.414,width:.92,height:1.03,rank:0,work:0,lod,
   activity:'验收',role:'经营者',inspection:{item,anchor:[0,.637,1.117],duration:4.8}}
  a.suit=w.dress(a);a.handTool=a.suit.tool
  assert.equal(a.handTool,'')
  const p=w.parts.find(p=>p.id===a.suit.inspectionProp)
  const top=1.117+a.suit.inspectionBase+Math.max(...p.v.filter((x,i)=>i%18===2))-1.02
  let near=1,max=0
  for(let f=0;f<=144;f++){
   const t=a.inspection.elapsed=f/30,m=r.sample(a,t)
   const [x,y,z]=at(m,'hand_r',[.225,.065,.639])
   const gap=z*a.height+a.z-top
   if(y*a.width>.51){
    near=Math.min(near,gap);max=Math.max(max,gap)
   }
  }
  assert(near>=0&&near<.006&&max>.045,[item,lod,near,max].join())
 }
})
test('station work hits the real iron face and keeps the pestle in the bowl',()=>{
 const w=wardrobe(h),r=livingRig(anim,h)
 for(const kind of ['anvil','herbs'])for(const lod of [0,1,2]){
  const a={uid:'K03',id:64,x:0,y:0,angle:0,z:.312,width:.906,height:.958,rank:0,work:1,lod,
   activity:kind==='anvil'?'锻打':'研药',role:'经营者',station:{kind,top:[.494,0,1.16],duration:6.8}}
  a.suit=w.dress(a);a.handTool=a.suit.tool
  assert.equal(a.handTool,kind==='anvil'?'hammer':'pestle')
  for(let f=0;f<=120;f++){
   const t=a.station.elapsed=f*Math.PI/(3.61*30),m=r.sample(a,t)
   if(kind==='anvil'){
    const [x,y,z]=at(m,'hand_r',[.275,.064,.467])
    if(f%60===30)near([x*a.width,y*a.width,a.z+z*a.height],[0,.494,1.16])
    assert(a.z+z*a.height>=1.15999)
   }else{
    const end=at(m,'hand_r',[.264,-.055,.739]),bowl=at(m,'hand_l',[-.157,.09,.717])
    assert(distance(end.slice(0,2),bowl.slice(0,2))<.021)
    assert(end[2]-bowl[2]>-.07)
   }
  }
 }
})
test('an off-camera low rate sample cannot reuse a previous on-camera ankle anchor',()=>{
 const r=livingRig(anim,h),a={width:1,height:1,phase:0,strength:1,speed:1,angle:0,x:0,y:0,z:0,lastTick:0,lod:0}
 const flat=()=>0
 r.contacts(a,flat)
 Object.assign(a,{phase:.09,x:.09,angle:.19,lastTick:.08})
 r.contacts(a,flat)
 const live=at(r.sample(a,.08),'foot_r',[.103,0,.095])
 a.poseLOD=2
 const shadow=at(r.sample(a,.08),'foot_r',[.103,0,.095])
 near(shadow,at(livingRig(anim,h).sample(a,.08),'foot_r',[.103,0,.095]))
 assert(distance(live,shadow)>.01)
})
test('changing from a walk to a run preserves current legs across every graph fade sample',()=>{
 const actor={uid:'running',id:5,speed:1.45,strength:1,phase:.06,angle:0,x:0,y:0,z:0}
 const straight=()=>0,origin=1.235*(.25-actor.phase)
 for(let i=0;i<15;i++){
  if(i>0){
   actor.speed=1.65;actor.x+=actor.speed/60;actor.phase+=actor.speed/60/1.235
  }
  rig.contacts(actor,straight)
  const pose=rig.sample(actor,i/60)
  const p=at(pose,'foot_r',[.103,.105,0])
  near([actor.x+p[1],-p[0],p[2]],[origin+.105,-.103,0])
 }
 assert.equal(actor.poseState,'run')
})
test('different widths, pitches and daily walking speeds keep a planted sole in world space',()=>{
 for(const width of [.878,1,1.133])for(const height of [.922,1.03])for(const speed of [.71,.95,1.18,2.86]){
  const strength=Math.min(1,speed/1.02),stride=1.235*width*strength
  for(let i=0;i<=60;i++){
   const phase=i/120,meters=stride*phase
   const s=rig.sample({width,height,strength,speed,phase,contactL:.045/height,contactR:-.053/height},meters/speed)
   const p=at(s,'foot_r',[.103,0,0])
   near([width*p[1]+meters,height*p[2]],[stride*.25,-.053])
  }
 }
})
test('stopping, turning on the spot and settling alternate support instead of rotating both feet together',()=>{
 const player=livingRig(anim,h),flat=()=>0
 const a={uid:'test-turn',id:20,x:0,y:0,z:0,angle:0,width:1,height:1,stride:1.19,strength:1,phase:0,speed:1.18}
 let last,swaps=0,lastSide=-1
 for(let i=0;i<=65;i++){
  const t=i/30
  a.lastTick=t
  a.turnRate=i>25&&i<47?3.75:0
  a.angle+=a.turnRate/30
  if(i>=7)a.speed=Math.max(0,a.speed-5/30)
  a.strength+=(Math.min(1,a.speed/1.02)-a.strength)/3
  a.phase+=a.speed/(30*a.stride*Math.max(.45,Math.min(1,a.speed/1.02)))
  a.x+=a.speed/30
  player.contacts(a,flat)
  const pose=player.sample(a,t).slice()
  player.contacts(a,flat)
  near(player.sample(a,t),pose)
  const feet=[-1,1].map(s=>{
   const [x,y,z]=at(pose,s<0?'foot_l':'foot_r',[.103*s,.105,0])
   const c=Math.cos(a.angle),d=Math.sin(a.angle)
   return [a.x+c*y+d*x,a.y+d*y-c*x,z]
  })
  if(last){
   const steps=feet.map((p,j)=>distance(p,last[j]))
   assert(Math.max(...steps)<.12)
   if(a.turnRate){
    // During a transfer the receiving foot can still be descending, but
    // must stop moving horizontally as it reaches the floor.
    const travel=feet.map(([x,y],j)=>Math.hypot(x-last[j][0],y-last[j][1]))
    const side=travel[0]<travel[1]?0:1
    assert(travel[side]<.001&&Math.abs(feet[side][2])<.001)
    assert(feet.every((p,j)=>Math.abs(p[2]-last[j][2])<.025))
    if(side!==lastSide){lastSide=side;swaps++}
   }
   if(i>60)assert(Math.max(...steps)<.0001)
  }
  last=feet
 }
 assert(swaps>=4)
})
function nearFeet(a,ground){
 rig.contacts(a,ground)
 const m=rig.sample(a,a.lastTick),c=Math.cos(a.angle),d=Math.sin(a.angle)
 return [-1,1].map(s=>{
  const [x,y,z]=at(m,s>0?'foot_r':'foot_l',[s*.103,.105,0])
  return [a.x+c*y+d*x,a.y+d*y-c*x,z]
 })
}
test('waiting for an approaching companion moves each foot separately, even across the angle wrap',()=>{
 const a={id:48,uid:'wait',x:0,y:0,z:0,speed:0,strength:0,phase:.939}
 const flat=()=>0,anchors=[null,null],transfers=[0,0]
 for(let i=0;i<=600;i++){
  a.lastTick=i/60
  const yaw=3.05+Math.max(0,i-60)*.14/60
  a.angle=Math.atan2(Math.sin(yaw),Math.cos(yaw))
  a.turnRate=i>60?.14:0
  const feet=nearFeet(a,flat)
  assert(Math.min(...feet.map(p=>p[2]))<.001)
  for(const [k,p] of feet.entries()){
   if(p[2]<.008){
    anchors[k]??=p
    assert(Math.hypot(p[0]-anchors[k][0],p[1]-anchors[k][1])<.01)
   }else{
    if(anchors[k])transfers[k]++
    anchors[k]=null
   }
  }
 }
 for(const n of transfers)assert(n>=3&&n<=5)
})
test('double support and a cart braking twice cannot revive the released ankle target',()=>{
 const flat=()=>0
 for(const phase of [.939,.534,.135,.034])for(const cart of [true,false]){
  const a={id:40,uid:'stop',x:0,y:0,z:0,angle:0,width:1,height:1,speed:1.31,strength:1,cart,lod:0}
  let last
  for(let i=0;i<114;i++){
   a.lastTick=i/60
   a.phase=phase-.62+Math.min(i,36)*.62/36+Math.max(0,i-78)*.014
   a.turnRate=cart?-.9:i<36?3.75:0
   a.angle+=a.turnRate/60
   a.speed=i<27?1.31:i<36?(36-i)*.12:i===75?.102:i===76?.162:i===77?.079:i>77?Math.min(1.31,.102+(i-77)*.061):0
   a.strength+=(Math.min(1,a.speed/1.02)-a.strength)/6
   a.x+=Math.cos(a.angle)*a.speed/60;a.y+=Math.sin(a.angle)*a.speed/60
   const feet=nearFeet(a,flat)
   assert(Math.min(...feet.map(p=>p[2]))<.008)
   if(last)for(const [k,p] of feet.entries())assert(distance(p,last[k])<.09)
   last=feet
  }
 }
})
test('a tracked walking heel rises before toe-off while the weighted forefoot stays grounded',()=>{
 const a={id:37,uid:'roll',y:0,z:0,angle:0,width:1,height:1,speed:1.26,strength:1}
 const flat=()=>0
 let heel=0
 for(let i=0;i<=60;i++){
  a.phase=i/120;a.x=a.phase*1.235;a.lastTick=a.x/a.speed
  rig.contacts(a,flat)
  const m=rig.sample(a,a.lastTick)
  const p=[.103,.1367,.0004],foot=at(m,'foot_r',p),ball=at(m,'ball_r',p)
  const point=foot.map((v,j)=>v+.5945*(ball[j]-v))
  point[1]+=a.x
  near(point,[.103,1.235*.25+p[1],p[2]],.001)
  heel=Math.max(heel,at(m,'foot_r',[.103,-.076,0])[2])
 }
 assert(heel>.03&&heel<.055)
})
test('starting mid pivot clears the moving sole until it is over the next foothold',()=>{
 const flat=()=>0
 for(const sign of [-1,1]){
  const a={id:65,uid:'start',x:0,y:0,z:0,angle:0,width:1,height:1,speed:0,strength:0,phase:sign<0?.856:.356,stride:1.248}
  let prev,carried=false
  for(let i=0;i<13;i++){
   a.turnRate=i>0&&i<9?sign*3.75:0;a.angle+=a.turnRate/60
   a.lastTick=i/60;a.speed=i*.061;a.strength+=(a.speed/1.02-a.strength)/6
   a.x+=Math.cos(a.angle)*a.speed/60;a.y+=Math.sin(a.angle)*a.speed/60
   a.phase+=a.speed/60/(a.stride*Math.max(.45,a.speed/1.02)*(a.turnRate?.58:1))
   const feet=nearFeet(a,flat)
   assert(Math.min(...feet.map(p=>p[2]))<.001)
   if(prev)for(const [k,p] of feet.entries()){
    const q=prev[k],dx=Math.hypot(p[0]-q[0],p[1]-q[1])
    if(p[2]<.008&&q[2]<.008)assert(dx<.005)
    if(dx>.024&&p[2]>.008)carried=true
   }
   prev=feet
  }
  assert(carried)
 }
})
test('the same parcel leaves the yoke tray, reaches both palms and returns without a socket jump',()=>{
 const p=livingRig(anim,h),ward=wardrobe(h,false,false,true)
 p.compactLOD()
 for(const cargo of ['靛布','白米','青菜','竹笼','木札','铁器',''])for(const phase of ['lower','raise']){
  const yoke={phase,elapsed:0,duration:3.1,item:cargo,loaded:!!cargo,x:0,y:0,z:0,angle:0}
  const a={id:10020,x:0,y:0,z:0,angle:0,role:'脚夫',rank:2,age:56,cargo,carry:!!cargo,yoke}
  const equip=()=>{a.suit=ward.dress(a);a.handTool=a.suit.tool}
  equip()
  assert.equal(a.handTool,'pole')
  for(const t of [0,.61,1.08,1.34,1.87,2,2.3,2.52,2.8,3.1]){
   yoke.elapsed=phase==='lower'?t:3.1-t
   for(const lod of [0,2]){
    a.lod=lod
    const m=p.sample(a,3.5)
    const center=at(m,'ik_hand_gun',[0,.37,1.02])
    if(t<=1.08)near(at(m,'hand_r',[.243,.069,.73]),at(m,'ik_hand_root',[.193,.411,1.352]))
    if(t>=1.08)near(at(m,'ik_hand_root',[.193,0,1.374]),[.363,-.23,.938])
    if(!cargo)continue
    if(t<=1.87)near(center,at(m,'ik_hand_r',[.193,.76,.735+a.suit.yokeBase]))
    if(t>=1.87)for(const s of [-1,1]){
     near(at(m,s<0?'hand_l':'hand_r',[.264*s,.069,.739]),[center[0]+.236*s,center[1],center[2]])
    }
   }
  }
  a.lod=0
  const atEnd=p.sample(a,3.5).slice()
  a.yoke.phase='parked';equip()
  const free=p.sample(a,3.5)
  for(const side of ['l','r'])near(at(atEnd,'hand_'+side,[0,0,0]),at(free,'hand_'+side,[0,0,0]))
  if(cargo)for(const point of [[0,.37,1.02],[.215,.225,.903],[-.215,.51,1.16]])
   near(at(atEnd,'ik_hand_gun',point),at(free,'ik_hand_gun',point))
 }
})
test('setting down a rack compensates for the last navigation step and writes only the three reserved slots',()=>{
 const p=livingRig(anim,h)
 const a={id:10020,x:7,y:18,z:.31,angle:1.21,width:.91,height:1.02,handTool:'pole',suit:{yokeProp:'bolt',yokeBase:.1}}
 const q=a.yoke={phase:'lower',duration:3.1,elapsed:1.61,loaded:true,x:7.007,y:17.994,z:.313,angle:a.angle}
 const value=p.sample(a,1.61)
 const memory=new Float32Array(16*h.n+39).fill(-777)
 p.parkYoke(a,memory,28)
 const parked=memory.subarray(28,28+16*h.n)
 const c=Math.cos(a.angle),d=Math.sin(a.angle)
 const world=(B,[x,y,z])=>[B.x+a.width*(x*d+y*c),B.y+a.width*(y*d-x*c),B.z+a.height*z]
 for(const key of ['ik_hand_root','ik_hand_l','ik_hand_r']){
  for(const point of [[.193,.76,.735],[.193,-.76,.436],[.193,.411,1.352]]){
   near(world(a,at(value,key,point)),world(q,at(parked,key,point)))
  }
 }
 for(const [i,key] of h.names.entries())if(!['ik_hand_root','ik_hand_l','ik_hand_r'].includes(key))
  assert(parked.subarray(16*i,16*i+16).every(x=>x===-777))
 assert(memory.subarray(0,28).every(x=>x===-777)&&memory.subarray(28+16*h.n).every(x=>x===-777))
})
test('opt-in pilgrimage poses share a face clock and keep the loop at the left pinch across LOD changes',()=>{
 const p=livingRig(anim,h),w=wardrobe(h,false,true)
 assert(!p.presets.includes('诵念'))
 p.enableRites();p.enableRites()
 assert.deepEqual(p.presets.slice(-2),['诵念','互礼'])
 assert.equal(p.presets.filter(k=>k==='诵念').length,1)
 const tool=w.parts.find(q=>q.id==='juzu')
 p.bindTools(w.parts);p.compactLOD()
 const a={motion:'诵念',id:61902,handTool:'juzu'}
 const times=[]
 for(let i=0;i<300;i++){
  const t=i/30,r=p.ritePose(a,t)
  a.lod=i%4
  const m=p.sample(a,t)
  assert.equal(r.kind,'chant')
  assert(r.voice>=0&&r.voice<=1&&r.eyes>=0&&r.eyes<=1)
  const top=at(m,'ik_hand_gun',tool.pinch.hold)
  near(top,at(m,'hand_l',[-.197863,.091305,.728654]),.00001)
  if(r.voice>.45)times.push(t)
  if(t>=1.45&&t<=8.55){
   assert.equal(r.pinch,1)
   near(top,[r.x,r.y,r.z],.00001)
   near(at(m,'ik_hand_gun',tool.pinch.roll),[r.x+.031113,r.y,r.z-.016109],.00001)
  }else assert.equal(r.voice,0)
 }
 assert(times.length>40)
 assert.equal(p.ritePose({...a,suit:{},handTool:''},2),null)
 assert.equal(p.ritePose({...a,handTool:'hammer'},2),null)
 assert.equal(p.ritePose({activity:'参拜'},2),null)
})
test('small reciprocal bows are staggered, quiet and distinct from ordinary shrine prayer',()=>{
 const p=livingRig(anim,h),rite={kind:'bow',elapsed:0,duration:3}
 const a={activity:'参拜',action:'参拜',journey:{},id:60003,role:'僧侣',rite}
 const b={...a,id:60204,role:'町人'}
 assert.equal(p.ritePose(a).bow,0)
 rite.elapsed=.29
 assert(p.ritePose(a).bow>0)
 assert.equal(p.ritePose(b).bow,0)
 rite.elapsed=1.18
 assert(p.ritePose(a).bow>p.ritePose(b).bow)
 for(const who of [a,b]){
  assert.equal(p.ritePose(who).voice,0)
  const m=p.sample(who,30)
  for(const [name,s] of [['l',-1],['r',1]]){
   const mark=at(m,'hand_'+name,[s*.275,.055,.808])
   assert(mark[2]<.91&&s*mark[0]>.18)
  }
 }
 rite.elapsed=3
 assert.equal(p.ritePose(b).bow,0)
 a.rite=null
 assert.equal(p.ritePose(a),null)
})
test('six alternating fitting-room side steps keep the palm on the scaled sliding handle',()=>{
 const p=livingRig(anim,h)
 p.compactLOD()
 for(const motion of ['开门','关门'])for(const [height,width] of [[.88,1.12],[1.12,.88],[1,1]]){
  const a={motion,sliding:true,id:39,height,width,x:15,y:12,lod:width===1?3:0}
  const world=q=>[q[0]*width,q[1]*width,q[2]*height]
  const delta=Math.max(-.0019,Math.min(.003,.016*.84/width-.014))
  let last,steps=0
  for(let f=0;f<=192;f++){
   const t=f/60,{open,opening,elapsed,offset,scale}=p.shutterDemo(a,t)
   const m=p.sample(a,t)
   if(t<3.2)assert.equal(opening,motion==='开门')
   if(elapsed>=.44&&elapsed<=2.2){
    const palm=world(at(m,'hand_r',[.231-delta,.065,.729]))
    near(palm,[(.24+1.42*(.5-open))*scale,.46*scale,1.16*scale],.00002)
   }
   const feet=['l','r'].map((side,j)=>world(at(m,'foot_'+side,[j?.103:-.103,.105,0])))
   assert(Math.abs(Math.min(...feet.map(q=>q[2])))<.0001)
   if(last){
    assert(Math.min(...feet.map((q,j)=>distance(q,last[j])))<.002)
    for(const [j,q] of feet.entries())if(q[2]>.025&&last[j][2]<=.025)steps++
   }
   if(!f)near([offset],[1.42*.84*(motion==='开门'?.5:-.5)])
   last=feet
  }
  assert.equal(steps,6)
  assert.deepEqual([a.x,a.y],[15,12])
 }
 assert.deepEqual(p.sample({motion:'开门'},.7).slice(),p.sample({motion:'开门',sliding:false},.7))
})
test('world-space sliding handle follows the real door on rotated lots and mirrored trajectories',()=>{
 const p=livingRig(anim,h)
 for(const angle of [-Math.PI,-.32,Math.PI*.5,2.93]){
  const width=.893,height=1.03,scale=.92476,z=.458,dz=.062
  const d=Math.sin(angle),c=Math.cos(angle)
  const a={width,height,angle,z,speed:0,strength:0,id:100}
  const travel=1.42*scale,delta=.016*scale/width-.014
  const pose=(opening,u)=>{
   const q=u*u*(3-2*u),progress=opening?q:1-q,elapsed=.44+1.76*u
   const x=194.5-d*travel*progress,y=-192+c*travel*progress
   const handle=[x+scale*(.24*d+.46*c),y+scale*(-.24*c+.46*d),z+1.16*scale+dz]
   Object.assign(a,{x,y,activity:opening?'开门':'关门',shutter:{opening,elapsed,duration:2.64,handle,travel,progress}})
   p.contacts(a,()=>z)
   const m=p.sample(a,13+elapsed)
   const world=([U,V,H])=>[x+width*(d*U+c*V),y+width*(-c*U+d*V),z+height*H]
   near(world(at(m,'hand_r',[.231-delta,.065,.729])),handle,.00002)
   return ['l','r'].map((side,j)=>world(at(m,'foot_'+side,[j?.103:-.103,.105,0])))
  }
  for(let i=0;i<=70;i++){
   const A=pose(true,i/70),B=pose(false,1-i/70)
   for(const j of [0,1])near(A[j],B[j],.0001)
  }
 }
})
test('ordinary arm swing follows opposite-foot timing and passes behind the torso',()=>{
 for(const actor of [{id:10082,age:39,temper:'和气'},{id:10005,age:41,temper:'谨慎'},{id:10017,age:67,temper:'寡言'}]){
  const y=[]
  for(let i=0;i<48;i++){
   const s=rig.sample({...actor,phase:i/48,strength:1,speed:1.24},i/48)
   y.push(at(s,'hand_r',[.264,.069,.739])[1])
  }
  assert(Math.min(...y)<-.03)
  assert(Math.max(...y)>.15)
  assert(y[24]>y[0]+.24)
 }
})
test('feet follow longitudinal grade and the high side of a door step, stationary probes are reused',()=>{
 const a={x:5,y:10,z:.15,angle:.9,height:.96,width:1.09,speed:1.17,phase:.06,strength:1}
 const c=Math.cos(a.angle),d=Math.sin(a.angle)
 let calls=0
 const grade=(x,y)=>{calls++;return .15+.19*(x-5)-.057*(y-10)}
 rig.contacts(a,grade)
 assert.equal(calls,6)
 rig.contacts(a,grade)
 assert.equal(calls,6)
 const pose=rig.sample(a,.12)
 for(const front of [-.076,.045,.121]){
  const [x,y,z]=at(pose,'foot_r',[.103,front,0])
  const u=a.x+(x*d+y*c)*a.width,v=a.y+(-x*c+y*d)*a.width
  assert(Math.abs(a.z+z*a.height-grade(u,v))<.00001)
 }
 a.x=a.y=a.z=a.angle=0;a.phase=.25
 const step=(x,y)=>x>.08?.18:0
 rig.contacts(a,step)
 assert.equal(a.pitchR,0);assert.equal(a.pitchL,0)
 near([a.contactR,a.contactL],[.18/.96,.18/.96])
 const swing=at(rig.sample(a,.9),'foot_l',[-.103,.105,0])
 assert(swing[2]*a.height>.206)
 a.strength=a.speed=0
 rig.contacts(a,step)
 for(const side of [-1,1]){
  const foot=at(rig.sample(a,.9),side>0?'foot_r':'foot_l',[.103*side,.105,0])
  assert(Math.abs(foot[2]*a.height-.18)<.0001)
 }
})
test('world height follows a tall sill both ways with a load and bounded terrain sampling',()=>{
 for(const direction of [-1,1]){
  const travel=enabled=>{
   const r=livingRig(anim,h)
   r.enableStride(enabled)
   const a={id:17,width:.968,height:.967,angle:direction===1?0:Math.PI,y:0,speed:1.04,strength:1,carry:true,handTool:'bolt',stride:1.25,lod:0}
   let calls,last,peak=0
   const ground=x=>{calls++;return x<0?.061:x<.035?.363:x<.32?.516:.441}
   for(let i=0;i<170;i++){
    const t=i/60
    a.x=direction*(t*1.04-1.05);a.z=ground(a.x);a.lastTick=t
    const phase=a.phase=.79+t*1.04/(a.stride*a.width)
    calls=0
    r.contacts(a,ground)
    assert(calls<=8)
    const skin=r.sample(a,t)
    assert.equal(a.phase,phase)
    assert(skin.every(Number.isFinite))
    const hip=a.z+a.height*at(skin,'pelvis',[0,0,.887])[2]
    if(last!==undefined)peak=Math.max(peak,Math.abs(hip-last))
    last=hip
    near(at(skin,'hand_r',[.264,.069,.739]),at(skin,'ik_hand_gun',[.236,.37,1.02]))
   }
   return peak
  }
  assert(travel(false)>.30)
  assert(travel(true)<.024)
 }
})
test('optional stride keeps the ordinary flat clip and equipment handoff isolated',()=>{
 const r=livingRig(anim,h),base=livingRig(anim,h)
 r.enableStride(true)
 for(const motion of ['行走','挑担','记账','锻打','侧卧']){
  const a={motion,lod:0,id:30}
  assert.deepEqual(r.sample(a,2.09),base.sample(a,2.09))
 }
 const a={id:44,width:1,height:1,x:0,y:0,z:0,angle:0,speed:0,strength:0,phase:0,lastTick:0,lod:0}
 const ground=()=>0
 for(let i=0;i<36;i++){
  a.lastTick=i/30;a.cart=i%9===0;a.x=i*.018;a.z=i%2?.38:0
  r.contacts(a,ground)
  assert(r.sample(a,a.lastTick).every(Number.isFinite))
 }
 r.enableStride(false)
 const b={...a,id:76}
 r.contacts(b,ground);base.contacts(b,ground)
 assert.deepEqual(r.sample(b,3),base.sample(b,3))
})
test('parasol runner and pivot track both hands while opening and closing',()=>{
 const r=livingRig(anim,h)
 assert(!r.presets.includes('撑伞'))
 r.enableParasols();r.enableParasols()
 assert.equal(r.presets.filter(name=>name==='撑伞').length,1)
 for(const lod of [0,1,2]){
  const a={motion:'撑伞',id:60300,lod}
  for(let i=0;i<=240;i++){
   const t=i/30,p=r.parasolDemo(t),skin=r.sample(a,t)
   const center=at(skin,'ik_hand_root',[.264,.069,.739])
   near(at(skin,'hand_r',[.2365,.053,.722]),center)
   if(p.open>0&&p.open<1){
    near(at(skin,'hand_l',[-.2335,.053,.7155]),at(skin,'ik_hand_root',[.264,.164+.368*p.open,.739]))
   }
  }
 }
 assert.equal(r.parasolDemo(0).open,0)
 assert.equal(r.parasolDemo(3).open,1)
 assert.equal(r.parasolDemo(7.3).open,0)
})
test('back-mounted umbrella leaves cargo socket available and never shears the bamboo',()=>{
 const r=livingRig(anim,h),a={id:60300,age:33,lod:0,parasol:{phase:'folded',open:0},handTool:'parasol'}
 let last
 for(let i=0;i<=72;i++){
  const p=a.parasol
  p.back=i/72;p.stowed=i===72
  if(p.stowed)a.handTool='bolt'
  const skin=r.sample(a,i/60),g=16*h.index.ik_hand_root
  const shaft=at(skin,'ik_hand_root',[.264,.069,.739])
  for(let j=g;j<g+12;j+=4)assert(Math.abs(Math.hypot(skin[j],skin[j+1],skin[j+2])-1)<1e-5)
  if(p.back<=.78)near(at(skin,'hand_r',[.2365,.053,.722]),shaft)
  if(last)assert(distance(last,shaft)<.027)
  if(p.stowed){
   near(shaft,at(skin,'spine_02',[.13,-.233,.915]))
   near(at(skin,'hand_r',[.264,.069,.739]),at(skin,'ik_hand_gun',[.236,.37,1.02]))
  }
  last=shaft
 }
})
test('silk transfers off both hands onto the belt and back without dropping the folded umbrella',()=>{
 const r=livingRig(anim,h)
 r.compactLOD()
 const a={id:62208,age:51,suit:{packed:'bolt'},handTool:'bolt',parasol:{phase:'folded',open:0,stowed:true,back:1}}
 for(const u of [0,.165,.375,.6,.75,1]){
  let first
  for(const phase of ['fasten','unfasten'])for(const lod of [0,1,2,3]){
   a.lod=lod;a.pack={item:'细绢',duration:1.45,phase,elapsed:1.45*(phase==='fasten'?u:1-u)}
   const skin=r.sample(a,3.41)
   if(!first)first=skin.slice()
   for(const side of [-1,1]){
    const suffix=side<0?'_l':'_r'
    const palm=at(skin,'hand'+suffix,[side*.264,.069,.739])
    if(u<=.6)near(palm,at(skin,'ik_hand_gun',[side*.236,.37,1.02]))
    const finger='middle_03'+suffix,b=16*h.index[finger]
    for(let j=b;j<b+16;j++)assert(Math.abs(skin[j]-first[j])<1e-5)
   }
   near(at(skin,'ik_hand_root',[.264,.069,.739]),at(skin,'spine_02',[.13,-.233,.915]))
   if(u===1)near(at(skin,'ik_hand_gun',[0,.37,1.02]),at(skin,'spine_02',[0,.302,1.05]))
  }
 }
})
test('a tied bolt leaves both hands free to carry the umbrella through runner travel',()=>{
 const r=livingRig(anim,h)
 const a={id:62208,age:51,handTool:'parasol',suit:{packed:'bolt'},pack:{item:'细绢',phase:'worn',duration:1.45,elapsed:1.45}}
 for(const u of [.25,.37,.52,.61,.74,.76])for(let k=0;k<12;k++){
  const p=a.parasol=r.parasolDemo(.75+1.68*u)
  const skin=r.sample(a,20+k*.33)
  near(at(skin,'ik_hand_gun',[0,.37,1.02]),at(skin,'spine_02',[0,.302,1.05]))
  near(at(skin,'hand_r',[.2365,.053,.722]),at(skin,'ik_hand_root',[.264,.069,.739]))
  near(at(skin,'hand_l',[-.2335,.053,.7155]),at(skin,'ik_hand_root',[.264,.164+.368*p.open,.739]))
 }
})
test('the buyer releases all three rolls onto the actual rear floor before ownership switches',()=>{
 const r=livingRig(anim,h)
 const a={id:62208,age:51,width:.878,height:1.003,angle:-3.11,x:-966.638,y:-326.143,z:.3051}
 const pack=a.pack={item:'细绢',phase:'store',duration:1.5,yaw:a.angle,anchor:[-967.14772,-326.1564,.3666]}
 for(const z of [.3666,.3051,0])for(const t of [.1,.55,.92,.959,.96,1,1.25,1.5]){
  a.z=z;pack.elapsed=t
  a.handTool=t<.96?'bolt':'';a.suit={packed:a.handTool}
  const skin=r.sample(a,t)
  for(const s of [-1,1]){
   const suffix=s<0?'_l':'_r'
   if(t<=.96)near(at(skin,'hand'+suffix,[s*.264,.069,.739]),at(skin,'ik_hand_gun',[s*.236,.37,1.02]))
   const foot=[s*.103,.105,0]
   near(at(skin,'foot'+suffix,foot),foot)
   if(t>=.92){
    const [x,y,k]=at(skin,'ik_hand_gun',[0,.37,.92])
    const c=Math.cos(a.angle),d=Math.sin(a.angle)
    near([a.x+a.width*(d*x+c*y),a.y+a.width*(d*y-c*x),a.z+a.height*k],pack.anchor)
   }
  }
 }
})
test('focus distributes one world turn after the idle to travelling graph fade',()=>{
 // Rounded 20 Hz R10003 departure. The full district run lives in motion-focus.cjs.
 const leads=[0,.90,.84,.77,.68,.65,.58,.48,.38,.27,.14,0,-.03]
 const replay=enabled=>{
  const r=livingRig(anim,h),a={id:10003,uid:'R10003',rank:1,angle:-Math.PI/2,phase:0,handTool:'',lod:0}
  r.enableFocus(enabled)
  const out=[]
  for(let i=-9;i<=20;i++){
   const t=12.05+i/20
   const angle=i<=0?-Math.PI/2:i<10?-Math.PI/2+.1875*i:i===10?.30:i===11?.31:.26
   a.turnRate=(angle-a.angle)*20;a.angle=angle;a.lastTick=t
   a.activity=i<=0?'歇脚':'结伴'
   a.eyeLead=leads[i]??0;a.look=Math.min(.52,a.eyeLead*4/3)
   a.strength=i<=5?0:Math.min(1,(i-5)*.17);a.phase+=a.strength/22
   const eye=r.focusEye(a,t)
   const skin=r.sample(a,t).slice()
   assert.equal(r.focusEye(a,t),eye)
   assert.equal(a.eyeLead,leads[i]??0)
   const yaw=k=>a.angle+Math.atan2(-skin[h.index[k]*16+4],skin[h.index[k]*16+5])
   const head=yaw('head'),chest=yaw('spine_03')
   out.push({i,eye,head,chest,skin,delta:out.length?(head-out.at(-1).head)*180/Math.PI:0})
  }
  return out
 }
 const old=replay(false),next=replay(true)
 for(const [i,r] of next.entries()){
  for(const bone of ['pelvis','thigh_l','calf_l','foot_l','foot_r','ik_foot_l','ik_foot_r']){
   const k=h.index[bone]*16
   assert(Number.isInteger(k))
   assert.deepEqual(r.skin.subarray(k,k+16),old[i].skin.subarray(k,k+16))
  }
  assert.equal(old[i].eye,undefined)
 }
 assert(Math.max(...old.map(f=>f.delta))>23)
 assert(Math.max(...next.map(f=>f.delta))<16)
 assert(next.find(f=>f.i===1).delta<11)
 assert(Math.min(...old.map(f=>f.delta))< -15)
 assert(Math.min(...next.map(f=>f.delta))> -2)
 const peak=next.find(f=>f.i===4)
 assert(peak.head>peak.chest&&peak.chest>-.82)
 assert(peak.eye>.32&&Math.abs(next.at(-1).eye)<.002)
})
test('partner gaze crosses the angle seam without a spin and recovers after a time cut',()=>{
 const r=livingRig(anim,h)
 r.enableFocus()
 const a={id:12,uid:'R12',rank:1,angle:Math.PI-.1,x:0,y:0,activity:'交谈',partner:'R13',turnRate:0,eyeLead:0}
 const b={x:Math.cos(a.angle),y:Math.sin(a.angle)}
 r.linkActors(new Map([[a.partner,b]]))
 let peak=0,head,chest,eye
 for(let i=0;i<27;i++){
  if(i===4){b.x=Math.cos(-Math.PI+.5);b.y=Math.sin(-Math.PI+.5)}
  const t=i/30
  eye=r.focusEye(a,t);peak=Math.max(peak,eye)
  const m=r.sample(a,t),yaw=k=>Math.atan2(-m[h.index[k]*16+4],m[h.index[k]*16+5])
  head=yaw('head');chest=yaw('spine_03')
  assert(head>-.06&&head<.66)
 }
 assert(peak>.15&&Math.abs(eye)<.002)
 assert(Math.abs(head-.6)<.04&&Math.abs(chest-.6*.29)<.01)
 b.x=Math.cos(a.angle);b.y=Math.sin(a.angle)
 assert(Math.abs(r.focusEye(a,3))<1e-6)
 assert(Math.abs(r.focusEye(a,0))<1e-6)
 r.enableFocus(false)
 assert.equal(r.focusEye(a,.01),undefined)
})
test('focus keeps the blink and speech tracks live at multiple rates and releases a passing neighbour',()=>{
 for(const hz of [12,20,30,60]){
  const r=livingRig(anim,h),raw=expressionController(),face=expressionController()
  r.enableFocus()
  const a={id:1,uid:'R1',rank:1,angle:0,x:0,y:0,activity:'点头',nodTo:'R2',turnRate:0,eyeLead:0}
  const b={x:2,y:0}
  r.linkActors(new Map([[a.nodTo,b]]))
  let before=0,blink=0,peak=0,delta=0
  for(let i=0;i<=hz*2;i++){
   const t=i/hz,direction=Math.min(Math.PI+.5,Math.max(0,(t-.17)*3.15))
   b.x=2*Math.cos(direction);b.y=2*Math.sin(direction)
   a.lastTick=t;a.eyeLead=Math.max(-.8,Math.min(.8,Math.atan2(b.y,b.x)))
   const eye=r.focusEye(a,t)
   const f=face.sample(0,t,1.7,true,eye,0,.3,t)
   const g=raw.sample(0,t,1.7,true,a.eyeLead,0,.3,t)
   assert.equal(f.blink,g.blink);assert.equal(f.jaw,g.jaw)
   assert.equal(f.gaze[1],g.gaze[1]);assert.deepEqual(f.weights,g.weights)
   blink=Math.max(blink,f.blink)
   delta=Math.max(delta,Math.abs(f.gaze[0]-g.gaze[0]))
   a.nod=f.nod;a.tilt=f.tilt
   const m=r.sample(a,t),k=h.index.head*16
   const head=Math.atan2(-m[k+4],m[k+5])
   if(i)assert(Math.abs(head-before)*hz<5.65)
   peak=Math.max(peak,head);before=head
  }
  assert(blink>.6&&delta>.45)
  assert(peak>.45&&Math.abs(before)<.06)
 }
})
test('a departing neighbour does not catch the same glance twice when the route bends back',()=>{
 const r=livingRig(anim,h)
 r.enableFocus()
 const a={id:1,uid:'R1',rank:1,angle:0,x:0,y:0,activity:'点头',nodTo:'R2',turnRate:0,eyeLead:0}
 const b={x:2,y:0}
 r.linkActors(new Map([[a.nodTo,b]]))
 const yaw=(i,direction)=>{
  b.x=2*Math.cos(direction);b.y=2*Math.sin(direction)
  a.lastTick=i/60;a.eyeLead=Math.min(.8,direction)
  const m=r.sample(a,a.lastTick),k=h.index.head*16
  return Math.atan2(-m[k+4],m[k+5])
 }
 let first=0,after=0,next=0
 for(let i=0;i<=50;i++){
  const head=yaw(i,i<15?.72:i<25?1.74:.97)
  if(i<15)first=Math.max(first,head)
  if(i>=44)after=Math.max(after,Math.abs(head))
 }
 assert(first>.38&&after<.06)
 a.activity='歇脚';yaw(51,0)
 a.activity='点头'
 for(let i=52;i<80;i++)next=Math.max(next,yaw(i,.72))
 assert(next>.38)
})
test('opt-in focus leaves equipment, work, floor poses and distant animation untouched',()=>{
 const original=livingRig(anim,h),enabled=livingRig(anim,h)
 enabled.enableFocus()
 for(const override of [{lod:2},{lod:3},{motion:'回头'},{handTool:'bucket'},{handTool:'hammer'},
  {rank:0},{restWeight:1},{cart:true},{carry:true},{activity:'参拜'},{work:.5},{parasol:{stowed:true}}]){
  const a={id:123,uid:'R123',rank:1,angle:.5,look:.45,eyeLead:.8,turnRate:3,strength:.78,...override}
  const b={...a}
  let first
  for(const t of [0,.09,.18]){
   a.phase=b.phase=t
   assert.equal(enabled.focusEye(a,t),undefined)
   const m=enabled.sample(a,t)
   assert.deepEqual(m,original.sample(b,t))
   if(!t)first=m.slice()
   if(a.lod>=2&&t)assert.notDeepEqual(m,first)
  }
 }
})
test('retarget sampled poses from the original 15 joint controller to named 68 joint rig',()=>{
 let source,raw
 const wrap={...anim,createPoseWriter(parents,bind){
  const writer=anim.createPoseWriter(parents,bind)
  source={parents,bind}
  return {write(skin,index,pose){raw=pose.slice();return writer.write(skin,index,pose)}}
 }}
 const old=original15(wrap)
 const names=['pelvis','spine_01','head','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r','upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r']
 const rest=new Float32Array(15*7)
 source.parents.forEach((p,i)=>{
  for(let k=0;k<3;k++)rest[i*7+k]=(p<0?0:source.bind[p*16+12+k])-source.bind[i*16+12+k]
  rest[i*7+6]=1
 })
 const samples=[]
 for(let f=0;f<30;f++){
  old.sample({id:7,phase:f/30,work:0,strength:1,speed:1.21,greet:0,look:0,lod:1},f/30)
  samples.push(...raw)
 }
 const clip=convert({...source,names,poses:samples,rest,unit:1,basis:[1,2,3]})
 binding.verify(clip.target)
 assert.equal(clip.frames,30)
 assert.equal(clip.mapped,15)
 assert.equal(clip.method,'local')
 for(let f=0;f<30;f++)for(let j=0;j<15;j++){
  const i=7*(f*h.n+h.index[names[j]])+3
  const k=7*(15*f+j)+3
  near(clip.pose.slice(i,i+4),samples.slice(k,k+4))
 }
})
test('convert centimetre Y-up, root travel, rest offsets and helper chain rotations',()=>{
 const joint=(x,y,z,a=0)=>[x,y,z,Math.sin(a/2),0,0,Math.cos(a/2)]
 const rest=[...joint(0,0,0),...joint(0,90,0),...joint(0,28,0,.52),...joint(0,26,0)]
 const step=[...joint(16,4,-127),...joint(0,87,0),...joint(0,28,0,.64),...joint(0,26,0,.14)]
 const spec={names:['Root','Hips','assist','Head'],parents:[-1,0,1,2],rest,unit:.01,basis:[1,-3,2],poses:[...rest,...step],map:{root:'Root',pelvis:'Hips',head:'Head'}}
 const clip=convert(spec)
 assert.equal(clip.method,'world')
 near(clip.root,[0,0,.16,1.27])
 const o=7*h.n,k=o+7*h.index.head
 near(clip.pose.slice(o,o+3),[0,0,.04])
 near(clip.pose.slice(o+7,o+10),[0,0,.857])
 near(clip.pose.slice(k+3,k+7),joint(0,0,0,.26).slice(3))
 assert.deepEqual(clip.ignored,['assist'])
 for(const invalid of [{poses:step.slice(1)},{basis:[1,1,3]},{unit:0},{scale:[1,2,1]},{parents:[-1,0,2,1]},{map:{head:'absent'}},{bind:new Float32Array(64)}])assert.throws(()=>convert({...spec,...invalid}))
})
test('CLI exports a fresh document, reports discarded translations and never overwrites a clip',()=>{
 const root=mkdtempSync(join(tmpdir(),'astra-r21-clip-'))
 const input=join(root,'in.json'),output=join(root,'out.json')
 const tool=fileURLToPath(new URL('./motion-retarget.cjs',import.meta.url))
 const run=()=>execFileSync(process.execPath,[tool,input,output],{stdio:'pipe'})
 try{
  const rest=[0,0,0,0,0,0,1,0,0,1.48,0,0,0,1]
  const frame=rest.slice()
  frame[1]=.6;frame[8]+=.02
  writeFileSync(input,JSON.stringify({names:['root','head'],parents:[-1,0],rest,poses:[...rest,...frame],basis:[1,2,3],unit:1}),{flag:'wx'})
  run()
  const saved=readFileSync(output),clip=JSON.parse(saved)
  binding.verify(clip.target)
  assert.equal(clip.pose.length,68*7*2)
  near(clip.root,[0,0,0,.6])
  assert.deepEqual(clip.omittedTranslations,['head'])
  assert.throws(run,/EEXIST/)
  assert.deepEqual(readFileSync(output),saved)
 }finally{
  for(const file of [input,output])if(existsSync(file))unlinkSync(file)
  rmdirSync(root)
 }
})
