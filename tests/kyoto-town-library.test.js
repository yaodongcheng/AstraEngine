import test from 'node:test'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import * as anim from '@astra/engine/animation'
import {humanoid} from '../tools/kyoto-actor/humanoid.js'
import {cityRigOrder} from '../tools/kyoto-living/rig-order.js'
import {townPlayer} from '../tools/kyoto-actor/town-player.js'
import {streetPeople} from '../tools/kyoto-actor/street-people.js'
import {faceDetail,shijoCast,shijoContact,shijoFace,shijoLips,shijoPauses,shijoReaction,shijoLaughPose,travellerKind} from '../tools/kyoto-actor/shijo-life.js'
import {bodyPalette} from '../tools/kyoto-actor/shijo-body.js'
import {shijoAimRig} from '../tools/kyoto-actor/shijo-focus.js'

// Independent synthetic keys. No private package or renderer required.
const {human}=cityRigOrder(humanoid())
test('attention rotates intact spine branches and compensates the eyes after the head',()=>{
 const rig=shijoAimRig(human,[null],[{model:0,part:1,shape:[.03,.08,1.55,1.47]}])
 const p=new Float32Array(human.n*16)
 for(let k=0;k<p.length;k+=16)p[k]=p[k+5]=p[k+10]=p[k+15]=1
 const before=p.slice()
 const f={weight:1,yaw:.67,pitch:0,body:{yaw:0},torso:{yaw:.18,pitch:0},head:{yaw:.39,pitch:0}}
 rig.turn(p,0,f)
 const yaw=name=>{const i=16*human.index[name];return Math.atan2(-p[i+4],p[i+5])}
 assert(Math.abs(yaw('head')-.57)<1e-6)
 for(const side of ['l','r']){
  assert(Math.abs(yaw('hand_'+side)-.18)<1e-6)
  const off=16*human.index['foot_'+side]
  assert.deepEqual(p.slice(off,off+16),before.slice(off,off+16))
 }
 const a={kind:0,scale:1,emotion:{gaze:0,lift:0}}
 rig.eyes(p,a,{focus:f,range:20,height:1.55,driftX:0,driftY:0})
 assert(Math.abs(a.emotion.gaze*.31+.10)<.01)
})
test('one motion, two proportions: the adjusted palette matches native FK with new bind offsets',()=>{
 const {parents,bind,n,index,rest}=human
 const centres={neck_01:[0,-.01,1.37],head:[0,.01,1.49],upperarm_l:[-.14,0,1.31],
  lowerarm_l:[-.21,0,1.08],hand_l:[-.21,.06,.84],thigh_r:[.076,.005,.918]}
 const adapt=bodyPalette(human,centres)
 const other=bind.slice()
 for(const [key,xyz] of Object.entries(centres))other.set(xyz.map(v=>-v),16*index[key]+12)
 const base=anim.createPoseWriter(parents,bind),target=anim.createPoseWriter(parents,other)
 const a=new Float32Array(n*16),b=a.slice()
 for(const angle of [0,.15,-.31,.57,0]){
  const pose=rest.slice()
  for(let i=1;i<n;i++){
   pose[7*i+3+i%3]=Math.sin(angle*i/n)
   pose[7*i+6]=Math.cos(angle*i/n)
  }
  base.write(a,0,pose)
  for(let i=1;i<n;i++)for(let axis=0;axis<3;axis++){
   const shift=j=>bind[16*j+12+axis]-other[16*j+12+axis]
   pose[7*i+axis]+=shift(i)-shift(parents[i])
  }
  target.write(b,0,pose)
  adapt(a)
  assert(a.every((v,i)=>Math.abs(v-b[i])<2e-6))
 }
 assert.throws(()=>bodyPalette(human,{missing:[0,1,2]}),/Invalid body joint/)
})
const names='静立 观察 回头 转身 起步 停步 行走 小跑 奔跑 侧移 行礼 点头 交谈 指向 让路 围观 惊讶 避火 蹲下 弯腰 坐下 起身 正坐 盘坐 打盹 挑担 搬箱 搬运米袋 推车 提桶 取水 泼水 扫地 研药 锻打 锄地 记账 称米 展扇 展开绢布 整理货物 拿取 交接 开门 关门 侧卧 诵念 互礼 撑伞'.split(' ')
function bank(){
 const aliases={交谈:['招呼'],惊讶:['恐惧'],拿取:['放置']}
 const frames=[]
 const clips=names.map((name,i)=>{
  for(const k of [0,1,2]){
   const pose=human.rest.slice()
   pose[0]=i+k*.25
   frames.push(Buffer.from(pose.buffer))
  }
  return {name,aliases:aliases[name]||[],frames:3,duration:2,speed:name==='行走'?1.18:0}
 })
 return {manifest:{clips},data:gzipSync(Buffer.concat(frames)).toString('base64')}
}

test('street crowds retain independent playback, conversation turns and pause across all densities',()=>{
 const speeds={行走:1.18,小跑:1.84,搬箱:.89,搬运米袋:.92,提桶:1.01}
 const clips=names.map(name=>({name,duration:2,speed:speeds[name]||0}))
 for(const count of [18,36,54]){
  const sim=streetPeople({clips},()=>0,()=>true,count)
  assert.equal(sim.actors.length,count)
  const movers=sim.actors.filter(a=>a.role==='traveller')
  assert.equal(movers.length,sim.info.travellers)
  const pair=sim.actors.filter(a=>a.lead&&!a.stock)[0]
  const listener=sim.actors[pair.partner-1]
  const speakers=new Set()
  for(let i=0;i<250;i++){
   sim.tick(.04)
   assert.ok(pair.speech<0||listener.speech<0)
   for(const a of [pair,listener])if(a.speech>=0)speakers.add(a.id)
  }
  assert.equal(speakers.size,2)
  assert.ok(movers.every(a=>a.travelled>0&&Number.isFinite(a.motionTime)))
  assert.ok(new Set(movers.map(a=>a.motionTime)).size>1)
  const before=structuredClone(sim.actors)
  sim.paused=true
  sim.tick(.04)
  assert.deepEqual(sim.actors,before)
 }
})

function market(n){
 const speeds={行走:1.18,小跑:1.84,搬箱:.89,搬运米袋:.92,提桶:1.01}
 const clips=names.map(name=>({name,duration:2,speed:speeds[name]||0}))
 return streetPeople({clips},()=>0,()=>true,n,{assign:shijoCast,traveller:travellerKind,sourced:true})
}
test('pedestrians yield, hold, then resume by distance without dropping carried props',()=>{
 for(const carrying of [false,true]){
  const s=market(36)
  const a=s.actors.find(a=>a.role==='traveller'&&!a.stalls&&a.heading===0&&(carrying?a.motion==='搬箱':a.motion==='行走'))
  const viewer=[a.x+1.55,a.y]
  const seen=new Set()
  for(let i=0;i<220;i++){
   s.tick(.04,viewer)
   seen.add(a.motion)
   assert.ok(a.x<=viewer[0]-.86+1e-5)
  }
  const at=a.travelled
  s.tick(.35,viewer)
  assert.equal(a.travelled,at)
  if(carrying)assert.deepEqual([...seen],['搬箱'])
  else assert.deepEqual([...seen],['行走','停步','让路','静立'])
  s.tick(.1)
  assert.equal(a.motion,carrying?'搬箱':'起步')
  s.tick(1.8)
  assert.ok(a.travelled>at+.6)
  assert.equal(a.motion,carrying?'搬箱':'行走')
 }
})
test('shop visits turn toward the stalls, release the lane and maintain independent merchant cycles',()=>{
 for(const n of [18,36,54]){
  const s=market(n),visitors=s.actors.filter(a=>a.stalls)
  const observed=new Set(),customer=s.actors.find(a=>a.partner&&s.actors[a.partner-1].stock)
  const replies=new Set()
  assert.ok(visitors.length)
  for(let i=0;i<1800;i++){
   s.tick(.04)
   for(const a of visitors){
    observed.add(a.motion)
    assert.ok(Number.isFinite(a.motionTime)&&a.motionTime>=0&&a.motionTime<2)
    if(['行礼','围观'].includes(a.motion)&&a.motionTime<.8){
     assert.ok(a.heading-a.angle>1)
     assert.equal(a.advance,0)
    }
   }
   if(customer){
    replies.add(customer.motion)
    const seller=s.actors[customer.partner-1]
    assert.equal(seller.motion,seller.stock)
   }
  }
  assert.ok(visitors.every(a=>a.travelled>20))
  for(const m of ['行走','停步','起步'])assert.ok(observed.has(m))
  assert.ok(observed.has('围观')||observed.has('行礼'))
  if(n>=36)assert.deepEqual(replies,new Set(['观察','指向','点头','行礼']))
 }
})

test('six cast roles, asynchronous facial responses and measured stride stay on library clips',()=>{
 const duration={交谈:5.2,点头:Math.PI/2,指向:4}
 const speeds={行走:1.18,小跑:1.84,搬箱:.89,搬运米袋:.92,提桶:1.01}
 const clips=names.map(name=>({name,duration:duration[name]||2,speed:speeds[name]||0}))
 const cast={assign:shijoCast,traveller:travellerKind}
 for(const n of [18,36,54]){
  const s=streetPeople({clips},()=>0,()=>true,n,cast)
  const pair=s.actors.slice(s.info.travellers,s.info.travellers+6)
  assert.deepEqual(pair.map(a=>a.kind),[0,1,2,3,4,5])
  assert(s.actors.every(a=>a.kind<4||!['搬箱','称米','搬运米袋','提桶'].includes(a.motion)))
  const smiles=[],states=new Set()
  let blink=0,knit=0,opened=0,point=false
  for(let i=0;i<340;i++){
   s.tick(.04)
   for(const [k,a] of pair.entries()){
    const f=shijoFace(a,s.actors,s.clock)
    states.add(f.status)
    assert(Math.abs(f.gaze)<=1&&Math.abs(f.lift)<=1)
    if(k===4&&a.motion==='指向')point=true
    if(k>=2)continue
    assert(a.speech<0||s.actors[a.partner-1].speech<0)
    if(f.status==='大笑'&&smiles[k]==null)smiles[k]=s.clock
    blink=Math.max(blink,f.blink);knit=Math.max(knit,f.frown);opened=Math.max(opened,f.jaw)
    // Only the shared laughter window can open the listener's jaw.
    if(a.speech<0&&(s.clock<4||s.clock>6.55))assert.equal(f.jaw,0)
   }
  }
  assert(point&&blink>.95&&knit>.7&&opened>.8)
  assert(smiles[1]-smiles[0]>.45)
  for(const label of ['说话','会意','大笑','疑惑','倾听'])assert(states.has(label))
  const snapshot=structuredClone(s.actors)
  s.paused=true;s.tick(.5)
  assert.deepEqual(s.actors,snapshot)
 }
})

test('portrait preview labels select the matching facial controls',()=>{
 const controls=['blink','jaw','smile','question','frown']
 for(const [i,[status,active]] of [
  ['中性',[]],['眨眼',['blink']],['张口',['jaw']],['微笑',['smile']],
  ['大笑',['jaw','smile']],['疑惑',['question']],['皱眉',['frown']]
 ].entries()){
  const f=shijoFace({previewMood:i+1},[],0)
  assert.equal(f.status,status)
  assert.deepEqual(controls.filter(key=>f[key]>0),active)
 }
})

test('a smile precedes the listener opening their mouth and decays after the last laugh',()=>{
 const listener={partner:2,lead:false,speech:-1,angle:0,x:0,y:0,z:0,scale:1}
 const actors=[listener,{x:1,y:0,z:0,scale:1}]
 for(const seed of [.8,2.9,4.55,8.5]){
  listener.seed=seed
  const samples=Array.from({length:331},(_,i)=>shijoFace(listener,actors,3.8+i*.01))
  const start=samples.findIndex(f=>f.jaw>.05),end=samples.findLastIndex(f=>f.jaw>.05)
  assert(samples[start-20].smile>.4&&samples[end+10].smile>.32)
  const peaks=samples.filter((f,i)=>f.jaw>.5&&f.jaw>samples[i-1].jaw&&f.jaw>samples[i+1].jaw)
  assert.equal(peaks.length,1)
  assert(samples.every(f=>f.jaw>=0&&f.jaw<=1&&f.smile>=0&&f.smile<=1))
  assert(samples.some(f=>f.smile>.9&&f.blink===0))
  const breath=shijoFace(listener,actors,4.71+.088*Math.sin(seed)+.9)
  assert(breath.smile>.6&&breath.squeeze>.52&&breath.squeeze<.85)
  assert(samples.some(f=>f.pitch>.12&&f.smile>.85))
  assert(samples.every(f=>f.pitch>=0&&f.pitch<.21&&Math.abs(f.roll)<.08))
  for(const f of [samples[0],samples.at(-1)])assert(f.pitch===0&&f.roll===0)
 }
 const preview=m=>shijoFace({previewMood:m},[],0)
 assert(preview(4).smile<preview(5).smile)
 assert.equal(preview(5).blink,0)
})

test('all 30 reaction loops resolve on the portrait clock and return to rest',()=>{
 const names=new Set()
 for(let id=1;id<=30;id++){
  const a={previewMood:id+7,moodStart:10,seed:3.12}
  const start=shijoFace(a,[],10)
  names.add(start.status)
  let extent=0
  for(let i=0;i<=60;i++){
   const f=shijoReaction(id,i/25,a.seed)
   const replay=shijoFace(a,[],12.4+i/25)
   assert.equal(replay.status,f.status)
   for(const [name,value] of Object.entries(f)){
    if(name==='status')continue
    assert(Number.isFinite(value)&&Math.abs(value)<=1,name)
    if(!i||i===60)assert(Math.abs(value)<1e-6,name)
    assert(Math.abs(value-(replay[name]??0))<1e-6,name)
    extent=Math.max(extent,Math.abs(value))
   }
  }
  assert(extent>.05)
 }
 assert.equal(names.size,30)
 const pose=(id,t)=>shijoReaction(id,t,1.23)
 assert(pose(6,.65).squeeze>.8&&pose(6,1.22).squeeze<.6&&pose(6,1.6).squeeze<.3)
 assert(pose(6,1.22).smile>.7&&pose(6,1.22).jaw<.39)
 assert(pose(12,.53).jaw===0&&pose(12,.53).blink>.6)
 assert(pose(18,.45).gaze>0&&pose(18,1.48).gaze<0)
 assert(pose(30,.17).wide>pose(30,.17).jaw)
})

test('anger holds eye contact, and the small smiles and the nose wrinkle keep the lips together',()=>{
 for(const seed of [0,1.8,3.4,5.9]){
  const at=(id,t)=>shijoReaction(id,t,seed)
  const track=id=>Array.from({length:241},(_,i)=>at(id,i/100))
  const anger=track(3),playful=track(4),proud=track(17),dislike=track(5),happy=track(1)
  for(const frames of [anger,playful,proud,dislike,happy]){
   assert(frames.every(f=>f.jaw===0&&Math.abs(f.skew??0)<.5))
  }
  assert(anger.every(f=>!f.wide&&!f.gaze))
  assert(anger.slice(45,125).every(f=>f.frown>.94&&f.press>.45&&f.lift>0&&f.pitch<0))
  assert(at(30,.45).wide>.8&&at(30,.45).jaw>.7)
  assert(Math.abs(dislike[24].gaze)>.5&&dislike[24].flare===0)
  assert(dislike.every(f=>Math.abs(f.skew)<.12&&f.drop<.3&&Math.abs(f.part+.8*f.flare)<1e-6))
  const wink=playful.filter(f=>f.wink>.5)
  assert(wink.length>=8&&wink.length<24&&wink.every(f=>f.smile>.45&&!f.blink))
  assert(proud[40].question>.4&&proud[60].skew>.3&&proud[125].skew<.2&&proud[125].pitch>.06)
  assert(happy[85].squeeze>.45&&happy[85].smile>.7&&happy[185].smile>0&&!happy[185].squeeze)
 }
})

test('one jaw arc per laugh in the portrait and both dialogue roles, repeated laughter only on request',()=>{
 function oneArc(jaw){
  const top=jaw.indexOf(Math.max(...jaw))
  assert(top>0&&top<jaw.length-1&&jaw[top]>.48)
  assert(Math.abs(jaw[0])<1e-12)
  assert.equal(jaw.at(-1),0)
  for(let i=1;i<jaw.length;i++)assert(i<=top?jaw[i]>=jaw[i-1]:jaw[i]<=jaw[i-1])
 }
 for(const seed of [0,.4,1.53,3.2,4.66,6.17]){
  const preview=laughStyle=>Array.from({length:481},(_,i)=>shijoFace({
   previewMood:13,seed,playOnce:true,laughStyle
  },[],i/100).jaw)
  oneArc(preview())
  assert(Math.max(...preview('轻笑'))<.16)
  const twice=preview('连续大笑')
  assert.equal(twice.filter((v,i)=>v>.4&&twice[i-1]<=.4).length,2)
  for(const lead of [true,false])for(const turn of [0,1,2]){
   const actor={seed,lead,speech:lead?1:-1,partner:2,x:0,y:0,z:0,angle:0,scale:1}
   const actors=[actor,{x:1,y:0,z:0,scale:1}]
   const start=turn*(10.4+Math.PI)+(lead?4:4.71)+.088*Math.sin(seed)
   oneArc(Array.from({length:150},(_,i)=>shijoFace(actor,actors,start+.01*i).jaw))
  }
 }
})

test('mouth settles before relief returns to eye contact and polite smiles stay closed',()=>{
 for(const seed of [0,1.3,4.4]){
  const f=t=>shijoReaction(28,t,seed)
  assert(f(.28).inner>0&&f(.6).jaw>.3)
  assert(f(.89).blink===1&&f(.89).smile===0)
  assert(f(1.32).jaw===0&&f(1.32).blink>0)
  assert(f(1.78).blink===0&&f(1.78).squeeze===0&&f(1.78).smile<.3)
  for(let i=0;i<=60;i++)assert.equal(shijoReaction(12,i/25,seed).jaw,0)
 }
})
test('disposition survives both sides of a conversation and never loops back to neutral',()=>{
 for(const attitude of [1,-1])for(const fps of [25,60]){
  const c={},a={address:c,x:0,y:0,z:0,scale:1,angle:0,seed:2.4}
  let starts=0,spoken=0,blinks=0,listens=0
  for(let i=0;i<fps*65;i++){
   const speaking=c.talking
   shijoContact(c,a,[1.3,0,1.6],1/fps,attitude,'auto')
   const f=shijoFace(a,[],i/fps)
   if(i>fps){
    if(attitude>0)assert(f.smile>.5&&!f.frown)
    else assert(f.frown>.8&&!f.smile)
   }
   if(!speaking&&c.talking)starts++
   if(f.jaw>.4)spoken++
   if(f.blink>.8)blinks++
   if(!c.talking&&c.voice<.001){assert(f.jaw<.001);listens++}
  }
  assert(starts>=9&&blinks>10&&spoken>fps&&listens>10*fps)
 }
})

test('contact uses the view cone and hysteresis, turns can be interrupted without losing attitude',()=>{
 const c={},a={address:c,x:0,y:0,z:0,scale:1,angle:0,seed:1.2}
 const step=(x,frames=1,mood=1,turn='speak')=>{
  for(let i=0;i<frames;i++)shijoContact(c,a,[x,0,1.55],.04,mood,turn)
 }
 step(-1,10);assert(!c.seen)
 step(2,40);assert(c.seen&&c.talking&&c.mood>.99)
 step(2.7);step(3,4);assert(c.talking)
 step(2,10,1,'listen');assert(!c.talking&&c.voice<.001&&c.mood>.99)
 step(2,1,-1);assert(c.mood>0&&c.mood<1)
 step(2,35,-1);assert(c.mood<-.99&&c.talking)
 const paused={...c}
 shijoContact(c,a,[2,0,1.55],0,1,'listen')
 assert.deepEqual(c,paused)
 step(-1,8,-1);assert(!c.seen&&!c.talking)
 step(2,40,0);assert(c.weight<.01&&Math.abs(c.mood)<.01&&!c.seen)
})

test('dubbed jaws follow audio time, including seeks and silence, independently of mood',()=>{
 const bytes=Uint8Array.of(0,0,0, 204,0,0, 51,255,0, 0,0,204, 0,0,0)
 for(const t of [-1,NaN,.16,9])assert.deepEqual(shijoLips(bytes,t),{jaw:0,pout:0,seal:0})
 assert.deepEqual(shijoLips(bytes,.06),{jaw:.5,pout:.5,seal:0})
 for(const mood of [-1,1,2]){
  const dub={bytes,time:.04,start:.04,end:.16}
  const a={address:{dub},x:0,y:0,z:0,angle:0,kind:1,scale:1,seed:0}
  shijoContact(a.address,a,[1.2,0,1.6],1.5,mood,'listen')
  const speak=t=>shijoFace(a,[],t)
  assert.equal(speak(3).jaw,.8)
  assert.equal(speak(50).jaw,.8)
  assert(speak(3).status.startsWith(mood===2?'担心':mood<0?'带怒':'含笑'))
  dub.time=.12
  assert.equal(speak(4).jaw,0)
  assert.equal(speak(4).press,.8)
  dub.time=.08
  assert.equal(speak(4).pout,1)
  dub.time=.2
  shijoContact(a.address,a,[1.2,0,1.6],.04,mood,'listen')
  assert.equal(speak(5).jaw,0)
  assert(speak(5).status.endsWith('倾听'))
 }
})
test('voiced pauses release the jaw without erasing a consonant or restarting after playback',()=>{
 const bytes=new Uint8Array(3*32)
 bytes.set([130,120,0,90,80,0,40,30,0],3)
 bytes.set([0,0,205,120,0,0,80,0,0,20,0,0],3*12)
 const gaps=shijoPauses(bytes)
 assert.equal(gaps.length,2)
 assert.equal(gaps[1].until,Infinity)
 const sealed=bytes.slice()
 sealed.set([0,0,205],3*15)
 assert.equal(shijoPauses(sealed).length,1)
 const opening=[]
 for(const mood of [-1,1,2]){
  const dub={bytes,gaps,start:.04,end:.64,time:.16}
  const c={dub},a={address:c,x:0,y:0,z:0,angle:0,kind:1,scale:1,seed:0}
  const step=dt=>shijoContact(c,a,[1.2,0,1.6],dt,mood,'listen')
  const face=()=>shijoFace(a,[],2)
  step(2)
  assert(face().jaw>.23&&face().pout>0)
  dub.time=.48
  assert.equal(face().jaw,0)
  assert.equal(face().press,205/255)
  dub.time=.64
  step(.04)
  const end=face().jaw
  assert(end>.3&&face().status.endsWith('倾听'))
  dub.time=.96
  const late=face().jaw
  assert(late>0&&late<end)
  opening.push(late)
  c.dub=null
  c.tail={gap:gaps[1],time:.96}
  step(0)
  assert.equal(face().jaw,late)
  let previous=late
  for(let i=0;i<100;i++){
   step(.02)
   const current=face().jaw
   assert(current<=previous+.00001&&previous-current<.02)
   previous=current
  }
  assert.equal(previous,0)
  assert(!c.tail)
 }
 assert(opening[0]<opening[1]&&opening[1]<opening[2])
})
test('screen-space face detail fades continuously through both bands',()=>{
 assert.deepEqual([0,24,36,48,60,72,96,120,512].map(faceDetail),[0,0,.5,1,1,1,1.5,2,2])
 for(let i=1;i<256;i++){
  const step=faceDetail(i)-faceDetail(i-1)
  assert(step>=0&&step<=.063)
 }
})
test('relaxed closure, a short blink, smile squint and pain have different lid pressure',()=>{
 const tracks=[28,12,6,9].map(id=>Array.from({length:61},(_,i)=>shijoReaction(id,i/25)))
 const [relief,polite,laugh,pain]=tracks
 const closed=frames=>frames.filter(f=>f.blink>=.99)
 assert(closed(relief).length>=5&&closed(relief).length>closed(polite).length)
 assert(closed(polite).length>=1)
 assert(closed(relief).every(f=>f.squeeze===0&&f.frown===0))
 assert(pain.some(f=>f.blink>.99&&f.squeeze>.6&&f.frown>.9))
 assert(!closed(laugh).length&&laugh.some(f=>f.squeeze>.8&&f.smile>.9))
})
test('laugh holds the animated head pivot on adult and child rigs without moving other joints',()=>{
 const h=human.index.head*16
 assert.equal(h,48*16)
 const pivot=(m,p)=>[0,1,2].map(i=>m[h+12+i]+p.reduce((v,x,j)=>v+m[h+4*j+i]*x,0))
 const f=shijoFace({previewMood:5,seed:1.8},[],0)
 for(const p of [[0,0,1.479],[0,.008,1.48]]){
  const pose=human.bind.slice()
  pose.set([0,1,0,0,-1,0,0,0,0,0,1,0,.25,.11,.35,1],h)
  const saved=pose.slice(),a=pivot(saved,p)
  shijoLaughPose(pose,p,0,0)
  assert.deepEqual(pose,saved)
  shijoLaughPose(pose,p,f.pitch,f.roll)
  assert.deepEqual(pose.slice(0,h),saved.slice(0,h))
  assert.deepEqual(pose.slice(h+16),saved.slice(h+16))
  assert(pose[h+6]>.1)
  for(const [i,x] of pivot(pose,p).entries())assert(Math.abs(x-a[i])<1e-6)
  for(const j of [0,4,8])assert(Math.abs(Math.hypot(...pose.slice(h+j,h+j+3))-1)<1e-6)
 }
})

test('all labels select the authored keys and seek independently of live state',async()=>{
 const p=await townPlayer(anim,human,bank()),a={cart:true,turnRate:2,phase:.3,speed:3}
 for(const motion of p.presets){
  a.motion=motion;a.motionTime=.5
  const pose=p.sample(a,1)
  assert.equal(pose[12],names.indexOf(a.libraryClip)+.125)
  assert.equal(a.libraryFrame,.5)
 }
 assert.equal(p.clips.get('交谈'),p.clips.get('招呼'))
 assert.equal(p.clips.get('恐惧'),p.clips.get('惊讶'))
 assert.equal(p.clips.get('放置'),p.clips.get('拿取'))
 assert.throws(()=>p.sample({motion:'missing'},0),/Unknown town motion/)
 const incomplete=bank()
 incomplete.manifest.clips.pop()
 await assert.rejects(townPlayer(anim,human,incomplete),/Incomplete/)
})

test('route transitions, station work, hand props and social events use bank clips',async()=>{
 const p=await townPlayer(anim,human,bank())
 const a={speed:0,phase:0}
 for(const [time,speed,name] of [[0,0,'静立'],[.1,.4,'起步'],[.5,1.21,'行走'],[.6,1.8,'小跑'],[.7,3,'奔跑'],[.8,0,'停步'],[1.4,0,'静立']]){
  a.speed=speed;p.sample(a,time)
  assert.equal(a.libraryClip,name)
 }
 for(const [actor,name] of [
  [{turnRate:3},'转身'],[{handTool:'pole',carry:true},'挑担'],[{station:{kind:'rice'}},'称米'],
  [{shutter:{opening:false,elapsed:.42}},'关门'],[{rite:{kind:'chant',elapsed:1,duration:10}},'诵念'],
  [{parasol:{phase:'open'},handTool:'parasol',speed:1,phase:.5},'撑伞'],[{exchange:{elapsed:1}},'交接'],
  [{activity:'逃跑',speed:3},'避火'],[{restWeight:1,restStyle:'盘坐'},'盘坐'],[{speech:0},'交谈']
 ]){
  assert(p.sample(actor,1).every(Number.isFinite))
  assert.equal(actor.libraryClip,name)
 }
})
