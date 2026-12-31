// Cast assignments are independent of facial animation and of clip sampling.
export function shijoCast(a,k){
 a.kind=k
 a.scale=[1.02,.947,.961,.902,.706,.676][k]*(.989+.022*(a.seed%1))
 a.hat=''
 a.suit=[(k+1)%2,k%2,k>=4?1:0]
 a.coat=[[.71,.97,1.4,.86],[2.12,.76,.52,.94],[1.01,.98,.68,.88],[1.63,1.34,.98,.96],[.52,1.29,1.76,.96],[2.45,.58,.49,.94]][k]
 a.trousers=[[.61,.66,.77,.85],[.85,.45,.54,.9],[.74,.68,.62,.89],[.48,.83,.94,.93],[.43,.56,.85,.9],[.92,.51,.58,.89]][k]
}
export function travellerKind(id,motion){
 if(motion==='小跑')return id%2?4:5
 if(motion==='行走')return [2,3,1,4,0,5,3,1][id%8]
 return motion==='提桶'?1:0
}
// Rotate the sampled head about its own rest joint, preserving the world
// position of the joint and the motion of every other bone. Column major.
export function shijoLaughPose(pose,head,pitch,roll){
 if(!pitch&&!roll)return
 const h=48*16
 const c=Math.cos(pitch),s=Math.sin(pitch),u=Math.cos(roll),v=Math.sin(roll)
 const [x,y,z]=head
 for(let i=h;i<h+3;i++){
  const a=pose[i],b=pose[i+4],d=pose[i+8]
  const back=b*c+d*s,top=d*c-b*s
  pose[i]=u*a-v*top
  pose[i+4]=back
  pose[i+8]=v*a+u*top
  pose[i+12]+=(a-pose[i])*x+(b-pose[i+4])*y+(d-pose[i+8])*z
 }
}
// 2.4 s study loops, keyed in local time. Keep the performance labels in
// reference order. Only context-appropriate tracks are sampled in the street.
const shijoStudies=[
 ['开心'],
 ['悲伤',{lift:-.76,inner:.80,drop:.54,pitch:-.11},{inner:1,drop:.83,press:.8,squeeze:.39,roll:-.05}],
 ['生气'],
 ['俏皮'],
 ['嫌弃'],
 ['大笑'],
 ['噘嘴',{gaze:.74,lift:-.18,pout:.57},{pout:.95,drop:.38,press:.52,pitch:-.06,gaze:.48}],
 ['不适',{frown:.42,lift:-.6,jaw:.18},{squeeze:.64,pitch:-.13,roll:.06,frown:.81,press:.75}],
 ['吃痛',{blink:1,squeeze:.72,flare:1,frown:1,jaw:.7,pitch:-.13,roll:.11},{squeeze:.58,press:1,frown:.7,drop:.23}],
 ['眩晕',{gaze:-.8,roll:.14,jaw:.4,inner:.42},{gaze:.76,squeeze:.55,jaw:.32,roll:-.14,pitch:.06}],
 ['厌恶',{gaze:.92,frown:.55,press:.53},{gaze:.83,frown:.8,drop:.42,squeeze:.35,skew:-.38,pitch:-.045}],
 ['礼貌笑'],
 ['平静',{gaze:-.11,lift:.05},{gaze:.06,lift:-.09}],
 ['紧张',{inner:.75,wide:.44,gaze:.68,press:.86,pitch:-.04},{gaze:-.47,brow:.3,inner:.47,jaw:.48,pout:.51,pitch:.062}],
 ['出神',{gaze:.26,jaw:.18,lift:.17},{gaze:.43,lift:.28,squeeze:.21,pitch:.046}],
 ['羞怯',{pitch:-.08,roll:.086,lift:.45,smile:.25},{gaze:.37,lift:-.82,pitch:-.16,roll:.12,smile:.37,squeeze:.28}],
 ['得意'],
 ['困惑',{gaze:.73,lift:.32,question:.67,jaw:.36},{gaze:-.5,question:.91,frown:.59,roll:.092,drop:.31,inner:.3}],
 ['乖巧',{pitch:-.096,lift:.68,brow:.26,wide:.41},{pitch:-.1,lift:.65,wide:.5,smile:.16,pout:.39}],
 ['专注',{frown:.35,pitch:-.04,lift:.19},{frown:.58,pitch:-.079,lift:.27,squeeze:.17,press:.36}],
 ['思索',{gaze:-.73,lift:.5,question:.62,jaw:.19,roll:.05},{gaze:.13,lift:.1,inner:.57,press:.48,skew:.29,roll:-.07}],
 ['怀疑',{question:.75,frown:.48,jaw:.34,wide:.22},{question:.83,frown:.81,squeeze:.44,gaze:.49,roll:-.1,pitch:.054,skew:-.45}],
 ['疲倦',{jaw:.58,squeeze:.53,inner:.4,pitch:.095},{jaw:.12,squeeze:.71,lift:-.66,pitch:-.115,roll:-.07}],
 ['烦躁',{blink:1,flare:.84,press:.91,frown:.8},{squeeze:.36,gaze:.85,press:.73,skew:-.38,roll:.08,pitch:.1}],
 ['尴尬',{gaze:-.76,wide:.26,smile:.27,skew:.43},{gaze:.62,lift:-.48,press:.55,inner:.27,roll:.055,pitch:-.08}],
 ['好奇',{lift:-.39,gaze:.65,brow:.48,wide:.31},{gaze:.47,roll:.14,question:.57,jaw:.2,pitch:-.077,lift:-.22}],
 ['落寞',{inner:.37,drop:.26,gaze:.17},{inner:.48,drop:.52,gaze:-.51,lift:-.51,pitch:-.062,squeeze:.21}],
 ['释然'],
 ['严肃',{press:.58,pitch:.042,lift:-.11},{frown:.45,press:.74,pitch:.06,lift:-.2}],
 ['惊讶',{wide:1,brow:.95,jaw:.95,pout:.67,pitch:.088,roll:-.06},{wide:.68,brow:.68,gaze:.71,pout:.55,roll:.049}]
]
function faceEase(t){
 const x=Math.min(1,Math.max(0,t))
 return x*x*(3-2*x)
}
function laughTrack(u,seed,style='大笑'){
 const {cos,sin}=Math
 const ramp=(a,b)=>faceEase((u-a)/(b-a))
 const wave=(a,b,c,d)=>ramp(a,b)*(1-ramp(c,d))
 const side=cos(seed)>=0?1:-1
 const repeat=style==='连续大笑',soft=style==='轻笑'
 // One continuous jaw arc. The cheeks lead, the head follows the jaw
 // and the smile remains as the lips meet. A second arc is opt-in only.
 const peak=.36+.035*sin(seed*1.34)
 const main=wave(0,peak,peak,repeat?.79:1.12+.07*cos(seed))
 const echo=1.15+.09*sin(seed)
 const again=repeat?wave(.8,echo,echo,1.68):0
 const hold=wave(-.34,.21,repeat?1.27:.88,2.04)
 const eyes=wave(-.12,.33,.47,1.16)
 const energy=soft?.56:1
 return {
  smile:energy*hold*(.79+.18*main+.14*again),
  jaw:(soft?.14:.96)*main+(.69+.08*cos(seed))*again,
  pitch:(soft?.032:.174+.022*sin(seed))*wave(-.02,.48,.49,1.37)+.044*again,
  roll:energy*side*.061*wave(.1,.72,.8,1.79),
  squeeze:energy*(.23*hold+(.69+.046*sin(seed))*eyes+.46*again*(1-eyes)),
  blink:energy*.38*wave(.31,.39,.41,.56),
  lift:-.23*energy*eyes,gaze:side*.17*wave(.41,.78,1.04,1.61),
  inner:.18*main*energy,brow:.13*main*energy,skew:side*.14*wave(.34,.68,.83,1.74),flare:.12*main*energy
 }
}
// Separate envelopes so the mouth can settle before the gaze returns.
function reactionTrack(id,t,seed){
 const wave=(a,b,c,d)=>faceEase((t-a)/(b-a))*faceEase((d-t)/(d-c))
 const side=Math.cos(seed)>=0?1:-1
 // Gaze and brow lead. A held mouth shape should not hold the lids shut
 // or keep pulling one corner away from the rest of the lip.
 if(id===3){
  const stare=wave(.03,.32,1.28,2.18)
  const set=wave(.17,.57,1.37,2.24)
  return {
   frown:stare,inner:-.36*stare,squeeze:.21*wave(.13,.47,1.09,1.96),
   press:.73*set,drop:.23*set,flare:.11*wave(.38,.7,.89,1.55),
   pitch:-.06*wave(.21,.72,1.28,2.28),lift:.43*wave(.12,.61,1.29,2.2)
  }
 }
 if(id===5){
  const recoil=wave(.27,.67,.86,1.72)
  return {
   gaze:-.68*wave(.02,.24,1.19,1.76),question:.29*wave(.12,.4,.55,1.09),
   frown:.39*recoil,squeeze:.37*recoil,flare:.33*recoil,
   // Counter upper-lip travel during the nose wrinkle to keep lip contact.
   part:-.264*recoil,pout:.12*recoil,drop:.25*recoil,skew:-.09*recoil,
   press:.47*wave(.17,.52,1.21,1.95),
   pitch:.087*recoil,roll:.058*wave(.25,.79,1.08,2.08),lift:-.25*recoil
  }
 }
 if(id===4)return {
  gaze:side*.29*wave(.04,.23,.32,.62),question:.4*wave(.12,.42,.52,.92),
  smile:.55*wave(.19,.82,1.16,2.23),squeeze:.25*wave(.39,.84,.98,1.65),
  drop:.06*wave(.22,.8,1.14,2.08),
  wink:wave(.74,.85,.89,1.07),roll:.081*wave(.32,.93,1.07,1.91),
  pitch:-.045*wave(.48,.94,1.01,1.63),lift:.14*wave(.49,.82,1.13,1.54)
 }
 if(id===17)return {
  question:.58*wave(.05,.33,.54,1.29),smile:.46*wave(.16,.67,1.13,2.15),
  skew:.45*wave(.13,.55,.87,1.48),squeeze:.28*wave(.36,.86,1.09,1.79),
  pitch:.087*wave(.38,.94,1.11,1.99),lift:-.32*wave(.43,.93,1.17,1.85),
  roll:-.037*wave(.28,.86,.99,1.74),gaze:side*.2*wave(.13,.34,.58,1.13)
 }
 if(id===1){
  const warmth=wave(.09,.75,1.09,2.29)
  return {
   brow:.21*wave(.02,.24,.29,.76),smile:.85*warmth,drop:.12*warmth,
   squeeze:.6*wave(.13,.68,.96,1.84),
   pitch:.06*wave(.26,.84,.93,1.44)-.036*wave(1.15,1.51,1.56,2.21),
   roll:side*.038*wave(.37,1.02,1.15,2.05)
  }
 }
 if(id===12)return {
  gaze:side*.16*wave(.05,.26,.41,.93),lift:-.21*wave(.24,.47,.58,.93),
  smile:.48*wave(.09,.66,1.03,2.23),skew:.11*side*wave(.19,.5,.72,1.33),
  blink:wave(.39,.49,.52,.68),squeeze:.14*wave(.27,.68,.95,1.59),
  pitch:-.067*wave(.23,.64,.71,1.36),roll:side*.03*wave(.35,.78,.98,1.86)
 }
 return {
  inner:.38*wave(0,.21,.36,.9),lift:-.41*wave(.04,.36,.95,1.78),
  jaw:.38*wave(.18,.55,.74,1.24),pout:.17*wave(.27,.62,.76,1.12),
  blink:wave(.49,.76,.96,1.41),
  pitch:.086*wave(.06,.58,.69,1.23)-.059*wave(.76,1.39,1.46,2.31),
  roll:side*.027*wave(.8,1.42,1.5,2.36),smile:.24*wave(.94,1.52,1.72,2.39)
 }
}
export function shijoReaction(id,t,seed=0){
 const [status,first,last]=shijoStudies[id-1]
 const f={status,smile:0,blink:0,jaw:0,gaze:0,lift:0,pitch:0,roll:0,question:0,frown:0,squeeze:0}
 if(id===6)return Object.assign(f,laughTrack(t-.34,seed))
 if(!first)return Object.assign(f,reactionTrack(id,t,seed))
 const fast=id===30||id===9
 for(const [i,pose] of [first,last].entries()){
  for(const key in pose){
   const delay=key==='gaze'||key==='wide'||key==='lift'?0:key==='pitch'||key==='roll'?.16:.08
   const x=t-delay
   const cross=faceEase((x-.69)/.48)
   const w=faceEase(x/(fast?.21:.42))*(1-faceEase((x-1.58)/.64))
   f[key]=(f[key]||0)+w*(i?cross:1-cross)*pose[key]
  }
 }
 if([2,14,23].includes(id)){
  f.blink=faceEase((t-1.15)/.13)*faceEase((1.63-t)/.16)
 }
 return f
}
// Fade in projected pixels, not world metres. Keep a continuous band on
// both sides of the detail boundary so a moving camera never snaps a face.
export function faceDetail(pixels){
 return faceEase((pixels-24)/24)+faceEase((pixels-72)/48)
}
// One state per addressed actor. Advance in simulation time, never per
// camera pass. The caller supplies the interlocutor's eye and disposition.
export function shijoContact(c,a,eye,dt,attitude,turn){
 if(dt<=0)return
 const {sin,cos,hypot,atan2,min,max,exp}=Math
 const dx=eye[0]-a.x,dy=eye[1]-a.y,d=hypot(dx,dy)
 const height=a.z+(a.eyeHeight??(a.kind>=4?1.59:1.56))*a.scale
 const bearing=atan2(dx*sin(a.angle)-dy*cos(a.angle),dx*cos(a.angle)+dy*sin(a.angle))
 const elevation=atan2(eye[2]-height,d)
 // Different entry and exit limits keep small player movements from
 // restarting a greeting. A brief loss of contact preserves the turn.
 const visible=attitude!==0&&d>.18&&d<(c.seen?2.85:2.35)&&
  Math.abs(bearing)<(c.seen?.91:.73)&&Math.abs(elevation)<.82
 c.lost=visible?0:(c.lost??0)+dt
 c.seen=visible||!!(attitude&&c.seen&&c.lost<.24)
 if(c.tail){
  c.tail.time+=dt
  if(!c.seen||c.dub||turn!=='listen'||c.tail.time>c.tail.gap.start+1.8)c.tail=null
 }
 c.age=c.seen?(c.age||0)+dt:0
 const approach=(from,to,rate)=>to+((from??0)-to)*exp(-dt*rate)
 c.weight=approach(c.weight,c.seen?1:0,c.seen?6:4)
 c.mood=approach(c.mood,c.seen&&attitude!==2?attitude:0,c.seen?4.3:4)
 c.care=approach(c.care,c.seen&&attitude===2?1:0,c.seen?4.3:4)
 const limit=x=>max(-1,min(1,x))
 c.look=approach(c.look,visible?limit(bearing*2.7):0,13)
 c.up=approach(c.up,visible?limit(elevation*3):0,11)
 const talking=c.seen&&(c.dub?c.dub.time>=c.dub.start&&c.dub.time<c.dub.end:
  c.age>.52&&(turn==='speak'||(turn==='auto'&&c.age>.95&&(c.age-.95)%6.7<4.3)))
 c.line=talking?(c.talking?c.line+dt:0):0
 c.talking=talking
 c.voice=approach(c.voice,talking?1:0,talking?15:24)
 if(!talking&&c.voice<.001)c.voice=0
}
// 25 Hz unsigned jaw, lip rounding and closure. Sample the playback clock
// directly so seeking, pauses and frame drops do not accumulate lip drift.
export function shijoLips(bytes,seconds){
 const x=seconds*25,i=Math.floor(x),k=3*i
 if(!Number.isFinite(x)||i<0||k+5>=bytes.length)return {jaw:0,pout:0,seal:0}
 const mix=j=>(bytes[j]+(bytes[j+3]-bytes[j])*(x-i))/255
 return {jaw:mix(k),pout:mix(k+1),seal:mix(k+2)}
}
// Only all-zero rests count. A bilabial seal also has zero jaw travel,
// but carries pressure and must never be replaced with an open mouth.
export function shijoPauses(bytes){
 const gaps=[],n=bytes.length/3
 const rest=i=>!(bytes[3*i]||bytes[3*i+1]||bytes[3*i+2])
 for(let i=0;i<n;){
  if(!rest(i)){i++;continue}
  const first=i
  while(i<n&&rest(i))i++
  if(first<3||i-first<5)continue
  const k=(first-3)*3
  if(bytes[k]<50||Math.max(bytes[k+2],bytes[k+5],bytes[k+8])>64)continue
  gaps.push({start:(first-3)/25,until:i===n?Infinity:(i-1)/25,
             jaw:bytes[k]/255,pout:bytes[k+1]/255})
 }
 return gaps
}
function speechOpening(phase){
 return (.52+.26*Math.sin(phase*22)+.18*Math.cos(phase*13))*(.12+.88*faceEase(.95+Math.sin(phase*5.21)))
}
function addressedFace(a,t,pose){
 const {sin,cos,max,min,atan2,hypot}=Math
 const c=a.address,p=t+a.seed,w=c.weight
 const warm=max(0,c.mood),angry=max(0,-c.mood),care=c.care||0
 const breath=sin(p*1.68),stress=cos(p*2.67)
 const lips=c.dub?shijoLips(c.dub.bytes,c.dub.time):null
 let jaw=lips?lips.jaw:.82*c.voice*speechOpening(p)
 let round=lips?.pout??0,relax=0
 // Finish the final vowel on the audio clock, then let the jaw settle
 // more slowly than the rounding. Do not replay speech during a pause.
 const time=c.dub?.time??c.tail?.time
 const gap=c.dub?c.dub.gaps?.find(g=>time>=g.start&&time<g.until):c.tail?.gap
 if(gap){
  const age=time-gap.start
  const duration=1.29+.38*care-.36*angry
  const loose=min(gap.jaw,.245+.048*care-.018*angry)
  relax=(1-faceEase((age-.25)/(duration-.25)))*faceEase((gap.until-time)/.14)
  jaw=max(jaw,relax*(loose+(gap.jaw-loose)*(1-faceEase(age/.29))))
  round=max(round,gap.pout*(1-faceEase(age/.24)))
  relax*=faceEase(age/.2)
 }
 const blinkPhase=(p+.14*sin(.97*p))%(3.68+.45*cos(a.seed))
 const blink=max(c.shiftBlink??0,faceEase(blinkPhase/.071)*faceEase((.211-blinkPhase)/.14))
 const pitch=.013*breath+.012*c.voice*stress+.012*warm-.055*angry-.047*care
 const h=48*16+4,clamp=x=>max(-1,min(1,x))
 const yaw=pose?atan2(pose[h],pose[h+1]):0
 const tilt=pose?atan2(pose[h+2],hypot(pose[h],pose[h+1])):0
 return {
  status:c.seen?(care>Math.abs(c.mood)?'担心':c.mood>0?'含笑':'带怒')+(c.talking?'说话':'倾听'):'静候',
  smile:warm*(.69+.042*breath+.044*(1-c.voice)-.13*jaw-.19*round),
  frown:angry*(.92+.055*stress)+.24*care,inner:-.31*angry+care*(.76+.12*stress),question:0,
  squeeze:warm*(.38+.05*breath)+angry*(.17+.04*stress)+(c.focus?angry*(.15+.05*breath):0),
  wide:c.focus?care*(.27+.08*breath):0,
  press:max(lips?.seal??0,angry*.7*(1-faceEase(jaw/.26))*(1-.85*relax)),pout:round,
  drop:.09*warm+(.22*angry+.32*care)*(1-jaw),
  flare:.065*angry,blink,jaw,part:.31*jaw+.16*relax,pitch,roll:.014*sin(p*1.17)*w+.06*care,
  gaze:c.focus?c.driftX:clamp(c.look-w*2.65*yaw+.06*sin(2.06*p)+.027*stress),
  lift:c.focus?c.driftY:clamp(c.up-w*2.8*tilt-2.4*pitch+.23*angry+.04*cos(p*1.29))
 }
}
export function shijoFace(a,actors,t,pose){
 if(a.address)return addressedFace(a,t,pose)
 if(a.previewMood){
  const m=a.previewMood
  if(m>=8){
   const elapsed=t-(a.moodStart??0)
   const local=a.playOnce?Math.min(2.4,elapsed):elapsed%2.4
   const style=a.laughStyle
   if(m===13&&(style==='轻笑'||style==='连续大笑')){
    return {status:style,question:0,frown:0,...laughTrack(local-.34,a.seed,style)}
   }
   return shijoReaction(m-7,local,a.seed)
  }
  return {blink:m===2?1:0,smile:m===5?1:m===4?.53:0,jaw:m===3?1:m===5?.92:0,question:+(m===6),frown:+(m===7),gaze:0,lift:0,
   pitch:m===5?.178:0,roll:m===5?.03:0,squeeze:m===5?.86:m===4?.11:0,status:['','中性','眨眼','张口','微笑','大笑','疑惑','皱眉'][m]}
 }
 const {sin,cos,min,max,atan2,hypot}=Math
 const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
 const windowed=(u,v,f=.35)=>ease((beat-u)/f)*ease((v-beat)/f)
 const other=a.partner?actors[a.partner-1]:null
 const cycle=2*(5.2+Math.PI/2)
 const elapsed=t+(a.offset||0)
 const turn=Math.floor(elapsed/cycle)
 const beat=elapsed-turn*cycle
 const phase=t+a.seed
 const close=phase%(3.07+.94*sin(a.seed))
 const blink=ease(close/.066)*ease((.21-close)/.144)
 const working=a.stock||['搬箱','搬运米袋','提桶','扫地'].includes(a.motion)
 let smile=0,question=0,laugh=0,frown=working?.29:0
 let gaze=.27*sin(phase*1.5)+.16*cos(phase*.72),lift=working?-.47:-.05
 let jaw=0,pitchBack=0,roll=0,status=working?'专注':'张望'
 let detail={squeeze:working?.1:0}
 let authored=0
 if(other){
  const dx=other.x-a.x,dy=other.y-a.y
  const across=dx*sin(a.angle)-dy*cos(a.angle),ahead=dx*cos(a.angle)+dy*sin(a.angle)
  const look=working?.44:1
  // Subtract the sampled head direction so a nod doesn't carry the eyes
  // away from the listener. Joint 48 is the head on the pinned 68-bone rig.
  const h=48*16+4
  const yaw=pose?atan2(pose[h],pose[h+1]):0
  const pitch=pose?atan2(pose[h+2],hypot(pose[h],pose[h+1])):0
  gaze=look*(atan2(across,ahead)-yaw)*2.65+.09*sin(phase*3)
  lift=look*2.8*(atan2((other.eyeHeight??1.55)*other.scale-(a.eyeHeight??1.55)*a.scale+other.z-a.z,hypot(dx,dy))-pitch)-(1-look)*.55
  const shopping=a.stock||other.stock
  const first=a.lead
  const take=first?beat:beat-cycle/2
  let speak=a.speech>=0?ease(take/.26)*ease((5.2-take)/.36):0
  if(!shopping){
   question=first?windowed(7.2,9.6):windowed(.65,2.98)
   frown=first?windowed(8.24,9.5):.83*windowed(1.33,2.66)
   // The smile leads the first exhale and outlasts the jaw opening.
   const start=(first?4:4.71)+.088*sin(a.seed)
   const u=beat-start
   const response=laughTrack(u,a.seed+turn*1.81)
   // Hand off speech before the laugh, including on softer dialogue turns.
   speak*=1-windowed(start-.2,start+1.66,.2)
   const carry=windowed(start-.24,start+1.45,.34)
   response.squeeze+=.48*carry*(1-response.squeeze)
   response.inner+=.14*carry
   response.smile*=1-.14*carry*(1-response.jaw)
   // Do not repeat the same full laugh every time the dialogue loops.
   const strength=turn%3===0?1:turn%3===1?.54:.74
   for(const key of Object.keys(response))response[key]*=strength
   const listen=shijoReaction(18,beat-(first?7.18:.62))
   const aside=shijoReaction([12,16,21,26,28][((a.kind??0)+turn)%5],beat-10.13,a.seed)
   if(aside.status==='释然'||aside.status==='礼貌笑')authored=windowed(10,11.94,.27)
   pitchBack=response.pitch
   roll=response.roll+listen.roll+aside.roll
   laugh=response.jaw
   smile=max(first?.27*windowed(.2,4.45):.43*windowed(2.63,5.65),
    response.smile,aside.smile,(first?.31:.23)*windowed(first?9.9:9.3,12.94,.82),.36*windowed(4.7,7.1))
   gaze+=.69*listen.gaze+.68*aside.gaze
   lift+=listen.lift+.78*aside.lift
   question=max(.67*question,listen.question,aside.question)
   detail={...response,blink:max(aside.blink,response.blink),squeeze:response.squeeze+aside.squeeze,
    inner:response.inner+(listen.inner||0)+(aside.inner||0),pout:aside.pout,
    drop:listen.drop,wide:aside.wide,press:aside.press,skew:response.skew+(aside.skew||0)}
   // A listener can part their lips without following the speaker's jaw.
   detail.part=max(listen.jaw,aside.status==='释然'?aside.jaw*(1-speak):0)
   if(aside.pitch)pitchBack=aside.pitch
  }else{
   detail=shijoReaction(12,beat-9.43,a.seed)
   authored=windowed(9.35,10.58,.32)
   smile=detail.smile
   roll=detail.roll
   pitchBack=detail.pitch
   gaze+=detail.gaze
   lift+=detail.lift
  }
  const syllable=speechOpening(phase)
  jaw=max(speak*syllable*(1-ease((smile-.55)/.34)),laugh)
  status=smile>.67?'大笑':speak>.1?'说话':working?'专注':question>.25?'疑惑':smile>.28?'会意':'倾听'
 }
 const clamp=x=>min(1,max(-1,x))
 // A spontaneous blink should not immediately follow an authored one.
 const eyelids=detail.blink||0
 const automatic=blink*(1-ease((smile-.55)/.27))*(1-authored)
 return {...detail,blink:max(automatic,eyelids),smile,jaw,question,frown,pitch:pitchBack,roll,gaze:clamp(gaze+.055*sin(phase*8)),lift:clamp(lift+.05*sin(phase*4)-pitchBack*1.9),status}
}
