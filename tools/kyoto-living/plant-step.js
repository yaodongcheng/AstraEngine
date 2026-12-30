// Keep the trailing sandal planted until it clears the ground. Called after
// the existing ankle lock and toe roll, before terrain probes and leg IK.
export function plantStep(a,cache,f,s,nominal,c,d,q){
 // Stopping already returns the free ankle from its last world position.
 // Keep its heel raised briefly too, or the whole hip drops in one tick.
 if(a.inspection||a.shutter||a.pack?.phase==='store'||a.yoke?.phase==='lower'||a.yoke?.phase==='raise'){
  f.releaseRoll=0
  return
 }
 if(cache.stop!==undefined&&!cache.reset){
  if(!f.anchor&&f.releaseRoll&&cache.stop<.119&&a.lastTick-f.releaseTick<.145)
   f.push=Math.max(f.push,f.releaseRoll*(1-cache.stop/.119))
  return
 }
 f.releaseRoll=0
 if(cache.reset||cache.hold||f.resume!==undefined)return
 const {sin,cos,atan2,min,max,sqrt,PI}=Math
 const mix=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
 const width=a.width||1,strength=a.strength||0,air=f.swing*strength
 // Near touchdown, the soft sole may already be loaded even while the
 // controller calls this leg airborne. Store the unrolled ankle in world
 // space. The next normal stance reads the same point via lastX/lastY.
 if(q>.81&&air<.120&&!f.anchor&&!cache.pivot&&strength>.14&&a.speed<.95){
  if(f.landingTick!==undefined&&f.landingTick===cache.tick){
   const dx=(f.landingX-a.x)/width,dy=(f.landingY-a.y)/width
   const x=dx*d-dy*c-s*.103-f.X,y=dx*c+dy*d-nominal/width-f.Y
   const weight=.042/sqrt(max(.042**2,x*x+y*y))
   const yaw=f.landingAngle-a.angle-f.turn
   f.turn+=weight*max(-.16,min(.16,atan2(sin(yaw),cos(yaw))))
   f.X+=weight*x;f.Y+=weight*y
   const front=nominal+f.Y*width,right=(s*.103+f.X)*width
   f.lastX=a.x+front*c+right*d;f.lastY=a.y+front*d-right*c;f.lastYaw=a.angle+f.turn
  }else{
   f.landingX=f.lastX;f.landingY=f.lastY;f.landingAngle=f.lastYaw
  }
  f.landingTick=a.lastTick
 }else f.landingTick=undefined
 // The pressure area sits below the joint. In the last part of swing,
 // pitch moves the N sole rearward about 24 mm per unit of weighted swing.
 if(air>0&&air<.31&&q>.74){
  const glide=.024*air*(1-mix((air-.123)/.187))*(1-mix(f.lift/.008))
  f.X-=glide*sin(f.turn)
  f.Y+=glide*cos(f.turn)
 }
 if(!f.locked)return
 if(f.anchor?Math.abs(f.turn)<.77999&&f.push<.47:q<.5||q>.74||cache.pivot)return
 // Unload by clearance, with a phase limit for shuffling or braking.
 // Let yaw unwind over a longer part of swing than fore/aft placement.
 const w=f.anchor?1:(1-mix((air-.117)/.235))*(1-mix((q-.598)/.124))
 const steer=f.anchor?1:1-mix((q-.542)/.164)
 if(!w&&!steer)return
 const da=f.angle-a.angle,yaw=atan2(sin(da),cos(da))
 // Ease the existing 0.78 rad clamp by at most 0.126 rad about the ball.
 // Retain the original lateral bounds so one shin cannot follow the other.
 const turn=max(-.78,min(.78,yaw)),room=mix((s*f.X+.136)/.062)
 const extended=turn+.126*room*Math.tanh((yaw-turn)/.126)
 const dx=(f.x-a.x)/width,dy=(f.y-a.y)/width
 const side=dx*d-dy*c+.132*(sin(extended)-sin(da))
 const fore=dx*c+dy*d+.132*(cos(da)-cos(extended))
 const phi=-.29*air,sc=sin(phi)-sin(phi-f.push),cc=cos(phi)-cos(phi-f.push)
 const off=.132*cc+.075*sc
 const dz=air*.105+f.lift+.132*sc-.059*cc
 // Conservative horizontal reach from the same 409 + 369 mm leg used
 // by livingRig. Its existing lean, terrain and load drop remain upstream.
 const depth=.778-dz-.003-strength*(.012+.052*cos(2*PI*q)**2)
 const X=f.X-off*sin(f.turn),Y=nominal/width+f.Y+off*cos(f.turn)
 let span=max(X*X+Y*Y,.772**2-depth*depth)
 const aim=f.turn+steer*(extended-f.turn)
 let x=f.X+w*(s*max(-.136,min(.194,s*side-.103))-f.X)-off*sin(aim)
 const reachBack=.556+.048*mix((f.push-.47)/.125)*Math.tanh(max(0,-fore-.556)/.059)
 let y=nominal/width+f.Y+w*(max(-reachBack,min(.414,fore))-nominal/width-f.Y)+off*cos(aim)
 let reach=off
 // A long rear stride can run out of knee extension before the toes lift.
 // Let the heel roll first. Project any excess onto the reachable circle.
 const cap=.49+.314*mix((f.push-.375)/.227)
 if(w&&(!f.anchor||fore<-.556)&&y<-.13&&x*x+y*y>span&&f.push<cap){
  const add=min(cap-f.push,(x*x+y*y-span)*4.25)
  f.push+=add
  const ds=sin(phi)-sin(phi-f.push),dc=cos(phi)-cos(phi-f.push)
  reach=.132*dc+.075*ds
  x-=(reach-off)*sin(aim);y+=(reach-off)*cos(aim)
  const length=depth-.132*(ds-sc)+.059*(dc-cc)
  span=max(.772**2-length*length,X*X+Y*Y+depth**2-length**2)
 }
 const ratio=x*x+y*y<=span?1:sqrt(span/(x*x+y*y))
 const glide=air*.024*w
 f.X=x*ratio+(reach-glide)*sin(aim)
 f.Y=y*ratio-(reach-glide)*cos(aim)-nominal/width
 f.turn=aim
 if(!f.anchor){f.releaseRoll=f.push;f.releaseTick=a.lastTick}
 const front=nominal+f.Y*width,right=(s*.103+f.X)*width
 f.lastX=a.x+front*c+right*d;f.lastY=a.y+front*d-right*c;f.lastYaw=a.angle+aim
}
