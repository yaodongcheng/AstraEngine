import {plantStep} from './plant-step.js'
import {plantCart} from './plant-cart.js'
// R21. Root translation and distance belong to the controller. One normalized
// phase covers a full stride. Right foot strike = integer, left = half integer.
export function livingRig(anim,human,emit,postPose){
 const {sin,cos,PI,hypot,max,min,acos,atan2}=Math
 const {index:id,n,rest,bind,parents}=human
 if(n!==68||human.up!=='Z'||human.forward!=='+Y'||human.unit!==1)throw Error('R21 human bind required')
 const writer=anim.createPoseWriter(parents,bind),skin=new Float32Array(16*n),pose=rest.slice()
 // Only on distant levels. Rest-only twist, finger and helper chains have
 // the same effective skinning matrix as their first animated ancestor.
 // Leave the original 68-slot palette intact for geometry and attachments.
 function compact(){
  const map=[],idx=[],use=[]
  for(let j=0;j<human.n;j++){
   if(/_twist_|^(ik_|pinky_|thumb_|middle_|ring_|index_)/.test(human.names[j]))idx[j]=idx[parents[j]]
   else{idx[j]=map.length;map.push(j)}
   use.push(16*idx[j])
  }
  const b=new Float32Array(16*map.length),p=new Float32Array(7*map.length),m=new Float32Array(16*map.length)
  for(let k=0;k<map.length;k++)b.set(bind.subarray(16*map[k],16*map[k]+16),16*k)
  const writer=anim.createPoseWriter(map.map(i=>parents[i]<0?-1:idx[parents[i]]),b)
  return {count:map.length,write(){
   for(let k=0;k<map.length;k++){
    const start=map[k]*7
    for(let j=0;j<7;j++)p[k*7+j]=pose[start+j]
   }
   writer.write(m,0,p)
   for(let k=0;k<use.length;k++){
    const start=use[k]
    for(let j=0;j<16;j++)skin[k*16+j]=m[start+j]
   }
  }}
 }
 let compactWriter=null
 function compactLOD(enable=true){
  compactWriter=enable?compactWriter||compact():null
  return compactWriter?.count??n
 }
 const limbs=['l','r'].map((suffix,i)=>{
  const j=name=>id[name+'_'+suffix]
  // The calf twist can sit between calf and foot in the palette.
  const legSlots=['thigh','calf','foot'].map(name=>7*j(name))
  function saveLeg(){
   const saved=new Float32Array(21)
   for(let b=0;b<3;b++)for(let k=0;k<7;k++)saved[b*7+k]=pose[legSlots[b]+k]
   return saved
  }
  function restoreLeg(saved){
   for(let b=0;b<3;b++)for(let k=0;k<7;k++)pose[legSlots[b]+k]=saved[b*7+k]
  }
  return {j,s:i?1:-1,saveLeg,restoreLeg,arm:anim.createLimbIK(parents,j('hand')),pole:[i?.414:-.414,.002,.824],legIK:anim.createLimbIK(parents,j('foot'))}
 })
 const bound=x=>min(1,max(0,x))
 const tau=PI*2
 // Same X, Z, Y argument order as townRig.
 function turn(b,x,z=0,y=0){
  const i=b*7+3,s=sin(x*.5),c=cos(x*.5),u=sin(z*.5),v=cos(z*.5),k=sin(y*.5),l=cos(y*.5)
  pose[i]=s*v*l-c*u*k;pose[i+1]=s*u*l+c*v*k;pose[i+2]=c*u*l-s*v*k;pose[i+3]=c*v*l+s*u*k
 }
 const presets=['静立','观察','回头','转身','起步','停步','行走','小跑','奔跑','侧移','行礼','点头','交谈','招呼','指向','让路','围观','惊讶','恐惧','避火','蹲下','弯腰','坐下','起身','搬箱','搬运米袋','推车','提桶','取水','泼水','扫地','研药','锻打','锄地','记账','称米','展扇','展开绢布','整理货物','拿取','放置','交接','开门','关门']
 const tools={'搬箱':'crate','搬运米袋':'sack','提桶':'bucket','取水':'bucket','泼水':'bucket','扫地':'broom','研药':'pestle','锻打':'hammer','锄地':'hoe','记账':'ledger','展开绢布':'bolt','称米':'masu','展扇':'fan'}
 const speeds={'行走':1.18,'小跑':1.84,'奔跑':3.14,'推车':.85,'搬箱':.89,'搬运米袋':.92,'提桶':1.01,'避火':2.82}
 presets.splice(presets.indexOf('搬箱'),0,'挑担')
 presets.splice(presets.indexOf('挑担'),0,'正坐','盘坐','打盹')
 presets.push('侧卧')
 tools['挑担']='pole';speeds['挑担']=1.02
 function enableRites(){
  if(!presets.includes('诵念'))presets.push('诵念','互礼')
  return presets
 }
 function enableParasols(){
  if(!presets.includes('撑伞'))presets.push('撑伞')
  tools['撑伞']='parasol'
  return presets
 }
 function parasolDemo(time){
  const t=time%8,phase=t<.75?'folded':t<2.43?'opening':t<5.78?'open':t<7.10?'closing':'folded'
  const elapsed=t-(t<.75?0:t<2.43?.75:t<5.78?2.43:t<7.10?5.78:7.10)
  const duration=phase==='opening'?1.68:phase==='closing'?1.32:0
  const u=duration?elapsed/duration:0
  const progress=phase==='open'?1:phase==='folded'?0:phase==='opening'?u:1-u
  return {phase,elapsed,duration,open:ease((progress-.25)/.51)}
 }
 // During opening, lift the ferrule away from the face and work the
 // sliding collar with the free hand. Bring the shaft back over the
 // shoulder only after that hand lets go. Closing retraces the grip.
 function approachCollar(t){
  // Ease into and out of a constant-speed reach. A cubic on the whole
  // interval doubles the acceleration already introduced by the arm IK.
  t=bound(t)
  return (t<.1?5*t*t:t>.9?.9-5*(1-t)**2:t-.05)/.9
 }
 // Three rolls of silk remain one rigid object. The belt receives them
 // before the palms separate. The reverse pass uses the same curve.
 function silkSling(pack){
  const worn=pack.phase==='worn'
  const f=bound(pack.elapsed/pack.duration)
  const u=worn?1:pack.phase==='unfasten'?1-f:f
  const wrap=ease((u-.12)/.46),seat=ease((u-.17)/.41)
  const lift=sin(PI*bound(u/.58))**2
  return {worn,u,Y:.37-.068*seat,Z:1.02+.03*seat+.048*lift,pitch:PI/6*wrap,
   loose:ease((u-.6)/.16),free:ease((u-.72)/.28)}
 }
 function slingSocket(p){
  // The folded umbrella still uses ik_hand_root. Its independent child
  // palette slot follows the wearer's trunk, including the walking sway.
  const dst=16*id.ik_hand_gun,src=16*id.spine_02,c=cos(p.pitch),s=sin(p.pitch)
  for(let i=0;i<3;i++){
   const y=skin[src+i+4],z=skin[src+i+8]
   skin[dst+i]=skin[src+i]
   skin[dst+i+4]=y*c+z*s
   skin[dst+i+8]=z*c-y*s
   skin[dst+i+12]=skin[src+i+12]+p.Y*y+p.Z*z-.37*skin[dst+i+4]-1.02*skin[dst+i+8]
  }
 }
 function storeSilk(a,q){
  const t=q.elapsed,W=1/(a.width||1),H=1/(a.height||1),u=ease(t/.92)
  const [x,y,z]=q.anchor,dx=x-a.x,dy=y-a.y,A=a.angle,dir=q.yaw-A
  const yaw=atan2(sin(dir),cos(dir))*u
  // The last 40 ms of contact are stationary. The free-standing instance
  // can take ownership at .96 s without a scale, position or yaw jump.
  return {at:u,sink:ease(t/.88)*(1-ease((t-.98)/.52)),loose:ease((t-.96)/.18),free:ease((t-1.06)/.44),
   X:W*(sin(A)*dx-cos(A)*dy),Y:W*(cos(A)*dx+sin(A)*dy),Z:H*(z+.1-(a.z||0)),
   W:1+(W-1)*u,H:1+(H-1)*u,sign:1,yaw,c:cos(yaw),s:sin(yaw),depth:0,gripZ:0}
 }
 function parasolPose(p,m,r,slow,spin,sling){
  const u=p?.phase==='open'?1:!p||p.phase==='folded'?0:
   bound(p.phase==='closing'?1-p.elapsed/p.duration:p.elapsed/p.duration)
  const lift=ease((u-.015)/.222),carry=ease((u-.769)/.229)
  const open=p?.open??ease((u-.25)/.51)
  const clasp=approachCollar(u/.25)*(1-approachCollar((u-.76)/.24))
  const sway=m*(1-lift+carry)
  const X=.369-.33*lift+.165*carry+.009*sway*sin(r)+.006*slow
  const Y=.167+.217*lift-.131*carry-.056*m*(1-lift)*cos(r-.23)+.007*slow
  const Z=.928+.275*lift+.053*carry+.011*slow-.012*sway*cos(2*r-.19)
  const pitch=1.022+.535*lift+.123*carry+.043*sway*sin(r+.3)-.39*(lift-carry)*(1-.87*ease((open-.62)/.38))
  const roll=.119-.173*lift-.149*carry-.031*sway*spin+.016*slow
  const pose={X,Y,Z,pitch,roll,clasp,slide:.095+.368*open,hold:1,twist:0}
  if(sling){
   const away=sin(PI*lift)
   pose.X+=.065*away
   pose.guide=lift*(1-carry)
   pose.Z+=.115*away+(.001+.103*(1-ease((open-.18)/.47)))*pose.guide
  }
  if(p?.back>0){
   // Swing the folded ribs around the outside of the sleeve before
   // turning the tip across the back. Release only once it is seated.
   const t=bound(p.back),out=ease(t/.36),behind=ease((t-.09)/.40)
   const fitted=ease((t-.39)/.39),rest=ease((t-.62)/.16)
   pose.X=(X+(.475-X)*out)*(1-fitted)+.13*fitted
   pose.Y=Y+(-.272-Y)*behind+.039*rest
   pose.Z=Z+(1.103-Z)*out-.188*fitted
   pose.pitch=pitch+(1.657-pitch)*behind+(PI/2-1.657)*fitted
   pose.roll=roll+(.147-roll)*out-.447*fitted
   pose.hold=1-ease((t-.78)/.22)
   pose.twist=-4.28*ease((t-.02)/.62)
  }
  return pose
 }
 function parasolSocket({X,Y,Z,pitch,roll}){
  // The shaft and the grip axes are both authored along bind-space +Y.
  const k=id.ik_hand_root*16,a=sin(pitch),b=cos(pitch),c=sin(roll),d=cos(roll)
  skin[k]=d;skin[k+1]=0;skin[k+2]=-c
  skin[k+4]=a*c;skin[k+5]=b;skin[k+6]=a*d
  skin[k+8]=b*c;skin[k+9]=-a;skin[k+10]=b*d
  for(let i=0;i<3;i++)skin[k+12+i]=(i===0?X:i===1?Y:Z)-.264*skin[k+i]-.069*skin[k+4+i]-.739*skin[k+8+i]
 }
 const foldedBack={X:.13,Y:-.233,Z:.915,pitch:PI/2,roll:-.30}
 function followBack(t){
  const k=id.ik_hand_root*16,b=id.spine_02*16
  for(let j=0;j<16;j+=4){
   const x=skin[k+j],y=skin[k+j+1],z=skin[k+j+2]
   for(let i=0;i<3;i++){
    const r=skin[b+i]*x+skin[b+i+4]*y+skin[b+i+8]*z+(j===12?skin[b+i+12]:0)
    skin[k+j+i]+=t*(r-skin[k+j+i])
   }
  }
  if(t===1)return
  // Preserve the pivot and a rigid basis while the strap takes the load.
  for(let i=0;i<3;i++)skin[k+12+i]+=.264*skin[k+i]+.069*skin[k+4+i]+.739*skin[k+8+i]
  const d=hypot(skin[k+4],skin[k+5],skin[k+6])
  for(let i=4;i<7;i++)skin[k+i]/=d
  const dot=skin[k]*skin[k+4]+skin[k+1]*skin[k+5]+skin[k+2]*skin[k+6]
  for(let i=0;i<3;i++)skin[k+i]-=dot*skin[k+4+i]
  const l=hypot(skin[k],skin[k+1],skin[k+2])
  for(let i=0;i<3;i++)skin[k+i]/=l
  for(let i=0;i<3;i++){
   const j=(i+1)%3,b=(i+2)%3
   skin[k+8+i]=skin[k+j]*skin[k+4+b]-skin[k+b]*skin[k+4+j]
   skin[k+12+i]-=.264*skin[k+i]+.069*skin[k+4+i]+.739*skin[k+8+i]
  }
 }
 function hinge(b,p,y,z,Y,Z){
  const i=16*b,c=cos(p),s=sin(p)
  skin[i]=skin[i+15]=1;skin[i+5]=skin[i+10]=c;skin[i+6]=s;skin[i+9]=-s
  skin[i+13]=Y-y*c+z*s;skin[i+14]=Z-y*s-z*c
 }
 // Linear skinning collapses the wrist if nearly 180 degrees of pronation
 // is left in the hand. Transfer axial twist to the forearm while keeping
 // the wrist position and the hand's world quaternion exactly unchanged.
 function pronate(j,elbow=false){
  const i=7*j(elbow?'lowerarm':'hand'),k=7*j(elbow?'upperarm':'lowerarm')+3
  const len=hypot(pose[i],pose[i+1],pose[i+2])
  const X=pose[i]/len,y=pose[i+1]/len,z=pose[i+2]/len
  const projection=X*pose[i+3]+y*pose[i+4]+z*pose[i+5]
  const norm=hypot(projection,pose[i+6])
  if(norm<1e-6)return
  const d=X*projection/norm,a=y*projection/norm,b=z*projection/norm,c=pose[i+6]/norm
  const x=pose[k],u=pose[k+1],v=pose[k+2],w=pose[k+3]
  pose[k]=x*c+u*b-v*a+w*d;pose[k+1]=u*c+w*a-x*b+v*d
  pose[k+2]=v*c+w*b+x*a-u*d;pose[k+3]=w*c-u*a-v*b-x*d
  const h=pose[i+3],l=pose[i+4],m=pose[i+5],n=pose[i+6]
  pose[i+3]=c*h-a*m+b*l-d*n;pose[i+4]=c*l-a*n-b*h+d*m
  pose[i+5]=c*m-b*n+a*h-d*l;pose[i+6]=c*n+a*l+b*m+d*h
 }
 // Near-body transitions are independent from simulation events. Never hand
 // cargo over twice because a shadow or reflection sampled the same frame.
 const tracks=new WeakMap()
 const cycles={idle:4,turn:1,walk:1,run:1,alarm:1,talk:3.4,bow:1.8,exchange:1.78,work:3,
  push:1,carry:1,sweep:tau/2.72,pound:tau/5.17,strike:tau/3.61,write:tau/9.2}
 const markers={bow:'bow-low',talk:'speaking',exchange:'offer',sweep:'bristles',pound:'mortar',strike:'impact',write:'stroke'}
 const states=Object.entries(cycles).map(([name,duration])=>({
  name,duration,loop:name!=='bow'&&name!=='exchange',fade:name==='alarm'?.12:.24,
  events:markers[name]?[{at:duration*.5,id:markers[name]}]:[]
 }))
 const create=anim.compileAnimationController({activity:{initial:'idle',states}})
 const actions={hammer:'strike',pestle:'pound',broom:'sweep',ledger:'write'}
 function signal(a,id,state,cycle){
  a.poseEvent=id;a.poseCount=(a.poseCount||0)+1
  emit?.(a,id,state,cycle)
 }
 const mask=new Float32Array(n)
 for(let i=0;i<n;i++)if(/^(spine|head|neck|clavicle|upperarm|lowerarm|hand|index|middle|pinky|ring|thumb)/.test(human.names[i]))mask[i]=1
 const transitions=anim.compilePoseTransitions(parents,{upper:{bones:human.names.flatMap((_,i)=>mask[i]?[i]:[])}})
 function update(a,t,name,spin){
  let x=tracks.get(a)
  if(!x||t<x.last||t-x.last>1){
   const controller=create((event,state,cycle)=>{
    if(event.id!=='stroke'||!ledgerStarts)signal(a,event.id,state,cycle)
   },{activity:name})
   x={last:t,controller,player:controller.layers.activity,transition:transitions(),spin,turn:0}
   tracks.set(a,x)
  }
  const dt=t-x.last,p=x.player
  x.controller.step(dt,name)
  x.spin+=(spin-x.spin)*(1-Math.exp(-dt*13))
  x.turn+=Math.abs(x.spin)*dt*1.42
  x.last=t
  a.poseState=name;a.poseTime=p.time
  return x
 }
 let groundSamples=new WeakMap(),strideEnabled=false,plantEnabled=false
 function enableStride(enabled=true,plant=false){
  if(strideEnabled===!!enabled&&plantEnabled===!!plant)return
  plantEnabled=!!plant
  strideEnabled=!!enabled
  groundSamples=new WeakMap()
 }
 // The district computes eyeLead and look BEFORE the steering step.
 // Track an aim in world space. The torso, neck and head then share one
 // remaining turn instead of all adding to the already rotated root.
 let focusTracks=null
 function enableFocus(enabled=true){
  focusTracks=enabled?(focusTracks||new WeakMap()):null
 }
 function focusEye(a,t,still=false){
  return focusTracks?focusControl(a,t,still)?.eye:undefined
 }
 function focusControl(a,t,still){
  if(still||!a.uid||!a.rank||a.lod>=2||!Number.isFinite(a.angle)||a.motion||
     a.cart||a.carry||a.handTool||a.yoke||a.parasol||a.pack||a.work>.1||a.handoff>.01||
     a.station||a.shutter||a.exchange||a.inspection||a.rite||a.riteQueued||
     a.restWeight||a.bedding||a.sleep||a.activity==='参拜'){
   focusTracks.delete(a)
   return null
  }
  let x=focusTracks.get(a)
  const angle=a.angle,dt=x?t-x.last:0
  // Facial expressions and the skin writer can request the same frame.
  if(x&&dt===0&&angle===x.angle)return x
  const moved=x?angle-x.angle:0
  const root=Math.abs(moved)>PI?atan2(sin(moved),cos(moved)):moved
  const start=!x||dt<0||dt>.24||Math.abs(root)>1.05
  const nod=a.activity==='点头',talk=a.activity==='交谈'
  const peer=nod?actors?.get(a.nodTo):talk?actors?.get(a.partner||a.relation):null
  const lead=a.eyeLead??(a.look||0)*.75
  let aim=nod?lead:lead/.6,passed=0
  if(peer&&Number.isFinite(peer.x)&&Number.isFinite(peer.y)&&Number.isFinite(a.x)&&Number.isFinite(a.y)){
   const bearing=atan2(peer.y-a.y,peer.x-a.x)-angle
   aim=atan2(sin(bearing),cos(bearing))
   if(nod){
    // One glance per nod. A bend in the road can bring the same person
    // back into view after they have already passed the shoulder.
    passed=max(Math.abs(aim),!start&&x.nodTo===a.nodTo?x.passed:0)
    const release=bound((1.54-passed)/.7)
    aim=max(-.72,min(.72,.75*aim))*release*release*(3-2*release)
   }
  }else if(!start&&a.activity==='结伴'&&t-x.lastTalk<.09){
   // A departing friend may nod a frame or two after speaking. Hold
   // the last bearing briefly rather than flicking out and back.
   aim=x.aim-root
  }else if(!start&&a.lastTick!=null&&a.lastTick===x.tick)aim=x.aim
  else if(!start&&a.turnRate!=null){
   // A non-saturated turn finished this tick. Coarser pose updates may
   // span two or more steering steps, so their deltas are not identical.
   if(!nod&&Math.abs(a.turnRate)<3.749&&a.eyeLead!=null)aim=0
   else aim-=root
  }
  aim=max(-1.5,min(1.5,aim))
  const social=nod||talk||a.activity==='应答'
  if(start){
   x={raw:max(-.47,min(.47,aim*.62)),velocity:0,eye:0,attention:+social,facing:+talk}
   focusTracks.set(a,x)
  }else{
   // Exact critically damped step toward the target, with a bounded
   // visual slew. Move the old world orientation into today's root.
   const q=x.raw-root,error=aim-q,w=18,p=w*dt,decay=Math.exp(-p)
   const change=error*(1-(1+p)*decay)+x.velocity*dt*decay
   const velocity=((1-p)*x.velocity+w*p*error)*decay
   // Integrate a bounded rise and fall of the angular velocity. An eye
   // shift should not mean maximum neck speed in the very first frame.
   const ramp=1-Math.exp(-dt/.022),interval=.022*ramp
   const center=x.velocity*interval,limit=5.25*(dt-interval)
   const residual=x.velocity*(1-ramp),span=5.25*ramp
   x.raw=max(-1,min(1,q+max(center-limit,min(center+limit,change))))
   x.velocity=max(residual-span,min(residual+span,velocity))
   const engage=1-Math.exp(-dt*11)
   x.attention+=(+social-x.attention)*engage
   x.facing+=(+talk-x.facing)*engage
  }
  // Soften the neck limit without feeding its nonlinear displacement
  // back to the damper, which would tighten it at high frame rates.
  // Allow fuller turns toward a conversation partner at rest.
  const zone=.32+.28*x.facing,remaining=.64-zone
  const bend=max(-zone,min(zone,x.raw))
  x.yaw=x.raw===bend?bend:bend+remaining*Math.tanh((x.raw-bend)/remaining)
  if(talk)x.lastTalk=t
  x.nodTo=nod?a.nodTo:null;x.passed=passed
  // Retain blink, speaking, nod and gait inputs. Give the eyes a
  // quicker response to the unspent aim, fading as the head catches up.
  x.eye+=(max(-.50,min(.50,(aim-x.yaw)*.78))-x.eye)*(start?1:1-Math.exp(-dt*23))
  x.chest=x.yaw*.29
  x.idle=1-.72*x.attention
  x.last=t;x.tick=a.lastTick;x.angle=angle;x.aim=aim
  return x
 }
 function aimJoint(j,yaw){
  const k=j*7+3,x=pose[k],y=pose[k+1],z=pose[k+2],w=pose[k+3],s=sin(yaw*.5),c=cos(yaw*.5)
  pose[k]=c*x-s*y;pose[k+1]=s*x+c*y;pose[k+2]=c*z+s*w;pose[k+3]=c*w-s*z
 }
 const broomEnds=[]
 const goodsTop={}
 // Tap the tie, cord or leaf tip, then brace the side. Coordinates are
 // relative to the piece centre in the proprietor's facing direction.
 const tag={crate:[.113,.01,.223],sack:[.019,.024,.213],greens:[.019,-.035,.218],bolt:[.09,.01,.212],parcel:[.07,.074,.214]}
 let actors=null,ledgerTrace=null,ledgerStarts=null
 function linkActors(map){actors=map}
 function bindTools(parts){
  const ledger=parts.find(p=>p.id==='ledger')
  ledgerTrace=ledger?.trace
  ledgerStarts=ledgerTrace&&ledger.starts?.length?ledger.starts:null
  broomEnds.length=0
  for(const p of parts)if(p.merchandise||['crate','sack','bolt','parcel','greens','hamper'].includes(p.id)){
   let high=-Infinity
   for(let i=2;i<p.v.length;i+=18)high=max(high,p.v[i])
   goodsTop[p.id]=high-1.02
  }
  const broom=parts.find(p=>p.id==='broom')
  for(const {v} of broom?.lods||[]){
   const tips=[]
   for(let i=0;i<v.length;i+=18){
    if(v[i+1]>-.88||v[i+9]!==id.hand_r)continue
    tips.push(v[i]-.264,v[i+1]-.069,v[i+2]-.739)
   }
   broomEnds.push(new Float32Array(tips))
  }
 }
 function brushHeight(level,x,y,z){
  const tips=broomEnds[min(2,level||0)]
  if(!tips?.length)return 1.015*y+.124*Math.abs(x)+.014*Math.abs(z)
  let low=0
  for(let i=0;i<tips.length;i+=3)low=min(low,x*tips[i]+y*tips[i+1]+z*tips[i+2])
  return -low
 }
 function forward(phase,s){
  const p=phase+(s<0?.5:0),q=p-Math.floor(p),u=max(0,2*q-1)
  return .25-q+u*u*(3-2*u)
 }
 function walkStride(a){
  // Keep the pace denominator in sync with marketLife. Existing captures
  // without a personal stride still use the original 1.235 m cycle.
  const stride=a.clipStride||a.stride
  return stride?stride*(a.cart?1:1-.42*bound((Math.abs(a.turnRate||0)-1.12)/2.63)):1.235
 }
 // Stance anchors are per resident and only retained over consecutive near
 // samples. Release the endpoint during the *next* swing, not at toe-off.
 function plant(a,cache,s,center,c,d){
  const k=s>0?'right':'left',foot=cache[k]??={}
  const {x,y,width=1,phase=0,angle,strength=0}=a
  // The slower the leg, the earlier its descending sole is close enough
  // for double support. Retain the last world contact across phase zero.
  // At take-off speed rises before the stride amplitude catches up.
  // Land slightly earlier instead of pushing a low heel along the road.
  const approach=cache.transfer?.012*ease(((a.speed||0)-1.02*strength-.035)/.16)*ease((1.4-Math.abs(cache.rate))/.72):0
  const early=.034*(2-bound(strength))+(cache.transfer?.012*ease((.50-strength)/.4):0)+approach
  const p=phase+(s<0?.5:0),pass=Math.floor(p+early),q=p-pass
  const stepping=cache.pivot>0,settling=cache.stop!==undefined
  const anchor=stepping||settling?cache.anchor===s:q<=.5
  // Open the inside foot during swing, before it accepts weight in the new
  // direction. A change of intent midway through support cannot move it.
  const open=bound((-s*cache.rate-1.12)/2.63)*strength
  const exit=(cache.exitPivot||cache.leaveStop||cache.leaveHold)&&!stepping&&!settling&&!cache.reset
  if(cache.reset||pass!==foot.pass&&!stepping||stepping&&(foot.anchor!==anchor||cache.firstPivot)||exit){
   foot.pass=pass;foot.locked=false;foot.dx=foot.dy=foot.yaw=0
  }
  // Capture the free leg in world space. A change in strength changes
  // the nominal stride even when the foot itself hasn't moved.
  if(!anchor&&(exit||cache.enterStop||stepping&&(foot.anchor||cache.firstPivot))){
   foot.ax=foot.lastX;foot.ay=foot.lastY;foot.aa=foot.lastYaw
   foot.freeLift=foot.lift
  }
  if(exit&&!anchor){foot.resume=a.lastTick;foot.q=q}
  else if(anchor||settling||stepping||cache.reset)foot.resume=undefined
  foot.anchor=anchor
  const u=bound((q-.5)/(.5-early))
  const release=cache.stop!==undefined?1-ease((cache.stop-.17)/.25):a.speed>.08?1:bound(strength/.21)
  let blend=settling?anchor?release:0:(1-u*u*(3-2*u))*release
  if(stepping)blend=anchor?1:0
  if((anchor||foot.locked&&!stepping&&!settling&&q>.5)&&(stepping||exit||strength>=.035||foot.locked)){
   if(!foot.locked){
    const useLast=(stepping||exit||q<.06&&cache.strength>.035)&&!cache.reset
    const side=s*(.103+.056*open)*width
    foot.x=useLast?foot.lastX:x+center*c+side*d
    foot.y=useLast?foot.lastY:y+center*d-side*c
    foot.angle=useLast?foot.lastYaw:angle-s*.31*open;foot.locked=true
   }
   // As the heel lifts, stop rotating the entire trailing foot with
   // the pelvis. Let the last contact fade into the free leg path.
   const retain=anchor?1:1-ease((q-.5)/.096)
   const dx=(foot.x-x)/width,dy=(foot.y-y)/width
   const da=foot.angle-angle
   foot.yaw+=retain*(min(.78,max(-.78,atan2(sin(da),cos(da))))-foot.yaw)
   // If the heel must release, pivot about the ball before releasing the
   // whole sole. Bound the lateral displacement to avoid crossing shins.
   const side=dx*d-dy*c+.132*(sin(foot.yaw)-sin(da))
   const fore=dx*c+dy*d+.132*(cos(da)-cos(foot.yaw))
   // When the outside leg is swinging, the stance ankle can pass just
   // under the centre line while the toes remain turned out. Keep a
   // separate rear limit for the foot rolling onto the ball.
   foot.dx+=retain*(min(.194,max(cache.transfer?-.136:-.079,s*side-.103))*s-foot.dx)
   foot.dy+=retain*(min(.414,max(cache.transfer?-.556:-.414,fore))-center/width-foot.dy)
  }
  foot.X=foot.dx*blend;foot.Y=foot.dy*blend;foot.turn=foot.yaw*blend
  if(open&&!anchor&&!stepping&&!settling){
   const prep=s*open*ease((q-.65)/.3)
   foot.X+=.056*prep;foot.turn-=.31*prep
  }
  const t=stepping&&!anchor?cache.pivot:anchor&&settling?bound((cache.stop-.17)/.25):0
  foot.lift=t>0&&t<1?.039*sin(PI*t)**2:0
  if(!anchor&&(stepping||settling||foot.resume!==undefined)){
   const progress=stepping?cache.transfer?.53*cache.pivot+.47*ease(cache.pivot):cache.pivot:settling?cache.stop/.17:
    max((a.lastTick-foot.resume)/.18,(q-foot.q)/max(.042,1-early-foot.q))
   const back=1-ease(progress)
   const ax=(foot.ax-x)/width,ay=(foot.ay-y)/width,da=foot.aa-angle
   // Turn the free foot toward the next foothold before it accepts weight.
   const aim=stepping?.44*(1-cache.pivot)*cache.rate/3.75:0
   foot.X=back*(ax*d-ay*c-s*.103)+(1-back)*(stepping?s*.103*(cos(aim)-1):foot.X)
   foot.Y=back*(ax*c+ay*d-center/width)+(1-back)*(stepping?s*.103*sin(aim):foot.Y)
   foot.turn=back*max(-.78,min(.78,atan2(sin(da),cos(da))))+(1-back)*(stepping?aim:foot.turn)
   if(settling)foot.lift=back*foot.freeLift+.024*sin(PI*bound(progress))**2
   // Preserve the lift from a turn if a new stride starts before the
   // landing. While the normal swing is weak the foot must still clear.
   else if(!stepping)foot.lift=back*foot.freeLift+.013*(1-bound(strength/.45))*sin(PI*bound(progress))**2
   if(!back)foot.resume=undefined
  }
  if(cache.hold){
   const h=cache.hold
   const t=h.start===undefined?0:bound((a.lastTick-h.start)/.24-(s===h.first?0:1))
   const theta=h.angle-angle+h.arc*ease(t)
   foot.X=s*.103*(cos(theta)-1)
   foot.Y=s*.103*sin(theta)-center/width
   foot.turn=atan2(sin(theta),cos(theta))
   foot.lift=t>0&&t<1?.021*sin(PI*t)**2:0
  }
  const fore=center+foot.Y*width,side=(s*.103+foot.X)*width
  foot.lastX=x+fore*c+side*d;foot.lastY=y+fore*d-side*c;foot.lastYaw=angle+foot.turn
  if(!blend){foot.locked=false;foot.dx=foot.dy=foot.yaw=0}
  return foot
 }
 // Ground returns world metres, while each foot is evaluated in a scaled
 // character frame. Follow the longitudinal grade until it becomes a step.
 function contacts(a,ground){
  const {x,y,z,angle,height=1,width=1,phase=0,strength=0}=a
  if(a.shutter){
   // The door track, not the street stride, sets the planted foot here.
   // Clear prior walking anchors before the proprietor walks away.
   groundSamples.delete(a)
   const c=cos(angle),d=sin(angle)
   const sample=s=>{
    const offset=width*shutterFoot(a.shutter,s,width).x
    const level=(ground(x+d*offset,y-c*offset)-z)/height
    return Number.isFinite(level)&&Math.abs(level)<.22?level:0
   }
   a.contactL=sample(-1);a.contactR=sample(1)
   a.slope=a.contactR-a.contactL;a.pitchL=a.pitchR=0
   return
  }
  let stride=walkStride(a)
  let cache=groundSamples.get(a)
  if(!cache){cache={};groundSamples.set(a,cache)}
  if(cache.x!==x||cache.y!==y||cache.z!==z||cache.angle!==angle||
     cache.phase!==phase||cache.strength!==strength||cache.width!==width||
     cache.height!==height||cache.requested!==stride||cache.ground!==ground||
     (cache.stop<.42||cache.hold?.start!==undefined||cache.pivot||cache.stepUntil>a.lastTick||Math.abs(cache.stride-stride)>.0001)&&cache.tick!==a.lastTick){
   cache.requested=stride
   const c=cos(angle),d=sin(angle)
   const dt=a.lastTick-cache.tick
   cache.reset=cache.width!==width||phase<cache.phase||phase-cache.phase>.24||
    hypot(x-cache.x,y-cache.y)>.255||dt>.16||dt<0
   // A new heading may cut cadence in one tick. Ease only the landing
   // distance, never change the event phase or the controller's path.
   if(dt>0&&!cache.reset)stride=cache.stride+(stride-cache.stride)*min(1,dt*7)
   const diff=cache.reset?0:angle-cache.angle
   const turn=Math.abs(diff)>PI?Math.abs(atan2(sin(diff),cos(diff))):Math.abs(diff)
   if(turn>.82)cache.reset=true
   const rate=a.turnRate||0
   cache.rate=cache.reset||!dt?rate:cache.rate+(rate-cache.rate)*min(1,dt*17)
   // A waiting resident turns slowly to follow a moving acquaintance.
   // Keep the soles on their previous heading until a pair of small
   // steps is needed, instead of rotating both feet a fraction each tick.
   const priorHold=cache.hold
   if(!cache.reset&&dt>0&&(priorHold||turn>.000001)&&strength<.01&&a.speed<.01&&a.rank!==0&&
      !a.restWeight&&!a.cart&&!a.exchange&&!a.station&&!a.inspection&&!cache.wasTurning&&
      !(cache.stop<.42)&&Math.abs(rate)<.57&&hypot(x-cache.x,y-cache.y)<.0001&&turn<.03){
    const h=cache.hold??={angle:cache.angle,arc:0}
    if(h.start!==undefined&&a.lastTick-h.start>=.48){
     h.angle+=h.arc;h.arc=0;h.start=undefined
    }
    const gap=atan2(sin(angle-h.angle),cos(angle-h.angle))
    if(h.start===undefined&&Math.abs(gap)>.27){
     h.start=a.lastTick;h.first=gap>0?-1:1;h.arc=gap+rate*.24
    }
   }else cache.hold=null
   cache.leaveHold=!!priorHold&&!cache.hold
   // A stationary cart driver steps around the handles as they swivel.
   const pivot=!cache.hold&&!cache.reset&&turn>.003&&strength<.42&&a.speed<.17&&!a.restWeight&&dt>0
   if(pivot){
    if(!cache.pivot){
     // At the very end of stance the other leg has returned. Transfer
     // weight to it before a turn would drag the trailing ankle sideways.
     const pass=Math.floor(2*phase),s=pass%2?-1:1,f=s>0?cache.right:cache.left
     const reach=hypot(f.lastX-x,f.lastY-y)/width
     const other=s>0?cache.left:cache.right
     cache.anchor=2*phase-pass>.56&&reach>.155&&other.swing*cache.strength<.235?-s:s
    }
    cache.pivot=(cache.pivot||0)+max(turn/.66,dt*2.9)
    if(cache.pivot>=1){cache.pivot=max(1e-6,cache.pivot-1);cache.anchor=-cache.anchor}
   }else cache.pivot=0
   const stopping=cache.stop!==undefined
   if(!cache.reset&&!pivot&&a.speed<.09&&dt>0&&!a.restWeight&&
      (cache.stop!==undefined||cache.strength>.09||cache.wasTurning)){
    cache.stop=min(.42,(cache.stop||0)+dt)
   }else cache.stop=undefined
   cache.enterStop=cache.stop!==undefined&&!stopping
   cache.leaveStop=cache.stop===undefined&&stopping
   if(cache.enterStop&&!cache.wasTurning)cache.anchor=Math.floor(phase*2)%2?-1:1
   cache.exitPivot=!pivot&&cache.wasTurning;cache.firstPivot=pivot&&!cache.wasTurning
   cache.wasTurning=pivot
   cache.transfer=strideEnabled&&!a.cart&&!a.restWeight&&!a.exchange&&!a.station
   if(cache.reset||!cache.transfer)cache.stepUntil=undefined
   for(const {s} of limbs){
    const nominal=forward(phase,s)*stride*bound(strength)*width
    const f=plant(a,cache,s,nominal,c,d)
    const stage=phase+(s<0?.5:0),q=stage-Math.floor(stage)
    const air=sin(PI*max(0,2*q-1))**2
    f.swing=pivot&&cache.anchor===s?0:air*(1+.31*(1-air))
    const strain=ease((-(nominal/width+f.Y)-.248)/.136)
    const push=.173*ease(((a.speed??strength)-.08)/.17)*ease((q-.38)/.12)*(1-ease((q-.5)/.156))
    f.push=pivot?0:strength*max(.235*strain,push)
    // A short first step out of a turn can otherwise leave the trailing
    // foot at full extension for several frames. Roll through the ball,
    // allowing the ankle to move forward while the toes stay planted.
    if(cache.transfer&&!pivot)f.push+=.39*strength*ease((-(nominal/width+f.Y)-.326)/.18)
    if(plantEnabled&&cache.transfer)plantStep(a,cache,f,s,nominal,c,d,q)
    else if(plantEnabled&&strideEnabled&&a.cart)plantCart(a,cache,f,s,nominal,c,d,q,plantStep)
    const center=nominal+width*f.Y,side=(s*.103+f.X)*width
    const X=x+center*c+side*d,Y=y+center*d-side*c
    const ca=cos(angle+f.turn),sa=sin(angle+f.turn)
    const sample=u=>(ground(X+u*width*ca,Y+u*width*sa)-z)/height
    const heel=sample(-.076),middle=sample(.045),toe=sample(.181)
    const grade=(toe-heel)/.257,base=heel+.076*grade
    const step=Math.abs(grade)>.38||Math.abs(middle-base-.045*grade)>.012
    let tilt=step?0:atan2(grade,1)
    let level=step?max(heel,middle,toe):max(base,middle-.045*grade)+.095*(1/cos(tilt)-1)
    const invalid=!Number.isFinite(level)||Math.abs(level)>(cache.transfer?.58:.42)
    if(cache.transfer){
     // Thresholds are ledges, not continuous slopes. Keep the three support
     // probes, then look ahead once while a shoe is in swing. Raise before
     // the toes reach the lip. Delay lowering until the heel has cleared.
     const raw=z+height*(invalid?0:level)
     if(cache.reset||q<.5||q>.9)f.preview=undefined
     if(!cache.reset&&dt>0&&!invalid&&Number.isFinite(f.lastFloor)){
      let target=raw
      if(q>.56&&f.swing>.03&&a.speed>.13&&!pivot){
       // The far side of a raised sill often drops back to a lower
       // interior floor. Remember its crest for this swing only.
       const reach=min(.637,max(.19,.172+(1.25-q)*stride-center/width))
       const ahead=max(sample(reach),f.preview===undefined?-1:(f.preview-z)/height)
       if(ahead-level>.092&&ahead<.58&&ahead-level<.56){
        f.preview=z+height*ahead
        target+=height*(ahead-level)*ease((q-.507)/.13)
       }
      }
      if(Math.abs(target-f.lastFloor)>.08||Math.abs(z-cache.z)>.08||Math.abs(target-z)>.12)
       cache.stepUntil=a.lastTick+.68
      if(cache.stepUntil>a.lastTick){
       target=max(raw,f.lastFloor-1.68*dt,min(target,f.lastFloor+2.73*dt))
       if(target>raw+.002)tilt=0
       level=(target-z)/height
      }
     }
     f.lastFloor=z+height*(invalid?0:level)
    }else if(strideEnabled)f.lastFloor=f.preview=undefined
    if(s>0){cache.r=invalid?0:level;cache.pr=invalid?0:tilt}
    else{cache.l=invalid?0:level;cache.pl=invalid?0:tilt}
   }
   Object.assign(cache,{x,y,z,angle,phase,strength,width,height,stride,ground})
  }
  // A standing actor reuses the terrain samples, but it is still present.
  // Otherwise the first pivot after a pause would discard both anchors.
  cache.tick=a.lastTick
  a.contactL=cache.l;a.contactR=cache.r;a.pitchL=cache.pl;a.pitchR=cache.pr
  a.slope=cache.r-cache.l
 }
 // The untracked leg cancels root travel analytically. A nearby tracked
 // foot may then roll onto the ball, or turn around an actual foothold.
 function leg(j,s,phase,stride,m,hurry,drop,floor,sit,squat,pivot,lift,tilt,trackedSwing){
  const p=phase+(s<0?.5:0),q=p-Math.floor(p)
  const u=max(0,2*q-1),swing=trackedSwing??sin(PI*u)**2
  const y=stride*forward(phase,s)*m+sit*.278+.163*squat+s*pivot
  const z=.778-drop-floor-m*(.105+.17*hurry)*swing-lift
  const d=min(.77799,max(.045,hypot(y,z)))
  const thigh=atan2(y,z)+acos(min(1,(.409**2+d*d-.369**2)/(.818*d)))
  const knee=-acos(max(-1,min(1,(d*d-.409**2-.369**2)/(2*.409*.369))))
  turn(j('thigh'),thigh)
  turn(j('calf'),knee)
  turn(j('foot'),-thigh-knee+tilt-m*swing*(.29+.44*hurry))
  turn(j('ball'),.19*m*swing)
 }
 const ease=x=>{x=bound(x);return x*x*(3-2*x)}
 // One delivery uses the same freight piece on the tray, in both hands
 // and at the counter. The parked rack alone needs a separate instance.
 // Rigid helper joints are independent of the original shoulder pole.
 const rackX=.17,rackY=-.23,rackZ=-.436
 function parkYoke(a,out,offset=0){
  for(const bone of [id.ik_hand_root,id.ik_hand_l,id.ik_hand_r]){
   const k=offset+bone*16
   out.fill(0,k,k+16)
   out[k]=out[k+5]=out[k+10]=out[k+15]=1
   out[k+12]=rackX;out[k+13]=rackY;out[k+14]=rackZ
  }
  return out
 }
 function rackJob(a){
  const q=a.yoke,raised=q.phase==='raise',moving=raised||q.phase==='lower'
  const t=moving?3.1*bound(raised?1-q.elapsed/q.duration:q.elapsed/q.duration):0
  const loaded=q.loaded&&a.suit?.yokeProp
  const clear=ease((t-.05)/.33),land=ease((t-.27)/.81)
  const release=ease((t-1.08)/.53)
  const take=loaded?ease((t-1.69)/.18):0
  const bend=loaded?ease((t-.94)/.73):0
  const lift=loaded?ease((t-1.87)/.27):0
  const slide=loaded?ease((t-2.05)/.56):0
  const rise=loaded?ease((t-2.34)/.71):ease((t-1.32)/1.12)
  const sink=land*(1-rise),low=bend*(1-rise),side=bend*(1-slide)
  const floor=moving&&Number.isFinite(q.z)?(q.z-(a.z??q.z))/(a.height||1):0
  // The last navigation step may stop a few millimetres short. Use
  // the surveyed spot on the ground, not a rounded actor position.
  const dx=moving&&Number.isFinite(q.x)?(q.x-a.x)/(a.width||1):0
  const dy=moving&&Number.isFinite(q.y)?(q.y-a.y)/(a.width||1):0
  const c=cos(q.angle||0),d=sin(q.angle||0)
  return {t,moving,loaded,clear,land,release,take,bend,lift,slide,rise,sink,low,side,floor,
   offsetX:dx*d-dy*c,offsetY:dx*c+dy*d,base:a.suit?.yokeBase||0,drift:loaded==='bolt'?1:0}
 }
 function rackPlacement(p,startY,startZ,lean,drop,slow,wave){
  const {clear,land,loaded,lift,rise,slide,drift,base,floor}=p
  p.X=.193+rackX*clear+p.offsetX*land
  p.Y=startY+(rackY+p.offsetY-startY)*land
  p.Z=startZ+(.938+floor-startZ)*land+.045*sin(PI*clear)
  if(!loaded||!land)return
  // Lift free of the runners. Bring the item left, under the bamboo
  // before standing, then match the normal carry pose including sway.
  const axis=lean+.26*p.sink+.67*p.low,c=cos(axis),d=sin(axis)
  p.x=(.363+p.offsetX)*(1-slide)
  p.y=(.53+p.offsetY)*(1-rise)+(.37*c+.02*d+.031*wave*drift)*rise
  const low=.299+base+floor+.087*lift
  p.z=low+(1.04-drop+.257*p.sink+.245*p.low+.37*d-.02*c+.046*slow*drift-low)*rise
  p.angle=axis*rise
 }
 function rackSockets(p,tilt,m,r,slow){
  const {X,Y,Z,land,loaded,angle}=p
  hinge(id.ik_hand_root,tilt,0,1.374,Y,Z)
  skin[id.ik_hand_root*16+12]=X-.193
  for(const {j,s} of limbs){
   const k=16*j('ik_hand'),y=.76*s
   skin[k+1]=skin[k+2]=skin[k+4]=skin[k+8]=0
   const swing=(1-land)*(.014*slow+.086*m*sin(r-.61+.34*s))
   hinge(j('ik_hand'),swing,y,1.3,Y+y*cos(tilt)+.074*sin(tilt),Z+y*sin(tilt)-.074*cos(tilt))
   skin[k+12]=X-.193
  }
  if(!loaded)return
  const g=16*id.ik_hand_gun,f=16*id.ik_hand_r
  if(land===1){
   hinge(id.ik_hand_gun,angle,.37,1.02,p.y,p.z)
   skin[g+12]=p.x
  }else{
   skin.copyWithin(g,f,f+16)
   for(let i=0;i<3;i++)skin[g+12+i]+=.193*skin[f+i]+.39*skin[f+4+i]+(p.base-.285)*skin[f+8+i]
  }
 }
 // Same track as the set-28 shop doorway. Model +X is decreasing shop u.
 // The fitting actor stays at the track midpoint. Only its pelvis moves.
 function shutterDemo(a,time=0){
  const t=(time+(a.motion==='关门'?3.2:0))%6.4,opening=t<3.2
  const elapsed=min(2.64,t%3.2),r=ease((elapsed-.44)/1.76)
  const open=opening?r:1-r,scale=.84,travel=1.42*scale
  return {elapsed,duration:2.64,opening,open,progress:open,travel,scale,offset:travel*(.5-open)}
 }
 const footTimes=[0,.20,.38,.50,.62,.80,1]
 function shutterFoot(h,s,width){
  const dir=h.opening?-1:1,travel=h.travel||1.42*.84
  const t=bound((h.elapsed/h.duration-1/6)*1.5)
  const path=h.opening?h.progress:1-h.progress
  let point=0,lift=0
  // Alternate three side steps and three catch-up steps. Each pair
  // starts and ends together, with the moving foot clear of the floor.
  for(let j=0;j<6;j+=2){
   const k=j+(dir===s?0:1)
   const u=bound((t-footTimes[k])/(footTimes[k+1]-footTimes[k]))
   const step=ease(footTimes[j+2])-ease(footTimes[j])
   point+=step*ease(u)
   if(u>0&&u<1)lift=.051*sin(PI*u)**2
  }
  return {x:s*.103+dir*(point-path)*travel/width,lift}
 }
 function shutterPose(a,demo,t){
  const h=demo?shutterDemo(a,t):a.shutter
  const w=a.width||1,k=a.height||1
  let X,Y,Z
  if(demo){
   X=.24*h.scale/w;Y=.46*h.scale/w;Z=1.16*h.scale/k
  }else{
   const [x,y,z]=h.handle,c=cos(a.angle),d=sin(a.angle)
   X=((x-a.x)*d-(y-a.y)*c)/w
   Y=((x-a.x)*c+(y-a.y)*d)/w
   Z=(z-a.z)/k
  }
  const side=min(h.elapsed,h.duration-h.elapsed)*2.64/h.duration
  const reach=ease(side/.31),hold=ease((side-.29)/.15)
  const left=shutterFoot(h,-1,w),right=shutterFoot(h,1,w)
  const weight=(left.lift-right.lift)*.58
  // Lower the pelvis before a wide landing. Solving only at the instant
  // of full leg extension makes the proprietor dip sharply at each side.
  const stage=(h.elapsed/h.duration-1/6)*1.5
  const settle=ease((.6-Math.abs(stage-.5))/.27)
  const span=(.197+.039*ease((Math.abs(stage-.5)-.09)/.18))*(h.travel||1.42*.84)/w
  const rebound=.006*sin(PI*(stage-.2)/.3)**2
  // The 16 mm rod follows the shop scale. The palm scales with the
  // resident. Adjust both the aperture and the centre of the grasp.
  const delta=min(.003,max(-.0019,.016*(h.travel||1.42*.84)/1.42/w-.014))
  return {X,Y,Z,reach,hold,left,right,weight,delta,span,settle,rebound,opening:h.opening,offset:demo?h.offset/w:0}
 }
 const handleGrip=[
  ['index',.80,.83,.45],['middle',.62,1.19,.20],
  ['ring',.74,.92,.45],['pinky',.80,.38,.70]
 ]
 function shutterDigits(j,d){
  // Reach round the far side first. Curling with the thumb would pass
  // the little finger through the rod as the palm moves into place.
  const g=d.hold**1.78,relax=.09*(1-d.reach)-.15*(d.reach-g)
  for(const [name,x,y,z] of handleGrip){
   turn(j(name+'_01'),0,0,relax+(x-12*d.delta)*g)
   turn(j(name+'_02'),0,0,.81*relax+(y-53*d.delta)*g)
   turn(j(name+'_03'),0,0,.45*relax+z*g)
  }
  turn(j('thumb_01'),.16*d.hold,0,(.39+12*d.delta)*d.hold-.12*(d.reach-d.hold))
  turn(j('thumb_02'),0,0,(.03+19.5*d.delta)*d.hold)
 }
 // The face and skeleton read the same action clock. A chant is a single
 // visit, not a repeating shop action. Do not restart at the last frame.
 function ritePose(a,time=0){
  const demo=a.motion,rite=a.rite
  const kind=demo?demo==='诵念'||a.handTool==='juzu'?'chant':demo==='互礼'?'bow':null:rite?.kind
  if(!kind||a.cart||a.handTool&&a.handTool!=='juzu'||kind==='chant'&&a.suit&&a.handTool==='')return null
  const chant=kind==='chant'
  const duration=demo?(chant?10:3):rite.duration
  const elapsed=demo?min(duration,(a.motionTime??time)%(chant?10:4)):min(duration,rite.elapsed)
  const edge=min(elapsed,duration-elapsed)
  if(!chant){
   // A shorter response follows the leading pilgrim's first movement.
   const reply=!demo&&a.role!=='僧侣'
   const t=elapsed-(reply?.204:0)
   const bow=ease((t-.13)/.82)*ease((2.5-t)/1.04)*(reply?.77:.935)
   return {kind,duration,elapsed,bow,chant:0,voice:0,eyes:.52*bow}
  }
  const raise=ease((edge-.23)/.94),pinch=ease((edge-.66)/.79)
  const breath=elapsed*(1.91+.084*((a.id||0)%3))
  const phrase=sin(breath-.2)
  const speak=ease((edge-1.63)/.58)*(1-.92*max(0,cos(breath-.07))**12)
  const voice=speak*(.081+.64*sin(10.7*elapsed+.36*phrase)**2+.19*sin(5.1*elapsed)**2)
  const bow=.43*sin(PI*bound((edge-.74)/1.47))**2+.108*raise
  const roll=speak*sin(2*breath+.47)
  return {kind,duration,elapsed,chant:raise,bow,voice,eyes:raise*(.66+.13*phrase),
   edge,pinch,roll,x:-.306+.288*raise+.005*roll,
   y:.209+.129*raise+.096*bow+.007*phrase*raise,z:.978+.269*raise-.128*bow+.009*phrase*raise}
 }
 // Grip the top bead with the left index and thumb. The right fingers
 // close across the third bead on the descending side of the same ring.
 function beadDigits(j,s,pinch){
  const free=s>0?1-pinch:0
  turn(j('index_01'),.116+.09*free,0,s*(.632-.22*free))
  turn(j('index_02'),0,0,s*(.599-.18*free));turn(j('index_03'),0,0,.31*s)
  turn(j('thumb_01'),-.046-.17*free,0,s*(.354-.22*free))
  turn(j('thumb_02'),0,0,.139*s);turn(j('thumb_03'),0,0,.05*s)
  for(const [name,x,y,z,t] of beadFingers){
   turn(j(name+'_01'),x,0,s*y);turn(j(name+'_02'),0,0,s*z);turn(j(name+'_03'),0,0,s*t)
  }
 }
 const beadFingers=[['middle',-.124,.72,.85,.27],['ring',-.136,.57,.94,.38],['pinky',-.153,.59,.93,.43]]
 // Inverse of the left hand orientation at the end of the lift. The
 // string rolls out of the palm and hangs vertically during recitation.
 const beadBind=[.95882839,.14782643,.24247779,.28381005,-.46873432,-.83650464,-.00999983,.87088203,-.49139041]
 function beadSocket(){
  const grip=16*id.ik_hand_gun,l=16*id.hand_l
  skin.fill(0,grip,grip+16)
  for(let j=0;j<3;j++)for(let i=0;i<3;i++)
   skin[grip+4*j+i]=skin[l+i]*beadBind[3*j]+skin[l+4+i]*beadBind[3*j+1]+skin[l+8+i]*beadBind[3*j+2]
  skin[grip+15]=1
  for(let i=0;i<3;i++)skin[grip+12+i]=skin[l+12+i]-.197863*skin[l+i]+.091305*skin[l+4+i]+.728654*skin[l+8+i]-
   (.37*skin[grip+4+i]+1.02*skin[grip+8+i])
 }
 // Only the render submission can keep an interrupted prop for a few
 // more frames. Never replace the simulated outfit, stock or action.
 const ledgers=new WeakMap()
 function closeLedger(a,t,suit){
  if(a.motion||!suit)return suit
  let h=ledgers.get(a)
  if(!h&&suit.tool!=='ledger')return suit
  if(h&&(t<h.tick||t-h.tick>.26)){
   ledgers.delete(a);h=null
  }
  if(suit.tool==='ledger'){
   if(!h||h.end!==undefined){h={};ledgers.set(a,h)}
   h.suit=suit;h.tick=t
   return suit
  }
  if(!h)return suit
  if(!suit.tool&&!suit.prop&&!suit.bedding&&!suit.exchangeProp&&!a.exchange&&!a.station&&!a.inspection&&
     !a.restWeight&&!a.rescue&&!a.carry&&!a.cart&&h.clock>0&&h.clock<6.93){
   if(h.end===undefined){
    h.start=t
    h.end=t+max(.16,.59*min(1,h.clock/1.45,(7-h.clock)/1.55))
   }
   if(t<h.end){h.tick=t;return h.suit}
  }
  ledgers.delete(a)
  return suit
 }
 // The paper, brush and ink share one clock. The district controls the
 // duration of the job. A fitting-room loop lasts exactly seven seconds.
 function ledgerPose(a,t,demo,xform){
  if(xform)xform.bookStart??=t
  const timed=!demo&&a.assignment?.duration>0&&a.assignmentTime>=0
  const hold=!demo&&ledgers.get(a),leaving=hold?.end!==undefined
  // Far shops advance in batches of up to .3 s. Continue the visual
  // stroke between district ticks without advancing the business clock.
  const lag=Number.isFinite(a.lastTick)?min(.45,max(0,t-a.lastTick)):0
  const elapsed=timed?7*bound((a.assignmentTime+lag)/a.assignment.duration):(t-(xform?.bookStart??0))%7
  if(hold&&!leaving)hold.clock=elapsed
  const origin=leaving?hold.clock:elapsed
  const out=leaving?bound((t-hold.start)/(hold.end-hold.start)):0
  const clock=leaving?origin<1.45?origin*(1-out):7-min(1.55,7-origin)*(1-out):origin
  const side=min(clock,7-clock)
  const lift=ease((side-.045)/.85),open=ease((side-.39)/.56)
  const press=ease(min((clock-.97)/.48,(6.03-clock)/.58))
  const pen=ledgerTrace(max(0,min(4,origin-1.45)))
  a.ledgerOpen=open;a.ledgerProgress=pen.progress
  if(xform&&ledgerStarts){
   // Repeated passes must not re-emit a mark. Entering view midway
   // through the task must not replay all earlier brush contacts either.
   const previous=xform.ink
   if(!leaving&&pen.progress>previous&&xform.player.state==='write'){
    for(let i=0;i<ledgerStarts.length;i++){
     if(previous<ledgerStarts[i]&&ledgerStarts[i]<=pen.progress)signal(a,'stroke','write',i)
    }
   }
   xform.ink=pen.progress
  }
  const beat=(origin+(leaving?t-hold.start:0))*tau/7,breath=sin(beat*2),sway=sin(beat*3)
  const x=-.234+.066*lift+.005*sway
  const y=.166+.134*lift+.008*breath
  const z=.916+.139*lift+.009*breath
  const angle=PI/2-.48*(1-lift)+.052*lift+.032*sway
  const c=cos(angle),s=sin(angle)
  // Book-local coordinates of the supporting wrist. In the open hand
  // the plane of the palm sits 31 mm above the wrist. The fingers reach
  // under the left leaf, and the thumb curls outside the edge.
  const X=x+.264,Y=y-.018*c+.823*s,Z=z-.018*s-.823*c
  const px=pen.x+X,py=(pen.y+pen.lift)*c-pen.z*s+Y,pz=(pen.y+pen.lift)*s+pen.z*c+Z
  const pitch=.28+.378*lift+.063*sin(beat*6),roll=.53-.32*lift+.051*cos(beat*7)
  // Solve the wrist from the transformed nib. Move the handle between
  // the pads of the thumb, index and middle finger before rotating it.
  const h=.01341*sin(pitch)+.142*cos(pitch)
  // Turn the fingers across the page, in line with the forearm. Rotate
  // the offset from the nib as well as the written wrist orientation.
  const yaw=.45+.47*lift,u=.041*cos(roll)+h*sin(roll),v=.01341*cos(pitch)-.142*sin(pitch)
  const dx=px+u*cos(yaw)-v*sin(yaw),dy=py+u*sin(yaw)+v*cos(yaw)
  const dz=pz-.041*sin(roll)+h*cos(roll)
  const arc=.056*sin(PI*press)
  return {x,y,z,angle,lift,press,pitch,roll,yaw,
   rightX:(.273-.058*lift)*(1-press)+dx*press,
   rightY:(.145+.118*lift)*(1-press)+dy*press,
   rightZ:(.925+.297*lift)*(1-press)+dz*press+arc}
 }
 function ledgerSockets(){
  const l=16*id.ik_hand_l,r=16*id.ik_hand_r
  // Derive both bind transforms from the actual final wrist, including
  // transitions from a different motion. The left hand is palm-up.
  for(let j=0;j<3;j++){
   const x=skin[l+j],y=skin[l+4+j]
   skin[l+j]=-y;skin[l+4+j]=x
   skin[l+12+j]-=.293*x+.209*y+.015*skin[l+8+j]
   skin[r+12+j]+=-.030*skin[r+j]+.02659*skin[r+4+j]
  }
 }
 // The shaft sits inside the arc of the bent index finger. The thumb
 // supports the upper end and the middle finger braces the lower end.
 // Keep the spread between adjacent finger bases even on coarse poses.
 const brushGrip=[
  ['index',.06,.73,1.15,.38,-.133],
  ['middle',-.22,1.08,.47,.38,-.147],
  ['ring',-.235,.98,.79,.38,-.157],
  ['pinky',-.262,1.03,.81,.38,-.181],
 ]
 function ledgerDigits(j,s){
  for(const [name,fan,a,b,c,flat] of brushGrip){
   turn(j(name+'_01'),s>0?fan:0,0,s>0?a:-flat)
   turn(j(name+'_02'),0,0,s>0?b:-flat*.81)
   turn(j(name+'_03'),0,0,s>0?c:-flat*.45)
  }
  turn(j('thumb_01'),s>0?.22:.09,0,s>0?-.15:-.16)
  turn(j('thumb_02'),0,0,s>0?-.05:-.06)
 }
 // A bundle has two potential draw owners, but one world transform. Do not
 // depend on which character was rendered first, or reuse the peer palette.
 // Anchor Z is the support plane, including for a hand-to-hand transfer.
 function exchangePose(a,e){
  const b=e.player?{rank:1}:actors?.get(e.peer),suit=a.suit
  if(!b||!suit?.exchangeProp||!e.anchor)return null
  const [x,y,z]=e.anchor,d=e.giver,t=e.elapsed
  const A=a.angle,w=a.width||1,h=a.height||1
  const X=((x-a.x)*sin(A)-(y-a.y)*cos(A))/w
  const Y=((x-a.x)*cos(A)+(y-a.y)*sin(A))/w
  const Z=(z+suit.exchangeBase-(a.z||0))/h
  // The customer keeps the ordinary model axes when leaving with the load.
  // The shopkeeper looks at its opposite side, even for an inbound delivery.
  const sign=b.rank===0?1:a.rank===0?-1:d?1:-1
  const dir=(Number.isFinite(e.yaw)?e.yaw+(sign<0?PI:0):atan2(b.y-a.y,b.x-a.x))-A
  // Merchandise on display belongs to the counter at both handover
  // boundaries. The shopkeeper checks the weight, replaces it on the
  // same board, then opens the hands and stands up before his turn ends.
  const receive=!e.direct&&a.rank===0&&!d&&e.kind==='送货'
  const offer=!e.direct&&a.rank===0&&d&&e.display&&e.kind!=='送货'
  const at=offer||receive?1:d?ease((t-.06)/.68):1-ease((t-1.12)/.62)
  const release=e.direct?1.12:.74
  let grasp=d?1-ease((t-release)/.32):ease((t-.68)/.44)
  let weight=d?1-ease((t-release-.18)/.46):ease((t-.21)/.56)
  let lean=at*(d?1-ease((t-release)/.59):ease((t-.29)/.81))
  let shift=0,rise=0
  if(receive){
   const check=sin(PI*bound((t-1.12)/.26))**2
   rise=.036*check;shift=-.022*check
   grasp*=1-ease((t-1.38)/.29)
   lean*=1-ease((t-1.38)/.4)
   weight*=1-ease((t-1.4)/.38)
  }else if(offer){
   // Briefly draw the near edge in, then guide the parcel forward to
   // the shared anchor. Keep its base on the board throughout the slide.
   shift=-.034*sin(PI*bound((t-.46)/.28))**2
   grasp*=ease((t-.11)/.35)
   weight*=ease(t/.39)
   lean*=ease(t/.46)
  }
  const yaw=atan2(sin(dir),cos(dir))*at
  const prop=suit.exchangeProp
  return {at,grasp,weight,lean,sign,yaw,X:X-sin(yaw)*shift/w,Y:Y+cos(yaw)*shift/w,Z:Z+rise/h,c:cos(yaw),s:sin(yaw),
   W:1+at*(1/w-1),H:1+at*(1/h-1),
   gripZ:prop==='bolt'?-.013:prop==='greens'?.01:0,
   depth:e.direct?.13:prop==='bolt'?.058:prop==='sack'||prop==='greens'?.047:.073}
 }
 function placeBundle(p,lean,drop,reachY,reachZ){
  const {at,X,Y,Z,W,H}=p,u=1-at
  const angle=lean*u,f=cos(angle),g=sin(angle)
  p.x=X*at
  p.y=Y*at+u*(.37*cos(lean)+.02*sin(lean)+reachY)
  const restZ=1.04-drop+.37*sin(lean)-.02*cos(lean)+reachZ
  // Lift the leading edge before reaching past the lip of a low counter.
  p.z=Z*at+restZ*u+sin(PI*at)*(.056+.35*max(0,Z-restZ))
  p.contact=.236*W
  p.offY=-p.depth*at*W*f-p.gripZ*at*H*g
  p.offZ=-p.depth*at*W*g+p.gripZ*at*H*f
  p.f=f;p.g=g
 }
 function writeBundle({x,y,z,sign,c,s,W,H,f,g}){
  const k=16*id.ik_hand_gun,r=sign*W
  skin[k]=c*r;skin[k+1]=s*r;skin[k+2]=0
  skin[k+4]=-s*r*f;skin[k+5]=c*r*f;skin[k+6]=r*g
  skin[k+8]=s*g*H;skin[k+9]=-c*g*H;skin[k+10]=f*H
  skin[k+12]=x-.37*skin[k+4]-1.02*skin[k+8]
  skin[k+13]=y-.37*skin[k+5]-1.02*skin[k+9]
  skin[k+14]=z-.37*skin[k+6]-1.02*skin[k+10]
 }
 // The display piece is drawn exactly once by the shop. Both hands track
 // its unscaled world surface even when the proprietor is unusually short.
 // Fixed furnishings supply their actual top, not the shelf underneath.
 function workSurface(a){
  const q=a.inspection||a.station,v=a.inspection?q.anchor:q.top
  if(!v||q.elapsed<0||!Number.isFinite(q.duration))return null
  const w=a.width||1,h=a.height||1,A=a.angle
  const x=v[0]-a.x,y=v[1]-a.y
  const X=(x*sin(A)-y*cos(A))/w,Y=(x*cos(A)+y*sin(A))/w
  const item=a.inspection&&a.suit?.inspectionProp
  const top=item?(a.suit.inspectionBase??.146)+(goodsTop[item]??.15):0
  const Z=(v[2]+top-(a.z||0))/h
  const elapsed=q.elapsed,remaining=q.duration-elapsed
  const approach=min(elapsed,remaining)
  const rise=ease(approach/.46),reach=ease((approach-.32)/.49)
  const kind=a.inspection?'check':q.kind
  const effort=bound((hypot(X,Y,max(0,1.32-Z))-.49)/.35)
  const high=ease((Z-.94)/.26)
  const phase=elapsed*(kind==='rice'?2.73:kind==='silk'?2.48:kind==='greens'?2.82:2.05)
  return {X,Y,Z,w,h,kind,item,elapsed,rise,reach,phase,effort,high,top,
   empty:kind==='check'||kind==='rice'||kind==='silk'||kind==='greens'}
 }
 // Support distance from ankle to the lowest N foot vertex, including the
 // tabi and waraji when kneeling on the instep. Samples every 0.125 rad.
 const instep=[95,112,128,145,161,176,188,197,203,206,205,201,195,187,178,166,152,135,116,96,74,66,67,68,69]
 function foldedHeight(pitch){
  const k=-pitch*8,i=Math.floor(k)
  return (instep[i]+(instep[i+1]-instep[i])*(k-i))*.001
 }
 // IK retains twist from the incoming leg pose. Seed it with the same small
 // knee bend on every attempt, independent of a previous actor's breath.
 for(const {j,s} of limbs)leg(j,s,0,1,0,0,.006,0,0,0,0,0,0)
 for(const limb of limbs)limb.kneeSeed=limb.saveLeg()
 const entering=rest.slice(),legRest=[]
 function seated(a,w,cross,sleep,local,left,right){
  if(w<.075)entering.set(pose)
  const side=(a.id||0)%2?1:-1
  const q=ease(w),transition=sin(PI*q),resting=ease((w-.63)/.37)
  const breath=sin(local*1.74),nod=sleep*(.72+.28*sin(local*1.13))
  const base=.5*(left+right)
  const hipY=(cross?-.178:-.062)*q+.041*transition
  const hipZ=(cross?.163:.339)+base
  pose[id.pelvis*7]+=.052*side*transition
  pose[id.pelvis*7+1]=hipY
  pose[id.pelvis*7+2]+=(hipZ-pose[id.pelvis*7+2])*q
  const lean=-.015-.48*transition-(cross?.133:.045)*q-.121*nod+.014*breath
  turn(id.spine_01,lean,-.072*transition*side,-.057*transition*side+.041*nod*side)
  turn(id.spine_02,-.073*transition-.091*nod)
  turn(id.spine_03,.012*breath-.078*nod,0,.042*nod*side)
  const look=(a.look||0)*(1-sleep)+.068*sin(local*1.09)*(1-sleep)
  turn(id.neck_01,-.088*q-.152*nod,.34*look,.061*nod*side)
  turn(id.head,-.023-.147*transition-.223*nod+.024*sin(local*1.39),.66*look,.097*nod*side)
  for(const {j,s,legIK,arm,saveLeg,restoreLeg} of limbs){
   const lead=s===side
   const fold=cross?ease((w-(lead?.52:.09))/.41):ease((w-(lead?.24:.05))/.69)
   const floor=s>0?right:left
   // Fold one leg before the other, shift weight onto the forward foot
   // while rising. The opposite knee bears weight until both feet recover.
   // Seated legs have no remaining dynamic target on a level surface.
   // Cache only this exact lower-body end pose, never a whole character.
   const key=(side>0?4:0)+(cross?2:0)+(s>0?1:0)
   const fixed=w===1&&left===0&&right===0
   if(fixed&&legRest[key]){
    restoreLeg(legRest[key])
   }else if(cross){
    const pitch=lead?.45*sin(PI*fold)**2:0,c=cos(.5*pitch),d=sin(.5*pitch)
    const open=ease((w-.14)/.86),yaw=s*(lead?1.68:1.90)*fold
    const x=s*(.103-.111*fold+(lead?.177*ease(w/.33)*(1-fold):0))
    const y=lead?.406*ease((w-.37)/.33):.204*fold
    const z=floor+.095+.089*sin(PI*fold)
    legIK(pose,[x,y,z],[s*(.12+.79*open),.83-.59*open,.44-.21*open],{
     orientation:[d*cos(yaw*.5),d*sin(yaw*.5),c*sin(yaw*.5),c*cos(yaw*.5)]})
   }else{
    const pitch=-2.375*fold
    const x=s*(.103+.027*q),y=-.086*q+(lead?.09:-.135)*transition
    const z=floor+foldedHeight(pitch)+.002*sin(PI*fold)
    legIK(pose,[x,y,z],[s*(.103+.04*q),.78,.44-.39*q],{orientation:[sin(pitch*.5),0,0,cos(pitch*.5)]})
   }
   if(fixed&&!legRest[key])legRest[key]=saveLeg()
   turn(j('ball'),0)
   const contact=ease(w*2.08)
   turn(j('upperarm'),-.02,s*.048,-s*(.087+.182*sin(PI*ease(w/.47))))
   const x=s*(.32-.209*ease(w/.485)+(cross?.165:.031)*resting)
   const y=hipY+.245+.147*transition-(cross?.022:.073)*resting
   const kneeHeight=lead?.037:s<0?.027:.020
   const z=pose[id.pelvis*7+2]+.118+(cross?.075*q+.095*transition+kneeHeight*resting:(s>0?-.016:-.021)*resting)+.012*(lead?1:-1)*transition
   const roll=-s*(.19+1.22*resting),pitch=1.18+.391*q
   const p=sin(.5*pitch),c=cos(.5*pitch),u=sin(.5*roll),v=cos(.5*roll)
   // Turn the palms towards the thighs, and then angle the fingers down
   // their slope. Move the elbows back enough to clear the rising knees.
   const slope=(cross?-.18:-.52)*resting*.5,h=cos(slope),b=sin(slope)
   arm(pose,[x,y,z],[s*(.358-.068*resting),-.215,.51+(cross?.74*transition:0)],{
    weight:contact,orientation:[v*(h*p+b*c),u*(h*c+b*p),u*(-h*p+b*c),v*(h*c-b*p)]})
   pronate(j)
  }
  if(w<.075)anim.mixPose(pose,pose,entering,1-ease(w/.075),mask)
 }
 const upright=rest.slice(),bedLegs=[]
 function lieDown(amount,local,floor){
  if(amount<1)upright.set(pose)
  const breath=sin(local*1.37)
  const side=ease((amount-.12)/.84),yaw=ease(amount/.62)
  const hip=7*id.pelvis,q=ease(amount)
  pose[hip]=.108*q+.47*q*(1-q)**2
  pose[hip+1]+=(.018-pose[hip+1])*q
  pose[hip+2]+=(.226+floor-pose[hip+2])*q
  turn(id.pelvis,0,PI*.5*yaw,PI*.5*side)
  turn(id.spine_01,-.117+.008*breath,0,-.19)
  turn(id.spine_02,-.041,-.04,.09)
  turn(id.spine_03,-.018+.006*breath,.098,.15)
  turn(id.neck_01,-.111,.087,.636)
  turn(id.head,-.024,-.041,-.39)
  for(const {j,s} of limbs){
   if(s>0){
    turn(j('clavicle'),0,.71)
    turn(j('upperarm'),1.12,-.36,.05)
    turn(j('lowerarm'),1.99)
    turn(j('hand'),-.17)
    turn(j('thigh'),.70)
    turn(j('calf'),-1.43)
    turn(j('foot'),.29)
   }else{
    turn(j('clavicle'),0,-.38)
    turn(j('upperarm'),.68,0,.28)
    turn(j('lowerarm'),1.91,-.17,.48)
    turn(j('hand'),.11)
    turn(j('thigh'),.96)
    turn(j('calf'),-1.76)
    turn(j('foot'),.25)
   }
  }
  if(q<1)for(let i=7*id.spine_01;i<pose.length;i+=7){
   const k=i+3
   const sign=pose[k]*upright[k]+pose[k+1]*upright[k+1]+pose[k+2]*upright[k+2]+pose[k+3]*upright[k+3]<0?-1:1
   const w=q
   for(let j=k;j<k+4;j++)pose[j]=pose[j]*w*sign+upright[j]*(1-w)
   const inv=1/hypot(pose[k],pose[k+1],pose[k+2],pose[k+3])
   for(let j=k;j<k+4;j++)pose[j]*=inv
  }
  // Brace on the right palm, then transfer the load to the forearm.
  // Approach well inside the arm span to avoid straight-elbow snaps.
  const brace=ease((amount-.26)/.22)*(1-ease((amount-.68)/.19))
  if(brace){
   const x=-.307+.183*(1-ease((amount-.29)/.293))
   const z=floor+.06185+.31*(1-ease((amount-.28)/.293))
   limbs[1].arm(pose,[x,.364,z],[-.62,.184,.109+floor],{weight:brace,orientation:[.5,-.5,.5,.5]})
  }
  // Keep each shin and thigh at bind length as the shins unfold.
  // Rotating a kneeling foot directly through a quarter roll drives
  // the toes through the mat. Solve ankle support in the turning frame
  // and use the intended knee position to keep both knees flexed.
  const az=yaw*PI*.5,roll=side*PI*.5,U=cos(az),V=sin(az),R=cos(roll),S=sin(roll)
  for(const {s,j,legIK,saveLeg,restoreLeg} of limbs){
   const lower=s>0,fixed=q===1&&floor===0,key=+lower
   if(fixed&&bedLegs[key]){
    restoreLeg(bedLegs[key])
    continue
   }
   const x=s*.103*R-.014*S,z=pose[hip+2]-s*.103*S-.014*R
   const arch=sin(PI*q)
   // Initial bearings and knee height are from the solved seiza pose.
   const beta=-s*.083629*(1-q)+(lower?.87:.62)*q
   const gamma=(PI-s*.005166)*(1-q)+(lower?2.30:2.205)*q-1.21*arch*(1-q)
   const pitch=-2.375*(1-q)-.42*q
   const zk=floor+.1069715*(1-q)+(lower?.143:.337)*q+(lower?.001:.049)*arch
   const clearance=lower?-.018*ease((q-.112)/.205)*arch:.189*q+.024*arch
   const zf=floor+foldedHeight(pitch)*R+.066*S+clearance
   const thigh=Math.sqrt(max(0,.409**2-(zk-z)**2)),calf=Math.sqrt(max(0,.369**2-(zf-zk)**2))
   const kx=x-thigh*sin(beta),ky=thigh*cos(beta)
   const fx=kx-calf*sin(gamma),fy=ky+calf*cos(gamma)
   const b=sin(roll*.5),c=cos(roll*.5),p=sin(pitch*.5),d=cos(pitch*.5)
   const u=sin(.5*az),v=cos(.5*az)
   const X=-b*u,Y=b*v,Z=c*u,W=c*v
   legIK(pose,[pose[hip]+U*fx-V*fy,pose[hip+1]+U*fy+V*fx,zf],
    [pose[hip]+U*kx-V*ky,pose[hip+1]+U*ky+V*kx,zk],
    {orientation:[X*d+W*p,Y*d+Z*p,Z*d-Y*p,W*d-X*p]})
   if(fixed)bedLegs[key]=saveLeg()
  }
 }
 // A full mat cannot roll under planted knees. Keep a flat middle
 // section and move both ends away from the sitter. The fixture and
 // the wrists use this same edge curve in both directions.
 function bedRoll(t){return ease((t-.26)/.48)}
 function bedMoment(t){return min(t%16,16-t%16)}
 function bedDemo(t){return bound((bedMoment(t)-1.8)/2.1)}
 function spreadBed(t,floor,contact){
  const roll=bedRoll(t),w=ease(min(t,1-t)/.26)*contact
  if(w<=0)return
  if(w<1)upright.set(pose)
  const edge=.407+.533*roll
  const angle=.98+.49*roll
  // Hinge the waist above the seated hips. Preserve both leg chains
  // and the length of the first spine link as the chest comes forward.
  const b=id.spine_01*7
  pose[b+1]=.153*sin(angle*.79*w)
  pose[b+2]=.153*cos(angle*.79*w)
  turn(id.spine_01,-angle*.79)
  turn(id.spine_02,-angle*.19)
  turn(id.spine_03,-angle*.09)
  turn(id.neck_01,-.04+.095*roll)
  turn(id.head,.09+.29*roll)
  for(const {s,j,arm} of limbs){
   turn(j('clavicle'),0,s*.207)
   turn(j('upperarm'),.4,0,-s*.19)
   // Two palms outside the pillow edges, pressing the top of a
   // 60 mm roll. The separate 12 mm bedding lift is applied later.
   arm(pose,[s*.28,edge-.085,floor+.179],[s*.54,.07,.35+floor],{orientation:[.5,-s*.5,s*.5,.5]})
   pronate(j)
  }
  if(w<1){
   anim.mixPose(pose,pose,upright,1-w,mask)
   pose[b+1]=.153*sin(angle*.79*w)
   pose[b+2]=.153*cos(angle*.79*w)
  }
 }
 function sample(a,time,still=false){
  pose.set(rest)
  const demo=still?'静立':a.motion&&a.handTool==='juzu'?'诵念':a.motion,act=demo||a.activity||''
  const seed=((a.id||0)*.61803398875)%1,t=still?0:demo?a.motionTime??time:time,local=t+seed*7.2
  const door=act==='开门'||act==='关门'
  const shutter=!still&&(demo?door&&a.sliding:a.shutter?.handle)&&shutterPose(a,demo,t)
  const onFloor=act==='正坐'||act==='盘坐'||act==='打盹'
  const onBed=demo&&act==='侧卧',bedTime=onBed?bedMoment(t):0
  const rolling=demo?onBed?bedDemo(t):1:a.bedding||a.suit?.bedding?bound(a.bedRoll??1):1
  const sleep=demo?onBed?bound(bedTime-5.75):act==='打盹'?bound(min((t%8-2)/1.2,6-t%8)):0:rolling<1?0:bound(a.sleep||0)
  // Unfolding from cross-legged sitting would swing a foot off the mat.
  const recline=demo?onBed?bound((bedTime-4.2)/2.55):0:a.restStyle==='盘坐'?0:bound(a.lying||0)
  // When a fire interrupts both stages in the same tick, still pass
  // through the seated posture before unbending the legs.
  const total=(demo?onBed?bound(bedTime/1.8):onFloor?bound(min(t%8,8-t%8)*.5):0:bound(a.restWeight||0))+recline
  const resting=bound(total),lying=bound(total-1)
  const onset=(t+(act==='停步'?1.36:0))%3.12
  const ramp=act==='起步'||act==='停步'?bound(min(onset-.31,2.81-onset)/.62):null
  const speed=demo?ramp!==null?ramp*1.18:speeds[act]||0:a.speed||0
  const m=demo?ramp??+(speed>0):bound(a.strength??speed)
  // A nearby actor can be submitted only to a reflection or shadow pass.
  // Those lower-rate updates did not sample the floor for this position.
  const feet=!demo&&!shutter&&!(a.poseLOD??a.lod)&&groundSamples.get(a)
  const stride=feet?.stride||walkStride(a),phase=demo?(ramp!==null?onset*1.18:t*speed)/stride:a.phase||0
  const r=phase*tau,hurry=bound((speed-1.32)/1.73)
  const slow=sin(local*(1.72+.36*seed)),wave=sin(local*(2.92+.54*seed))
  const rite=!still&&(a.rite||demo)&&ritePose(a,t)
  const beads=rite?.kind==='chant'?rite:null
  const prepareBeads=!demo&&a.riteQueued==='chant'&&!a.handTool
  const cart=demo?act==='推车'&&!beads:a.cart
  const tool=cart?'':beads?'juzu':a.handTool??(demo?tools[act]:a.carry?'crate':'')
  const lamp=tool==='lantern'
  const parasol=tool==='parasol'&&!a.parasol?.stowed
  const folding=resting>.0001&&!tool&&!cart
  const prop=a.suit?.prop
  const box=tool==='crate'||tool==='sack'||tool==='bolt',yoke=tool==='pole'
  const sling=!demo&&a.suit?.packed==='bolt'&&a.pack?.item==='细绢'&&!a.exchange&&
   (a.pack.phase==='worn'?!tool||parasol:tool==='bolt'&&['fasten','unfasten'].includes(a.pack.phase))?silkSling(a.pack):null
  const strap=sling&&!sling.worn?sling:null
  const store=!demo&&a.pack?.item==='细绢'&&a.pack.phase==='store'&&a.pack.anchor&&
   (a.suit?.packed==='bolt'||!tool&&a.pack.elapsed>=.96)?storeSilk(a,a.pack):null
  const rack=!demo&&yoke&&a.yoke&&a.yoke.phase!=='parked'?rackJob(a):null
  const unload=rack?.moving?rack:null
  const greet=demo?+(act==='行礼'):bound(a.greet||0)
  const reserved=a.temper==='寡言',warm=a.temper==='和气',age=bound(((a.age||36)-41)/32)
  const greeting=demo?t%3.1:a.greetTime||0
  const prayerTime=!demo&&!rite&&a.journey&&act==='参拜'&&a.action==='参拜'&&!tool&&!cart&&
    speed<.07&&a.wait>0&&greet<.01?min(6.8+a.id%13-a.wait,a.wait):0
  const prayer=ease((prayerTime-.08)/.57),joinHands=ease((prayerTime-.46)/.52)
  const reverence=prayer?.84*prayer*sin(PI*bound((prayerTime-.81)/1.67))**2:0
  const bow=rite?rite.bow:greet*(reserved?.76:warm?1:.91)*sin(PI*bound(greeting/(1.63+.33*age)))**2+reverence
  const talk=act==='交谈'||act==='招呼'||act==='结伴'
  const point=act==='指向'||act==='围观'
  const fear=act==='避火'||act==='逃跑'||act==='恐惧'||act==='惊讶'
  const shield=act==='避雨'&&!a.hat,waiting=act==='等候'||act==='歇脚'||act==='休息'
  const speaking=demo?(t+seed*2.6)%2.6:a.speech??-1
  const phrase=sin(PI*bound(speaking/1.42))**2
  const listener=sin(PI*bound((speaking-1.42)/.89))**2
  const deal=!demo&&a.exchange&&exchangePose(a,a.exchange)
  const desk=!demo&&!deal&&!cart&&(a.inspection||a.station)&&workSurface(a)
  // Support a broad load with flat palms. The authored fingers already
  // curl inwards at rest. Open only the knuckles, keep the distal bend.
  const detail=!a.lod||!!strap||!!store
  const palm=detail&&(deal?deal.weight:unload?.loaded?unload.release:store?1-store.loose:strap?1-strap.loose:!demo&&box?1:0)
  const bundle=store?'bolt':deal?a.suit.exchangeProp:prop||tool
  const direct=deal&&a.exchange.direct?deal.at:0
  const curlArc=direct*(1-direct)
  const spread=bundle==='sack'?.132+.14*direct+.33*curlArc:bundle==='greens'?.186+.156*direct+.19*curlArc:
     bundle==='bolt'?.206:bundle==='parcel'?.237:.244
  const thumb=bundle==='sack'?.237-.252*curlArc:bundle==='greens'?.423:bundle==='bolt'?.28:.301
  const handoff=demo?act==='交接'?sin(PI*bound(t%3/1.78)):0:deal?0:bound(a.handoff||0)
  const fabric=tool==='bolt'&&1-m>.1
  const reachY=.081*handoff+(fabric?.031*wave*(1-handoff):0)
  const reachZ=.041*sin(handoff*PI)-.012*handoff+(fabric?.046*slow*(1-handoff):0)
  if(sling){
   const residual=1-ease(sling.u/.34)
   sling.dy=reachY*residual;sling.dz=reachZ*residual
  }
  const bucketTime=demo?t%3.2:a.bucketTime??-1
  const scoop=act==='取水'?sin(PI*bound(bucketTime/1.32))**2:0
  const pour=act==='泼水'?sin(PI*bound(bucketTime/(demo?1.6:.84)))**2:0
  const work=deal||desk?.empty||shutter?0:bound(max(handoff,demo?+(act==='整理货物'||door||act==='拿取'||act==='放置'):a.work||0))*(1-greet)*(1-m)
  const sit=demo&&(act==='坐下'||act==='起身')?(.5+(act==='坐下'?-.5:.5)*cos(tau*(t%5)/5))*(1-m):0
  const squat=act==='蹲下'?(.5-.5*cos(tau*(t%4)/4))*(1-m):.195*scoop
  const bend=act==='弯腰'||act==='拿取'||act==='放置'?.5-.5*cos(tau*(t%3)/3):.61*scoop+.165*pour
  const rawSpin=demo?act==='转身'?sin(2.2*t):0:min(1,max(-1,(a.turnRate||0)/3.75))
  const state=fear?'alarm':rite||prepareBeads||greet>.13||prayer>.01?'bow':cart?'push':deal||handoff>.01?'exchange':desk?.empty||shutter?'work':box||unload?.loaded?'carry':
     store?'carry':actions[tool]||(talk||point?'talk':work>.25?'work':speed>1.59?'run':m>.24?'walk':Math.abs(rawSpin)>.25?'turn':'idle')
  const xform=!still&&a.uid&&(a.lod||0)<2?update(a,t,state,rawSpin):null
  const spin=xform?xform.spin:rawSpin,pivot=spin*(1-m),step=(xform?xform.turn:t*1.42)*tau
  // Stance is set by distance. Arm timing lags the opposite foot, and the
  // elbow recovers a little later still. Vary the two sides independently
  // of the gait amplitude to keep same-pace silhouettes from repeating.
  const free=(!tool||lamp||parasol)&&!cart&&!folding&&act!=='侧移'&&!squat&&!sit&&!bend
  const gait=free?m*(1-greet)*(1-work):0
  const bias=((a.id||0)*31%41-20)/20,style=((a.id||0)*11%29)/28
  const lag=.065+.32*style-.092*hurry
  const armSpan=(.286+.111*seed)*(1-.21*age)*(reserved?.92:warm?1.06:1)*(1-.19*Math.abs(spin))
  const sway=gait*(.031+.016*seed)*sin(r-.08)
  const craft=tool&&!box&&!yoke&&tool!=='bucket'&&!lamp&&!parasol&&!beads,stir=tool==='pestle',sweep=tool==='broom',hoe=tool==='hoe'
  const fan=tool==='fan',write=tool==='ledger',measure=tool==='masu',smith=tool==='hammer'
  const book=write&&ledgerTrace&&!deal?ledgerPose(a,t,demo,xform):null
  if(!book){
   if(a.ledgerOpen!==undefined)a.ledgerOpen=a.ledgerProgress=0
   if(xform?.bookStart!==undefined)xform.bookStart=xform.ink=undefined
  }
  const cycle=demo?t:desk&&!desk.empty?desk.elapsed:xform?.player.time??local
  const stroke=sin(cycle*2.72),liftFan=.5+.5*sin(local*1.92)
  const blow=(cycle*3.61/PI)%2
  // A long backswing, accelerating downstroke and shorter recoil. Contact
  // stays at the half-cycle marker in the city graph and on the scrubber.
  const strike=blow<1?1-blow**3.1:1-(2-blow)**2.15
  const attention=craft?1-.66*max(0,sin(1.25*local))**14:0
  const concentration=book?book.lift*(.39+.15*book.press):(write?.47:sweep?.306:fan?.199:hoe?.33:smith?.32:stir?.433:.34)*attention
  const gaze=book?book.lift*(.165-.125*book.press+.034*a.ledgerProgress):(write?.145+.064*sin(local*1.15):sweep?-.109-.182*stroke:fan?-.212:smith?-.112:0)*attention
  const focus=focusTracks&&focusControl(a,t,still)
  const look=focus?focus.idle*.071*sin(local*.98)*(1-m)*(1-greet):
   still?0:rite?beads?-.046*beads.chant+.017*beads.roll:.03*slow:shutter?shutter.reach*(-.39+shutter.hold*(shutter.opening?.56:.19)):desk?.empty?desk.reach*(.116*sin(desk.phase-.35)-.048):
   (a.look||0)*(1-attention)+gaze+(act==='观察'?.66*sin(local*1.2):act==='回头'?1.38*sin(t*1.82):.071*sin(local*.98)*(1-m)*(1-greet))
  const nod=still?0:(a.nod||0)+(act==='点头'?-.215*sin(t*4)**2:talk?.054*wave*phrase-.141*listener:shield?-.167:waiting?-.067*max(0,slow):0)
  const left=demo?0:a.contactL??-(a.slope||0)*.5
  const right=demo?0:a.contactR??(a.slope||0)*.5
  const sideways=act==='侧移'
  const weight=sweep?.036+.019*stroke:smith?.042-.027*strike:hoe?.062-.038*wave:craft?.017:0
  const shift=sweep?-.107:smith||hoe?-.119:book?0:write?.062:craft?-.051:0
  const lockFeet=feet&&(feet.hold||m>.01||feet.pivot||feet.stop<.42)
  const twist=pivot*(feet?(feet.pivot||feet.stop<.42||plantEnabled&&feet.transfer&&feet.reset?0:1-bound(m/.21)):1)
  // A porter absorbs the load with the knees. The torso follows shortly
  // after contact, especially when the carrier brakes before a handoff.
  const load=!demo&&box&&a.carry?m*(tool==='sack'?1:tool==='bolt'?.24:.71)*(1-handoff):0
  const brace=load*(.022+.013*cos(2*r-.42)+.046*max(0,m-speed/1.02))
  const carried=strideEnabled&&!demo&&!unload&&!deal&&a.carry?m*(yoke?.65:box?1:0):0
  let drop=.006+.003*slow*(1-sit)+m*(.012+.052*cos(r)**2)+.014*load+.039*bow+.324*squat+.267*sit+.076*bend+.013*Math.abs(pivot)+(sideways?.026:0)+weight-min(0,max(-.33,min(left,right)))
  // Retain a little knee bend under a load throughout mid-stance instead
  // of fully extending the legs twice per cycle and pitching the cargo.
  if(carried)drop+=carried*(.007+.019*sin(r-.12)**2)
  if(lockFeet)for(const {s} of limbs){
   const ankle=s>0?feet.right:feet.left
   let dz=(s<0?left:right)+m*(.105+.17*hurry)*ankle.swing+ankle.lift+.07*ankle.push
   let y=stride*forward(phase,s)*m+ankle.Y+s*(.055*twist*cos(step)+shift),x=ankle.X
   if(feet.transfer&&ankle.push){
    // Compute hip depth from the same rolling ankle used by the leg IK.
    const phi=((s<0?a.pitchL:a.pitchR)||0)-m*ankle.swing*(.29+.44*hurry)
    const sc=sin(phi)-sin(phi-ankle.push),cc=cos(phi)-cos(phi-ankle.push),off=.132*cc+.075*sc
    x-=off*sin(ankle.turn);y+=off*cos(ankle.turn)
    dz+=.132*sc-.059*cc-.07*ankle.push
   }
   // Keep six millimetres of knee flex near maximum extension. A soft
   // maximum avoids switching the limiting leg abruptly mid-stride.
   const margin=.778-dz-Math.sqrt(max(.20,.772**2-y*y-x*x))-drop
   drop+=.5*(margin+Math.sqrt(margin*margin+.003**2))
  }
  if(feet?.transfer){
   // The root follows the surveyed floor immediately. Limit the weight
   // transfer in world space instead of adding that change twice to the
   // local pelvis. This must also run for people carrying goods.
   const dt=a.lastTick-feet.hipTick,h=a.height||1,z=a.z||0
   if(!feet.reset&&dt>=0&&dt<.16&&feet.stepUntil>a.lastTick){
    const relative=(z-feet.hipBase)/h
    drop=max(relative-1.33*dt/h,min(relative+1.33*dt/h,drop))
   }else if(lockFeet&&!tool&&!feet.reset&&dt>=0&&dt<.16)drop=max(drop,(z-feet.hipBase-.50*dt)/h)
   feet.hipBase=z-h*drop;feet.hipTick=a.lastTick
  }else if(lockFeet&&!tool&&!a.cart&&!a.restWeight){
   const dt=a.lastTick-feet.droptime
   if(!feet.reset&&dt>=0&&dt<.16)drop=max(drop,feet.depth-.50*dt)
   feet.depth=drop;feet.droptime=a.lastTick
  }
  const burden=cart?.161:deal?.073*deal.weight+brace:box?.073+brace:yoke?.065:sweep?.212-.048*stroke:hoe?.223-.097*wave:smith?.204-.118*strike:
    book?.137*book.lift:write?.137:stir?.119+.023*cos(cycle*5.17):measure?.071:fan?.034:work*(.083+.041*wave)
  let lean=-.012+.012*slow-.067*m-.18*hurry-.23*bow-.44*squat-.36*bend-burden-.072*age-.071*(+shield)-.115*sit-.31*sin(PI*sit)-.096*pour
  if(strap)lean+=.073*strap.loose-.061*sin(PI*strap.u)**2
  if(store){
   placeBundle(store,lean,drop,reachY,reachZ)
   store.y+=.079*sin(PI*store.at)
   // The back room has a raised timber surface. It need not be at
   // exactly the same height as the two foot contacts at this spot.
   const q=store.sink,lift=max(-.03,min(.38,store.Z-.10)),hip=(.96-.61*lift)*q
   lean+=(-1.30+.48*lift-lean)*q
   drop+=(.51-.72*lift)*q
   // Fold at the hip as well as the waist. Keep the heels down as
   // the pelvis travels backward, the upper chest between the knees.
   pose[id.pelvis*7+1]-=.094*q
   pose[id.spine_01*7+1]+=.153*sin(hip)
   pose[id.spine_01*7+2]+=.153*(cos(hip)-1)
  }
  if(unload){
   const {sink,low,side,release}=unload
   // Transfer weight to the right heel and lower both hips. Keep the
   // front of the knees behind the tray while reaching for the cargo.
   lean+=.065*release-.26*sink-.67*low-(unload.loaded?.073*unload.rise:0)
   drop+=.257*sink+.245*low
   pose[id.pelvis*7]+=.131*side
   pose[id.pelvis*7+1]-=.09*sink
  }else if(shutter){
   const {X,Y,Z,reach,left:L,right:R,weight,settle,span,rebound}=shutter
   lean-=reach*(.104+.86*max(0,hypot(X-.18,Y,Z-1.32)-.49))
   const dip=.778-min(left,right)-Math.sqrt(max(.1,.770**2-span*span))
   drop=max(drop,(dip-rebound-.018)*settle)+.018*reach
   for(const [s,f,level] of [[-1,L,left],[1,R,right]]){
    const dx=f.x-.103*s-weight
    drop=max(drop,.778-level-f.lift-Math.sqrt(max(.1,.770**2-dx*dx)))
   }
   pose[id.pelvis*7]+=weight
  }else if(deal){
   placeBundle(deal,lean,drop,reachY,reachZ)
   // Bend the trunk and knees in proportion to the wrist's distance from
   // the shoulder. Never stretch the two links to compensate for stature.
   const effort=bound((hypot(deal.X,deal.Y,1.33-deal.Z)-.575)/.36)
   lean-=deal.lean*(.215+.46*effort)
   drop+=deal.lean*(.018+.169*effort**2)
  }else if(desk?.empty){
   lean-=desk.reach*(.173+.35*desk.effort+.046*cos(desk.phase)-.058*desk.high)
   drop+=desk.reach*(.021+.089*desk.effort**2)
  }else if(desk?.kind==='anvil'){
   drop+=max(0,.855-desk.Z)*.92*(1-strike)
  }
  const swivel=shutter?.088*shutter.reach:sweep?-.155*stroke-.082:smith?.175*(strike-.42):book?.075*book.lift:write?.075:fan?-.104*liftFan:0
  const tiltPole=yoke?(.016*slow+.024*m*cos(2*r+.24))*(rack?1-rack.land:1):0
  let yPole=yoke?-.334*sin(lean)-.011:0,zPole=yoke?1.087-drop+.334*cos(lean):0
  if(rack){
   rackPlacement(rack,yPole,zPole,lean,drop,slow,wave)
   yPole=rack.Y;zPole=rack.Z
  }
  const pailPitch=1.58+.14*wave*m-1.82*pour-.347*scoop
  const pailX=.424-.18*pour-.169*scoop,pailY=.095-.068*cos(r)*m+.392*Math.sqrt(pour)+.286*scoop+.014*cos(pailPitch)+.069*sin(pailPitch)
  const pailZ=.894+.027*slow+.441*Math.sqrt(pour)-.132*scoop+.014*sin(pailPitch)-.069*cos(pailPitch)
  // The bail rotates in a closed fist. Keep the centre of mass below that
  // hinge, with its swing lagging the hand and damping as the arm rises.
  const shade=parasol?parasolPose(a.parasol??(demo?parasolDemo(t):null),m,r,slow,spin,sling):null
  let lampX,lampY,lampZ,lampAngle,lampWrist
  if(lamp){
   let high=act==='查铺'||act==='查看异状'?1:act==='报更'?.77:act==='换更'?.55:0
   if(xform){
    const dt=t-xform.lastLamp
    if(dt>=0&&dt<.5)high=xform.levelLamp+(high-xform.levelLamp)*(1-Math.exp(-dt*5))
    xform.lastLamp=t;xform.levelLamp=high
   }
   const sway=m*(1-.76*high),swing=cos(r-lag)
   lampX=.459-.112*high+.012*sway*sin(r+.31)
   lampY=.221+.274*high-.061*sway*swing+.014*wave
   lampZ=1.053+.21*high+.015*slow+.018*sway*cos(2*r-.26)
   lampWrist=1.53+.09*high-.094*sway*swing
   lampAngle=PI/2+.128*sway*cos(r-lag-.95)+.032*slow-.042*spin
  }
  pose[id.pelvis*7+2]-=drop
  pose[id.pelvis*7+1]-=.278*sit+.163*squat
  turn(id.spine_01,lean,unload?.233*unload.side:box?0:.082*sin(r)*m+.036*wave*work+(focus?0:.095*spin)+swivel,box||unload?0:.036*cos(r)*m-.074*spin*m-.034*attention+sway)
  turn(id.spine_02,box?0:-.16*bow-.19*bend-.084*squat)
  turn(id.spine_03,.009*slow,cart?0:-.052*m*sin(r)+(focus?0:.11*spin)+(act==='回头'?.28*look:0)-.036*gait*cos(r-lag),-.67*sway)
  const incline=(a.elevation||0)+nod-concentration-(craft?0:.123*work)+(cart?.074:0)-.135*handoff-.138*scoop-(store?.103*(1-store.sink)+.22*sin(PI*store.sink):strap?.103*(1-strap.loose)+.31*sin(PI*strap.u)**2:.103*(+fabric))-.24*prayer-(beads?.28*beads.chant-.027*beads.roll:0)-(deal?.22*deal.weight-.19*deal.lean:0)-
   (desk?.empty?desk.reach*(.334-.11*desk.high-.067*sin(desk.phase)):0)-(shutter?shutter.reach*(.403-.22*shutter.hold):0)
  turn(id.neck_01,-.09*bow+.42*incline+(unload?.171*unload.low:0),.34*look-(unload?.27*unload.side:0),.28*(a.tilt||0))
  turn(id.head,-.023+.024*sin(local*1.47)-.061*bow+.076*m+.126*hurry+.58*incline,.66*look+(focus?focus.idle:1)*.041*sin(local*.91)-.048*m*sin(r),.72*(a.tilt||0))
  for(const {j,s,arm,pole,legIK,kneeSeed,restoreLeg} of limbs){
   const tilt=demo||a.lod?0:(s<0?a.pitchL:a.pitchR)||0
   const lock=!folding&&lockFeet&&(s>0?feet.right:feet.left)
   if(folding){
    restoreLeg(kneeSeed)
   }else leg(j,s,phase,stride,m,hurry,drop,min(.33,max(-.33,s<0?left:right)),sit,squat,.055*twist*cos(step)+shift,.063*Math.abs(twist)*max(0,s*sin(step))**2,tilt,lock?.swing)
   if(lock&&lock.push+Math.abs(lock.X)+Math.abs(lock.Y)+Math.abs(lock.turn)+lock.lift>.00001){
    const swing=lock.swing
    const y=stride*forward(phase,s)*m+lock.Y+s*shift
    const z=.095+(s<0?left:right)+m*(.105+.17*hurry)*swing+lock.lift
    const phi=tilt-m*swing*(.29+.44*hurry),a=.5*(phi-lock.push),b=lock.turn*.5
    // Roll the heel about the ball, then extend the toe joint oppositely.
    // Bind offsets are .132 forward and .059 below the ankle. Pressure
    // lies lower on the mixed-weight sole than on the bare toe joint.
    const sc=sin(phi)-sin(phi-lock.push),cc=cos(phi)-cos(phi-lock.push)
    const off=.132*cc+.075*sc
    turn(j('ball'),.19*m*swing+lock.push)
    legIK(pose,[s*.103+lock.X-off*sin(lock.turn),y+off*cos(lock.turn),z+.132*sc-.059*cc],[s*.14,.79,.44],
     {orientation:[sin(a)*cos(b),sin(a)*sin(b),cos(a)*sin(b),cos(a)*cos(b)]})
   }
   if(store?.sink){
    legIK(pose,[s*.103,0,.095+(s<0?left:right)],[s*(.103+.42*store.sink),.81,.44],
     {orientation:[sin(.5*tilt),0,0,cos(.5*tilt)]})
    turn(j('ball'),0)
   }else if(unload?.sink){
    const q=unload.sink
    legIK(pose,[s*.103,0,.095+(s<0?left:right)],[s*.103-.238*q,.81,.44],
     {orientation:[sin(.5*tilt),0,0,cos(.5*tilt)]})
    turn(j('ball'),0)
   }else if(shutter){
    const foot=s<0?shutter.left:shutter.right
    const level=s<0?left:right
    legIK(pose,[foot.x,0,.095+level+foot.lift],[foot.x,.73,.46],{orientation:[0,0,0,1]})
    turn(j('ball'),0)
   }else if(sideways){
    const q=max(0,s*sin(t*5))
    legIK(pose,[s*(.114+.106*q),.018,.095+.084*q*q],[s*.16,.79,.44],{orientation:[0,0,0,1]})
   }
   const swing=s*cos(r),freedom=(.81+.33*seed)*(1-.24*age)
   const arc=gait?s*cos(r-lag-.062*s*bias):0
   const recovery=gait?s*cos(r-lag-.26):0
   turn(j('clavicle'),.034*slow,s*(deal?.231*deal.lean:desk?.empty?.186*desk.reach:craft?.126:cart?.098:.052*m)-.076*s*arc*gait,-s*(craft?.078:.021*slow+.018*arc*gait))
   // Clear both trouser legs while standing. Keep the old moving and
   // gripping poses so this extra clearance fades out before the stride.
   const clearance=(beads||prepareBeads)&&s<0?.243:strap?.052*strap.loose:sling?.052+.083*m:unload&&!unload.loaded?.052*unload.rise:(!tool||lamp||parasol)&&!cart?(1-m)*.052:0
   const relaxed=.081-.326*swing*freedom
   const pendulum=-.117-.093*hurry-arc*armSpan*(1+s*.104*bias)+.024*wave+.036*s*spin
   const elbow=gait*(.082*bias+.083*age-.105*recovery+.045*s*spin)
   const passing=.051*(1-.85*arc*arc)
   turn(j('upperarm'),-.02+.026*sin(local+s)+m*relaxed+gait*(pendulum-relaxed)+.31*work+.15*bow,
        s*.048,-s*(.035+clearance+.042*m+.14*work+gait*(.023*arc+.042*style-.027+passing)))
   turn(j('lowerarm'),.166+.043*slow+m*(.068+.86*hurry)+.64*work+.39*bow+elbow,-s*(.046+.28*work+.093*gait*style))
   turn(j('hand'),-.06+.034*slow+.073*gait*recovery,0,s*.045*gait*bias)
   const grip=shade?.09+.44*(s>0?shade.hold:shade.clasp):unload?(.465+.305*s)*(1-unload.release)+(unload.loaded?.17:.09)*unload.release:desk?.empty?.09*(1-desk.reach):deal?.09+.08*deal.grasp:strap?.17-.08*strap.loose:box?.17:s<0&&yoke?.16:s<0&&tool==='bucket'?.12+.24*pour:s<0&&lamp?.09+.28*hurry:s<0&&smith?.39:tool||cart?.77:(.09+.28*hurry)*(1-prayer)
   if(beads)beadDigits(j,s,beads.pinch)
   else if(shutter&&s>0)shutterDigits(j,shutter)
   else if(book)ledgerDigits(j,s)
   else if(detail)for(const digit of ['index','middle','ring','pinky']){
    const shadeCurl=shade?(s>0?.09+shade.hold*(digit==='index'?.90:digit==='pinky'?.58:digit==='middle'?.70:.68):
     .09+shade.clasp*(digit==='index'?.54:digit==='pinky'?.30:digit==='middle'?.42:.40)):0
    const amount=point&&digit==='index'&&s>0&&!shade?.01:(shade?shadeCurl:grip)*(digit==='index'?.79:digit==='pinky'?1.07:1)
    const open=spread*(digit==='index'?.79:digit==='pinky'?1.07:1)
    turn(j(digit+'_01'),0,0,s*(amount-palm*(amount+open)))
    turn(j(digit+'_02'),0,0,s*(amount*.81*(1-palm)+.022*palm))
    turn(j(digit+'_03'),0,0,s*(amount*.45*(1-palm)+.038*palm))
   }
   // Full orientation puts the palm centre 69 mm in front of the wrist.
   // Dynamic props are authored in bind space and follow the same palette.
   if(a.lod>=2&&!box&&!cart&&!tool&&!prayer&&!deal&&!desk&&!shutter&&!rite&&!store)continue
   let x=.18*s,y=.265,z=1.033,pitch=1.46,w=1,roll=0
   if(!book&&!beads&&detail&&!(shutter&&s>0)){
    const curl=grip*(1-palm)-spread*palm
    turn(j('thumb_01'),-.18*curl,0,s*(.34*grip*(1-palm)-thumb*palm-(desk?.empty?.203*desk.reach:0)))
    turn(j('thumb_02'),-.26*curl,0,s*(.28*grip*(1-palm)-.025*palm))
   }
   if(beads){
    // Move the right wrist on an arc around the pinched bead, holding
    // its centre fixed between the pads of the thumb and forefinger.
    const right=s>0,f=right?beads.pinch:1,arc=right?.072*beads.roll:0
    x=(beads.x+(right?.113777:-.060088))*f+.244*(1-f)
    y=(beads.y-(right?.043053:.071248)*cos(arc)+.069836*sin(arc))*f+.186*(1-f)+.04*sin(PI*f)
    z=(beads.z-(right?.016109:0)-.069836*cos(arc)-.043053*sin(arc))*f+.974*(1-f)+.059*sin(PI*f)
    pitch=2.08451+arc-(right?0:.54*(1-beads.chant));roll=-.01*s;w=ease(beads.edge/(right?.87:.49))
   }else if(rite){
    // Keep both hands low so that two close travellers can bow without
    // reaching into one another's sleeves.
    x=.199*s;y=.159+.049*bow;z=.889-.062*bow
    pitch=.38+.24*bow;roll=-s*.12;w=ease(min(rite.elapsed,rite.duration-rite.elapsed)/.54)
   }else if(shutter){
    const {X,Y,Z,hold,reach,weight}=shutter
    if(s>0){
     // The original N hand closes around a vertical grip at (.231,.065,.729).
     x=X+.044+shutter.delta+.056*(1-hold);y=Y-.079-.061*(1-hold);z=Z-.010-.022*(1-hold)
     pitch=PI/2;w=reach
    }else{
     x=-.296+weight;y=.114-.43*weight;z=.896-.33*weight
     pitch=.37;w=.73*reach
    }
   }else if(sit>.001||squat>.001&&!tool){
    const q=max(sit,squat)
    x=s*(.201-.051*q);y=.23-.118*sit+.059*squat
    z=1.012-.284*sit-.323*squat;pitch=.86+.49*sit
    w=bound(q*1.85)
   }else if(cart){
    // Handles rise towards the pusher, in cart space (no height scale).
    pitch=.58;x=.223*s;y=.302-.014*cos(pitch)-.069*sin(pitch)
    z=.898/(a.height||1)+.069*cos(pitch)-.014*sin(pitch)
   }else if(desk?.empty){
    const {X,Y,Z,kind,phase:p,reach,rise}=desk,up=(1+cos(p))*.5
    const inspect=kind==='check',silk=kind==='silk',greens=kind==='greens'
    const seam=tag[desk.item]||tag.crate
    w=rise;pitch=PI/2
    if(s>0){
     // Palm down. The middle fingertip sits 169 mm ahead and 50 mm
     // below the wrist in the original N mesh after opening the thumb.
     roll=-PI/2
     const arc=inspect?seam[0]+.063*sin(p):greens?.08*sin(p):silk?.015:.071*sin(p)
     x=X+.01+arc/desk.w
     y=Y-.169+(silk?-.044+.062*sin(p):greens?.057*cos(p):inspect?seam[1]:.07*cos(p))/desk.w
     z=Z+.053+(silk?.022*up**3:greens?.078*up**2:inspect?.074*up**2:.041*up**4)+.109*(1-reach)
    }else{
     // The other hand stays clear of the tapping fingertip. Brace the
     // edge of a delivery, or hover just outside the rice cup and basket.
     x=X-(inspect?.05+seam[2]/desk.w:(greens?.218:silk?.163:.151)/desk.w)
     y=Y-(inspect?.122:.143)+.019*sin(p-.44)
     z=Z-(inspect?.38*desk.top/desk.h:-.038)+.019*sin(p-.42)+.071*(1-reach)
    }
    // Fold the arms close to the body to clear the rim before extending
    // over it. Blending straight to the final pose cuts through the stock.
    x=x*reach+s*.298*(1-reach)
    y=y*reach+.079*(1-reach)
    z=z*reach+(Z+.117-.059*desk.high)*(1-reach)
   }else if(deal){
    const k=1-deal.grasp
    const lateral=s*(deal.contact+.011+.087*sin(PI*k)+.026*k)
    const retreat=min(.213,max(.041,deal.y+deal.offY-.242))
    const forward=deal.offY-.069-retreat*k
    x=deal.x+deal.c*lateral-deal.s*forward
    y=deal.y+deal.s*lateral+deal.c*forward
    z=deal.z+deal.offZ-.014+.126*k
    pitch=PI/2;w=deal.weight
   }else if(store){
    const side=s*(.236*store.W+.011+.091*store.loose)
    x=store.x+store.c*side+store.s*.069
    y=store.y+store.s*side-store.c*.069
    z=store.z-.014+.09*store.loose+.38*(1-store.sink)*store.loose
    pitch=PI/2-.76*store.loose;w=1-store.free
   }else if(strap){
    const c=cos(lean),d=sin(lean),A=cos(strap.pitch),B=sin(strap.pitch)
    x=(.247+.083*strap.loose)*s
    y=strap.Y*c-(strap.Z-1.04)*d-.069*A+.014*B+strap.dy
    z=1.04-drop+strap.Y*d+(strap.Z-1.04)*c-.014*A-.069*B+strap.dz
    pitch=PI/2+strap.pitch;w=1-strap.free
   }else if(box){
    const c=cos(lean),d=sin(lean)
    x=.247*s;y=.37*c+.02*d-.069+reachY;z=1.04-drop+.37*d-.02*c-.014+reachZ;pitch=PI/2
   }else if(yoke&&(s>0||unload)){
    // Grip along the 13-segment arc, through the hollow between the
    // curled fingers and thumb. A generic palm centre misses two fingers.
    pitch=tiltPole-.246-(unload?.365*unload.land:0);roll=2.38+(unload?.17*unload.land:0)
    const height=.078*cos(roll)-.032*sin(roll)
    x=(rack?rack.X:.193)+.032*cos(roll)+.078*sin(roll)
    y=yPole+.411*cos(tiltPole)+.022*sin(tiltPole)-.014*cos(pitch)-height*sin(pitch)
    z=zPole+.411*sin(tiltPole)-.022*cos(tiltPole)-.014*sin(pitch)+height*cos(pitch)
    if(unload){
     const {loaded,take,release:f,sink}=unload
     const high=sin(PI*f)
     if(s<0){
      x=-.281-.073*sink;y=.207+.096*sink;z=.913-.206*sink
      pitch=.69;roll=0;w=ease(unload.t/.41)
     }
     if(loaded&&f>0){
      const gap=1-take
      x+=(unload.x+s*(.247+.058*gap)-x)*f+s*.073*high
      y+=(unload.y-.069-.085*gap-y)*f
      z+=(unload.z-.014+.112*gap-z)*f+.044*high
      pitch+=(PI/2-pitch)*f;roll*=1-f
     }else if(!loaded){
      w*=1-ease((unload.t-1.28)/1.17)
      if(s>0){
       x+=.093*f;y+=.057*f;z+=.112*f
       roll*=1-f;pitch+=1.76*f
      }
     }
    }
   }else if(shade){
    w=s>0?shade.hold:shade.clasp;pitch=shade.pitch;roll=shade.roll
    const a=sin(pitch),b=cos(pitch),c=sin(roll),d=cos(roll)
    // The upper hand approaches the 30 mm collar from its outside.
    // Rotate about the pole, preserving the measured cylindrical grip
    // centres instead of bending the wrist towards a vertical forearm.
    const angle=s<0?-.93:shade.twist,dx=s<0?-.0415:.0385,dz=s<0?.0925:.086
    const offset=s<0?shade.slide+.002:.002,side=dx*cos(angle)+dz*sin(angle)
    const fore=dz*cos(angle)-dx*sin(angle)
    x=shade.X+d*side+c*(a*offset+b*fore)
    y=shade.Y+b*offset-a*fore
    z=shade.Z-c*side+d*(a*offset+b*fore)
    if(sling&&s<0&&w<1){
     // Bring the free hand up outside the rolls, then across to the
     // sliding collar. Retrace that path after the runner has latched.
     const reach=ease((w-.30)/.70)
     x=-.375+(x+.375)*reach
     y=.26+(y-.26)*w
     z=1.25+(z-1.25)*reach
     w=ease(w/.65)
    }
   }else if(lamp&&s>0){
    pitch=lampWrist;roll=-PI/2
    x=lampX-.014;y=lampY-.032*cos(pitch)-.078*sin(pitch)
    z=lampZ-.032*sin(pitch)+.078*cos(pitch)
   }else if(tool==='bucket'&&(s>0||pour>.001)){
    if(s>0){
     // The bail pivots independently from the fist. Its axis crosses the
     // hollow formed by the four curled fingers, even during the pour.
     pitch=.13+1.64*pour+.53*scoop;roll=-PI/2
     x=pailX-.014;y=pailY-.032*cos(pitch)-.078*sin(pitch)
     z=pailZ-.032*sin(pitch)+.078*cos(pitch)
    }else{
     // Support the lower stave on the left, 343 mm below the bail.
     pitch=1.34+.48*pour
     x=pailX-.122-.036
     y=pailY-.343*cos(pailPitch)-.012*cos(pitch)-.076*sin(pitch)
     z=pailZ-.343*sin(pailPitch)-.012*sin(pitch)+.076*cos(pitch)
     const assist=bound((pour-.06)/.51)
     w=assist*assist*(3-2*assist)
    }
   }else if(sweep||hoe){
    const arc=hoe?.5+.5*wave:0,offset=s>0?0:.25
    pitch=hoe?1.46+.27*arc:1.79+.079*cos(cycle*2.72)
    roll=hoe?0:-.178-.229*stroke
    const sn=sin(pitch),cs=cos(pitch),sr=sin(roll),cr=cos(roll)
    if(hoe){
     x=s*.011+.071;y=.244+.107*arc+offset*cs;z=.909+.296*arc+offset*sn
    }else{
     // Place the lowest straw, then solve both wrists from the same handle.
     const grip=.004+.119*stroke,depth=.356+.031*cos(cycle*2.72)
     const bottom=brushHeight(a.lod,-sr,sn*cr,cs*cr)
     const h=offset*sn-.014*sn+.069*cs
     x=grip+s*.011*cr+sr*h
     y=depth+(offset-.014)*cs-.069*sn
     z=bottom-s*.011*sr+h*cr
    }
   }else if(tool==='pestle'){
    const angle=cycle*5.17
    x=s>0?.001+.018*sin(angle):-.129;y=s>0?.306+.016*cos(angle):.284
    z=s>0?1.103+.035*(1+cos(angle)):1.015;pitch=PI/2
    if(desk?.kind==='herbs'){
     x+=desk.X-.127;y+=desk.Y-.531
     z+=max(-.061,desk.Z-.928)
    }
   }else if(tool==='hammer'){
    const angle=1.245,impact=.963-.009*sin(angle)+.341*cos(angle)
    x=s>0?.066:-.073;y=s>0?.358-.094*strike:.393;z=s>0?impact+(1.431-impact)*strike:1.018
    pitch=s>0?angle+(2.06-angle)*strike:1.52
    if(desk?.kind==='anvil'){
     const {X,Y,Z}=desk
     if(s>0){
      x=X+.084*strike
      y=Y-.009*cos(angle)-.341*sin(angle)+.046*sin(PI*strike)
      z=Z+impact-.963+.383*strike
     }else{x=X-.211;y=Y-.156;z=Z+.064+.016*strike}
    }
   }else if(book){
    if(s<0){
     x=book.x;y=book.y;z=book.z;pitch=book.angle;roll=PI/2
    }else{
     x=book.rightX;y=book.rightY;z=book.rightZ;pitch=book.pitch;roll=book.roll
    }
   }else if(write){
    const pen=9.2*cycle
    if(s<0){x=-.164;y=.302;z=1.072;pitch=PI/2}
    else{
     // Pen tip offset in the right hand's reference frame. Rotate about the
     // point of contact, lifting only for the return stroke.
     pitch=.682+.069*sin(pen);roll=.315+.071*cos(pen)
     const h=.04*sin(pitch)+.142*cos(pitch)
     x=-.054+.065*sin(local*1.15)+.006*cos(2*pen)+.011*cos(roll)+h*sin(roll)
     y=.393+.033*sin(pen)+.04*cos(pitch)-.142*sin(pitch)
     z=1.095-.011*sin(roll)+h*cos(roll)+.011*max(0,cos(pen))**4
    }
   }else if(measure){
    x=(s>0?.053:-.058)+.039*slow;y=(s>0?.294:.309)+.026*wave;z=(s>0?1.054:1.101)+.063*wave
    pitch=s>0?PI/2:1.27
    if(prop==='rag'){
     if(s>0){x=.057+.151*wave;y=.358+.042*slow;z=.956+.006*wave;pitch=PI/2}
     else{x=-.211;y=.221;z=1.041;pitch=1.04}
    }else if(s>0&&(prop==='slips'||prop==='coins'||prop==='herbs'||prop==='turnip')){
     pitch-=.292+.052*slow;z+=.033
    }
   }else if(fan){
    if(s>0){
     x=.125+.087*wave;y=.262+.092*liftFan;z=1.059+.169*liftFan;roll=.231+.246*wave
     pitch=1.511+.294*wave
     if(prop==='ribs'||prop==='folded'||prop==='swatch'){
      roll=-.25+.258*wave;pitch=1.381+.12*slow;z+=.076*liftFan
     }
    }else{
     x=-.115;y=.275;z=1.043+.028*slow;pitch=1.34;w=.83-.45*liftFan
    }
   }else if(sling?.worn){
    // When the umbrella is on the back, indicate a gap in the street
    // beside the hip. The usual invitation crosses the tied silk.
    if(greet>.001){
     x=.346*s;y=.14;z=.95-.078*bow;pitch=.72;w=.58*greet*(1-m)
    }else if(s>0&&(talk||point||act==='让路'||shield)){
     x=.376+.024*wave;y=.212+.091*phrase
     z=(point||shield?1.37:1.112)+.053*wave
     pitch=1.67+.31*phrase;roll=-.19
     w=(1-.72*m)*(talk?.2+.41*phrase:.83)
    }else if(fear){
     x=.36*s;y=.217;z=1.23+.055*swing;pitch=2.28;w=.59
    }else continue
   }else if(prayer){
    x=s*(.0685+.162*(1-joinHands));y=.277+.099*reverence+.054*(1-joinHands)
    z=1.164+.013*slow-.105*reverence-.16*(1-joinHands)
    pitch=2.88-.295*reverence-.92*(1-joinHands);roll=-.106*s;w=prayer
   }else if(greet>.001){
    const invite=s>0&&!reserved?bound((greeting-1.49)*1.65)*(.45+.42*phrase+.13*slow):0
    x=s*.069+.264*invite;y=.258+.106*invite;z=.99+.031*s-.098*bow+.14*invite;pitch=1.34+.51*invite;roll=-.49*invite;w=greet*(1-m)
   }else if(shield&&s>0){
    x=.104;y=.142;z=1.593+.014*slow;pitch=1.92;roll=.55;w=.88
   }else if((talk||point||act==='让路')&&s>0){
    x=point?.275:.23+.093*wave;y=point?.464:.277+.089*phrase;z=point?1.398:1.114+.088*wave+.114*phrase;pitch=1.81;roll=-.4*phrase
    w=(1-.77*m)*(talk?.26+(reserved?.35:.7)*phrase:point&&act==='围观'?.4+.36*wave:1)
   }else if(fear){
    x=.205*s;y=.207+.073*swing;z=1.214+.106*swing;pitch=2.35;w=m>.5?.44:.74
   }else if(waiting&&!tool&&s<0&&slow>.71){
    x=-.176;y=.137;z=.978;pitch=1.16;w=.75*bound((slow-.71)/.29)*(1-m)
   }else if(work>.001){
    x=s*(.14+.045*wave);y=door?.438:.319+.045*s*wave+.06*handoff;z=1.036+.056*s*wave-.23*bend+.057*handoff;w=work
   }else continue
   if(w>.001){
    const p=sin(pitch*.5),q=cos(pitch*.5),u=sin(roll*.5),v=cos(roll*.5)
    const sn=beads?sin(s>0?.05111:.14389):book?sin(book.yaw*.5):0,cs=beads?cos(s>0?.05111:.14389):book?cos(book.yaw*.5):1
    // Turn outwards while releasing the shaft. A straight roll at fixed
    // yaw sends the thumb back towards the elbow on the way to the tray.
    const yaw=store?store.yaw:unload&&s>0?-1.23*sin(PI*unload.release):0,cQ=yaw?cos(yaw*.5):1,sQ=yaw?sin(yaw*.5):0
    const shaft=shade?(s<0?-.465:shade.twist*.5):0,F=shaft?sin(shaft):0,G=shaft?cos(shaft):1
    const orientation=F?[p*v*G+p*u*F,q*u*G+q*v*F,-p*u*G+p*v*F,q*v*G-q*u*F]:
     yaw?[p*v*cQ-q*u*sQ,p*v*sQ+q*u*cQ,q*v*sQ+p*u*cQ,q*v*cQ-p*u*sQ]:
     beads||book&&s>0?[p*v*cs-q*u*sn,p*v*sn+q*u*cs,q*v*sn-p*u*cs,q*v*cs+p*u*sn]:
     deal?[p*cos(deal.yaw*.5),p*sin(deal.yaw*.5),q*sin(deal.yaw*.5),q*cos(deal.yaw*.5)]:
     book&&s<0||(tool==='bucket'||lamp)&&s>0?[p*v,-p*u,q*u,q*v]:[p*v,q*u,(yoke?1:-1)*p*u,q*v]
    // A close, high handoff can align the default elbow hint with the
    // target. Move the hint behind the ribs, easing back to the carrier.
    // Keep the outer sleeve on the wearer's side of the pole until the
    // rack is down, and again while the bundle rises past the shaft.
    const close=unload&&s>0?ease((unload.t-.16)/.39)*(1-ease((unload.t-1.37)/.21))+
     ease((unload.t-2.30)/.29)*(1-ease((unload.t-2.92)/.18)):0
    const out=unload?unload.sink*(1-close):0
    const elbowGuide=store?[s*(.414+.19*store.sink),.002-.14*store.sink,.824-.55*store.sink]:
     shade?.guide?[s*(.467+.243*shade.guide),-.052+.017*shade.guide,.874+(.456+.15*shade.guide)*shade.guide]:
     shade?[s*.467,-.052,.874]:unload&&s>0?[.414-.204*close+.296*out,.002-.292*close-.282*out,.824-.324*close-.334*out]:
     unload?.low?[s*(.414+.162*unload.low),.002+.051*unload.side,.824-.34*unload.low]:book&&s>0?[.53,.16,1.245]:deal?[s*(.414+.04*deal.at),.002-.258*deal.at,.824-.021*deal.at]:desk?[s*.474,-.19,.811]:lamp&&s>0?[.453,-.179,.84]:pole
    arm(pose,[x,y,z],elbowGuide,{weight:w,orientation})
    if(book||prayer||rite||shade||s>0&&(yoke||tool==='bucket'||lamp||desk?.empty))pronate(j)
    if(s>0&&yoke)pronate(j,true)
   }
  }
  if(folding){
   const cross=demo?act==='盘坐':a.restStyle==='盘坐'
   // Once down, all seated targets are replaced. Keep the breathing
   // torso and hand contacts live without evaluating the seated IK.
   if(lying<1)seated(a,resting,cross,sleep,local,left,right)
   if(!cross&&rolling>0&&rolling<1&&!lying)spreadBed(rolling,(left+right)*.5,ease((resting-.8)/.2))
   if(lying)lieDown(lying,local,(left+right)*.5)
  }
  if(onBed||a.bedding||a.suit?.bedding)pose[id.pelvis*7+2]+=.012
  if(xform){
   const f=xform.player.weight
   // A zero mask keeps the first source. Preserve this frame's legs and
   // pelvis while fading the old upper body out, including walk/run changes.
   const blend=f<1&&!cart&&(!tool||book&&t-xform.bookStart<.24)&&!deal
   const weight=blend?1-f*f*(3-2*f):0
   xform.transition.step(pose,{upper:{state:xform.player.state,weight:1-weight}},(pose,source)=>{
    if(!weight)return
    const from=source('upper')
    for(let d=0;d<3;d++){
     const p=7*id.pelvis+d
     pose[7*id.spine_01+d]+=weight*(from[p]-pose[p])
    }
   })
  }
  // This steering offset is already damped in world space. Including it
  // in the graph crossfade a second time makes the head surge mid-turn.
  if(focus&&focus.yaw){
   const neck=focus.yaw-focus.chest
   aimJoint(id.spine_01,.46*focus.chest);aimJoint(id.spine_03,.54*focus.chest)
   aimJoint(id.neck_01,.34*neck);aimJoint(id.head,.66*neck)
  }
  if(shutter?.offset)pose[id.pelvis*7]+=shutter.offset
  postPose?.(a,pose)
  if(compactWriter&&a.lod>=2&&!book&&!shutter&&!beads&&!strap&&!store)compactWriter.write()
  else writer.write(skin,0,pose)
  // A second shared grip takes cargo off the torso at handover. The IK
  // helpers are rigid sockets, copied after blending the final limb chains.
  for(const {j} of limbs){
   const foot=16*j('foot'),hand=16*j('hand')
   skin.copyWithin(16*j('ik_foot'),foot,foot+16)
   skin.copyWithin(16*j('ik_hand'),hand,hand+16)
  }
  if(book)ledgerSockets()
  if(beads)beadSocket()
  else if(deal)writeBundle(deal)
  else if(shade){
   parasolSocket(shade)
   if(shade.hold<1)followBack(1-shade.hold)
  }
  else if(lamp){
   hinge(id.ik_hand_gun,lampAngle,.069,.739,lampY,lampZ)
   skin[16*id.ik_hand_gun+12]=lampX-.264
  }else if(tool==='bucket'){
   hinge(id.ik_hand_gun,pailPitch,.069,.739,pailY,pailZ)
   skin[16*id.ik_hand_gun+12]=pailX-.264
  }else if(rack)rackSockets(rack,tiltPole,m,r,slow)
  else if(yoke){
   // A light independent swing around each end. The cord endpoints remain
   // attached to the pitched pole through stance, loading and acceleration.
   hinge(id.ik_hand_gun,tiltPole,0,1.374,yPole,zPole)
   for(const {j,s} of limbs){
    const k=16*j('ik_hand')
    skin[k+1]=skin[k+2]=skin[k+4]=skin[k+8]=skin[k+12]=0
    const y=.76*s,wave=.014*slow+.086*m*sin(r-.61+.34*s)
    hinge(j('ik_hand'),wave,y,1.3,yPole+y*cos(tiltPole)+.074*sin(tiltPole),zPole+y*sin(tiltPole)-.074*cos(tiltPole))
   }
  }else{
   const grip=16*id.ik_hand_gun,source=16*(box?id.spine_02:id.hand_r)
   skin.copyWithin(grip,source,source+16)
   if(box){skin[grip+13]+=reachY;skin[grip+14]+=reachZ}
  }
  if(!rack&&a.parasol?.stowed&&a.parasol.back===1){
   parasolSocket(foldedBack)
   followBack(1)
  }
  if(sling&&sling.u){
   slingSocket(sling)
   skin[16*id.ik_hand_gun+13]+=sling.dy;skin[16*id.ik_hand_gun+14]+=sling.dz
  }
  if(store)writeBundle(store)
  return skin
 }
  return {n,sample,human,presets,contacts,bindTools,compactLOD,linkActors,bedRoll,bedDemo,closeLedger,shutterDemo,enableRites,ritePose,parkYoke,enableStride,enableFocus,focusEye,enableParasols,parasolDemo}
}
