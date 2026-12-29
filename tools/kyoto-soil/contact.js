const stamps=new Float32Array(64).fill(-98)
function depthAt(x,y){
 const wet=bed.wetAt(x,y)
 return wet>.065?Math.min(.034,wet/22):0
}
const wake=shoeWater(depthAt)
stats.wake={impacts:0,lifts:0,dry:0,bytes:wake.bytes}
let stepTime=0,lastWalk=null,stride=0,stepId=0,planted=null
function contact(seconds){
 stepTime+=seconds
 const [x,y]=eye,dx=lastWalk?x-lastWalk[0]:0,dy=lastWalk?y-lastWalk[1]:0
 const d=hypot(dx,dy)
 lastWalk=[x,y]
 if(air||d>.6||!roadOn||weather.s.ice>=.5||weather.s.snow>=4){
   if(wake.active)wake.reset()
   planted=null;stride=0;stamps.fill(-98);return
 }
 if(planted&&(stepTime-planted[3]>=.19||stride+d>=.76)){
   wake.release(...planted);stats.wake.lifts++;planted=null
 }
 stride+=d
 if(stride>=.76&&d>.0001){
   stride-=.76
   const side=stepId%2?1:-1,angle=Math.atan2(dy,dx)
   const a=x+(.1*dy*side+.21*dx)/d,b=y+(.21*dy-.1*dx*side)/d
   const h=bed.height(a,b)
   if(!bed.blocked(a,b)&&Math.abs(ground(a,b)-h)<.016){
     if(depthAt(a,b)>.001&&weather.s.water>2){
       wake.hit(a,b,angle,d/Math.max(.001,seconds),level,side)
       stats.wake.impacts++;planted=[a,b,angle,stepTime]
     }else{
       stamps.set([a,b,angle,1+stepTime],4*(stepId%16))
       stats.wake.dry++
     }
   }
   stepId++
 }
 wake.advance(seconds)
 stats.wake.active=wake.active
}
