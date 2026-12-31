// Palette matrices take bind-space positions to the actor's local space.
// Rotate each complete branch, including both sleeves and the carried hands.
export function shijoAimRig(human,bodies,meshes){
 const {index,parents,bind,n}=human
 const {sin,cos,atan2,hypot,min,max}=Math
 const pivots=['spine_01','spine_02','spine_03','neck_01','head']
 const shares=[.20,.34,.46,.38,.62]
 const branches=pivots.map(name=>{
  const joint=index[name],offsets=[]
  for(let j=0;j<n;j++){
   let p=j
   while(p>=0&&p!==joint)p=parents[p]
   if(p===joint)offsets.push(j*16)
  }
  return offsets
 })
 const profiles=bodies.map((adapt,k)=>({
  eye:meshes.find(m=>m.model===k&&m.part===1).shape,
  pivots:pivots.map(name=>adapt?.centres[name]??[12,13,14].map(j=>-bind[16*index[name]+j]))
 }))
 function turn(pose,kind,focus){
  let bearing=0
  for(let j=0;j<5;j++){
   const part=j<3?focus.torso:focus.head
   const yaw=part.yaw*shares[j],pitch=part.pitch*shares[j]
   if(Math.abs(yaw)+Math.abs(pitch)<1e-6)continue
   const [x,y,z]=profiles[kind].pivots[j],h=index[pivots[j]]*16
   const coord=i=>pose[h+i]*x+pose[h+i+4]*y+pose[h+i+8]*z+pose[h+i+12]
   const X=coord(0),Y=coord(1),Z=coord(2)
   const c=cos(bearing),s=sin(bearing),u=cos(pitch),v=sin(pitch)
   bearing+=yaw
   const C=cos(bearing),S=sin(bearing)
   for(const off of branches[j])for(let i=off;i<off+16;i+=4){
    const point=i===off+12
    const a=pose[i]-(point?X:0),b=pose[i+1]-(point?Y:0),d=pose[i+2]-(point?Z:0)
    const right=c*a+s*b,front=c*b-s*a,rotated=u*front-v*d
    pose[i]=C*right-S*rotated+(point?X:0)
    pose[i+1]=S*right+C*rotated+(point?Y:0)
    pose[i+2]=v*front+u*d+(point?Z:0)
   }
  }
 }
 function eyes(pose,a,c){
  const f=c.focus,face=a.emotion
  if(f.weight<.001)return
  // Reproject through the actual head AFTER the source clip, neck and nod.
  // +Y is forward in the skin palette. The eye shader's +X is actor right.
  const h=16*index.head,[,y,z]=profiles[a.kind].eye
  const yaw=f.yaw-f.body.yaw,dist=max(.25,c.range/a.scale)
  const flat=cos(f.pitch)*dist
  const x=-sin(yaw)*flat-pose[h+4]*y-pose[h+8]*z-pose[h+12]
  const b=cos(yaw)*flat-pose[h+5]*y-pose[h+9]*z-pose[h+13]
  const d=sin(f.pitch)*dist+c.height-pose[h+6]*y-pose[h+10]*z-pose[h+14]
  const dot=i=>pose[h+i]*x+pose[h+i+1]*b+pose[h+i+2]*d
  const right=dot(0),front=dot(4),up=dot(8)
  const limit=t=>min(1,max(-1,t))
  const blend=min(1,f.weight)
  const az=atan2(right,front),el=atan2(up,hypot(right,front))
  face.gaze+=blend*(limit(az/.31+c.driftX)-face.gaze)
  face.lift+=blend*(limit(el/.19+c.driftY)-face.lift)
 }
 return {turn,eyes}
}

function shijoTrack(c,a,dt,point,mode,clock){
 const {sin,cos,abs,max}=Math
 if(!c.tracker)c.tracker=streetFocus()
 const f=c.tracker.pose,previous=f.body.yaw,last=f.yaw
 c.height=a.eyeHeight??(a.kind>=4?1.59:1.56)
 const origin=[a.x,a.y,a.z+c.height*a.scale]
 c.focus=c.tracker.step(dt,origin,a.angle,c.seen?point:null,mode)
 if(f.distance)c.range=f.distance
 c.range??=1.2
 const rate=abs(f.body.yaw-previous)/dt
 if(rate>(c.stepping?.26:.55)){
  if(!c.stepping)c.stepTime=0
  c.stepTime+=dt
  c.stepping=true
 }else c.stepping=false
 // Small changes in fixation stay inside the eye limits. Concern checks
 // the lower face, anger holds the target, warmth softens the eyelids.
 const p=clock+a.seed,angry=max(0,-c.mood),warm=max(0,c.mood)
 if(abs(f.yaw-last)>3*dt&&clock-(c.lastShift??-5)>1.8)c.lastShift=clock
 const shift=clock-(c.lastShift??-5)
 c.shiftBlink=faceEase(shift/.065)*faceEase((.175-shift)/.11)*(.76-.39*angry)
 const glance=faceEase((sin(2.13*p)-.52)/.4)
 c.driftX=(.034*sin(p*3.1)+.014*cos(p*7.7))*(1-.8*angry)
 c.driftY=.018*sin(p*3.8)-glance*(.25*c.care+.085*warm)
}
