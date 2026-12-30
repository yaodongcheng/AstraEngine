// Generate visual speech rhythm from written lines. There is no speech track.
function speechBeats(line,id,limit=6){
 const stop=/[，、。？！；：…]/u,beats=[]
 let stamp=.056,i=0
 for(const ch of line){
  if(stop.test(ch)){stamp+=ch==='，'||ch==='、'?.144:.207;continue}
  if(!ch.trim())continue
  const seed=ch.codePointAt(0)+id*19+i*41
  const duration=.143+seed%13*.0049
  const accent=!i||i%4===2?.13:0
  beats.push({start:stamp,duration:duration*1.21,opening:.38+.036*(seed%10)+accent,
   rounded:'屋布路竹主户处回走吗好包'.includes(ch)?1:.18,seal:'米布门买明帮忙铺'.includes(ch)?.28:0})
  stamp+=duration;i++
 }
 const rate=Math.min(1,limit/(stamp+.17))
 for(const b of beats){b.start*=rate;b.duration*=rate}
 return {beats,end:rate*stamp}
}
function spokenPose(plan,t){
 let jaw=0,purse=0
 if(t>=0&&t<plan.end+.11)for(const b of plan.beats){
  if(b.start>t)break
  const u=(t-b.start)/b.duration
  if(u>1)continue
  const p=Math.max(0,(u-b.seal)/(1-b.seal))
  const weight=Math.sin(Math.PI*p)**1.54
  jaw=Math.max(jaw,b.opening*weight)
  purse=Math.max(purse,b.rounded*weight)
 }
 return [jaw,purse]
}
function prayerFace(f,r){
 if(!f.near||!r)return
 const close=Math.max(0,Math.min(1,r.eyes||0)),chant=r.chant||0
 const emphasis=Math.max(0,Math.min(1,r.voice||0))
 const w=Math.min(1,chant+(r.bow||0))
 if(w<=0)return
 f.gaze[0]*=1-.92*w
 f.gaze[1]=f.gaze[1]*(1-w)-.38*w
 f.blink=Math.max(f.blink,close)
 f.jaw=f.jaw*(1-w)+.43*emphasis*chant*f.gain
 f.weights[0]*=1-.78*w
 f.weights[1]*=1-.85*w
 f.weights[2]*=1-.71*w
 f.weights[3]=f.weights[3]*(1-w)+chant*(.07+.27*emphasis)
 f.tilt*=1-.93*w
}
function socialFace(a,f,sim,eye,headZ){
 if(!f.near||a.motion||sim.mode!=='life'||sim.fitting){a.cue=null;return}
 const C=a.cue??={stamp:sim.clock,line:'',end:0,mix:0,emotion:'',blend:new Float32Array(4)}
 const now=sim.clock,dt=Math.max(0,Math.min(.1,now-C.stamp))
 const act=a.activity,alarm=act==='避火'||act==='恐惧'||act==='逃跑'||act==='惊讶'
 const aid=!!a.rescue||act==='围观',work=a.station||a.inspection||a.exchange||a.work>.32
 let line='',time=-1,limit=6,listen=false,target=null
 if(sim.talk===a){
  line=sim.offer(a).line
  time=a.replyTime??a.speech
  if(line!==C.line||time<C.previous)C.offset=C.line&&time>=C.previous?time:0
  C.previous=time
  time-=C.offset||0
  target=eye[2]
 }else if(sim.chat?.person===a){
  line=sim.chat.text;time=now-sim.chat.since;target=eye[2]
 }else if(a.chatUntil>now){
  const heard=sim.encounters?.actions?.overhear(a)
  if(heard){
   const b=sim.byId.get(a.partner||a.relation)
   if(b)target=b.z+1.55*b.height
   listen=heard.speaker!==a
   if(!listen){line=heard.text;time=a.speech;limit=1.6}
  }
 }else if(act==='报更'){line='夜深了，小心火烛。';time=a.speech;limit=1.77}
 else if(a.greet>.25&&a.greetTime<1.55&&!a.rank){line='请进。';time=a.greetTime;target=eye[2]}
 if(line!==C.line||limit!==C.limit){
  C.line=line;C.limit=limit
  C.plan=line?speechBeats(line,a.id,limit):null
 }
 const [jaw,purse]=C.plan?spokenPose(C.plan,time):[0,0]
 const engaged=time>=0&&C.plan&&time<C.plan.end+.14
 const warm=a.temper==='和气'||a.visits>1||a.bond?.phase
 const question=line.endsWith('？')&&engaged
 const serving=sim.basket?.pending?.uid===a.uid
 const slope=1-Math.exp(-dt*11)
 const calm=!!(a.sleep>.15||a.restWeight>.5)
 C.emotion=alarm?'受惊':aid?'紧张':calm?'困倦':serving||work?'专注':listen?'倾听':question?'询问':engaged?'应答':target!=null?'等候':'平常'
 const mood=alarm?[0,.91,.55,.52]:aid?[0,.37,.83,.5]:calm?[.035,0,.08,.1]:serving||work?[.02,.09,.47,.19]:
  listen?[warm?.45:.14,.25,.05,.06]:question?[warm?.38:.06,.77,.15,.24]:
  engaged?[warm?.71:a.temper==='谨慎'?.14:.4,.33,.07,.07]:target!=null?[warm?.32:.12,.1,.09,.04]:
  [.05+.04*Math.sin(now+a.id),.09,Math.min(.34,a.strength*.29),.055]
 for(let j=0;j<4;j++){
  C.blend[j]+=(mood[j]-C.blend[j])*slope
  f.weights[j]=C.blend[j]
 }
 f.weights[3]=Math.min(1,f.weights[3]+.44*purse)
 f.weights[0]*=1-.42*purse
 const breath=alarm?.33+.17*Math.cos(8*now+a.id):aid?.15:0
 f.jaw=f.gain*Math.max(jaw,breath)
 const pause=listen?Math.sin(Math.PI*Math.min(1,Math.max(0,(a.speech-1.87)/.68)))**2:0
 const drop=serving||work?.44:0
 const gaze=target!=null?Math.min(.47,Math.max(-.48,(target-headZ)*1.4)):0
 f.gaze[1]=Math.min(1,Math.max(-1,.4*f.gaze[1]+(gaze-drop)*f.gain))
 f.nod+=f.gain*(-.081*pause-.036*jaw-.052*drop)
 f.tilt+=f.gain*(question?.039:alarm?-.055:0)
 C.stamp=now;C.elapsed=time;C.listen=listen;C.jaw=f.jaw
}
