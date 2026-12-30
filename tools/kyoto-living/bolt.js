// The right-hand top roll and the lower roll in front of it are already
// on the rotated silk desk. Work in desk metres from worksite.top. The
// roll axis is +Y, away from the shopkeeper, and +X faces the street.
export function silkRoll(){
 const {PI,cos,sin,abs,hypot,min,max}=Math
 const sat=x=>max(0,min(1,x))
 function smooth(x,a,b){
  const u=sat((x-a)/(b-a))
  return u*u*(3-2*u)
 }
 // Material distances back from the turned end. Two transforms per row
 // represent the valleys and crests of the same cut piece, not two rolls.
 const cuts=[0,.002,.004,.008,.013,.018]
 for(let j=1;j<=28;j++)cuts.push(.018+j*.0175)
 const tail=cuts.length-1
 const width=.342,start=-.156
 const R=.1092,run=hypot(.105,.183),angle=Math.atan2(.183,.105)
 const join=R*angle
 function sample(t,duration){
  const phase=t*2.48,up=.5+.5*cos(phase)
  const reach=smooth(t,.47,1.46)*smooth(duration-t,.35,1.48)
  const press=reach*(1-up**3)
  const stroke=sin(phase)
  // A short draw, then a longer pass under the palm. The leading edge
  // follows the cloth over the front cylinder on each pressure stroke.
  const length=-.108+reach*(.476-.035*stroke+.008*cos(phase-.6))
  return {reach,phase,press,stroke,length}
 }
 function shape(d,m,u){
  const open=smooth(d,-.093,-.045)
  const fall=smooth(d,.045,.215)
  const stroke=.5+.5*cos(m.phase+d*9)
  const ripple=.5+.5*sin(m.phase-12*d)
  const lift=(1-m.press)*.0017
  const pinch=.00185*smooth(d,-.059,-.026)*(1-smooth(d,.016,.082))
  const crease=(.0005+lift+fall*(.016+.009*ripple-.008*m.press))*u
  const angle0=max(-.88,min(angle,d/R)),side=max(0,min(run,d-join))
  const theta=angle0+max(0,d-join-run)/R
  const c=cos(theta),s=sin(theta)
  const radius=.079+(R-.079+crease-pinch)*open
  const x=s*radius+side*.105/run
  const z=c*radius-.104-side*.183/run
  return {x,z,c,s,fall,stroke}
 }
 function write(a,o,top,yaw,scale,m){
  // Keep this separate instance clear of the actor's ground-plane hem
  // constraints. Its two palette columns fit the existing 68-bone row.
  a.fill(0,o,o+28)
  a.set([top[0],top[1],top[2]-.6*scale,yaw,scale,scale],o)
  for(let j=0;j<=tail;j++){
   const back=cuts[j],d=m.length-back
   const turn=1-smooth(back,.002,.024)
   for(let k=0;k<2;k++){
    const q=shape(d,m,k),h=o+28+(j*2+k)*16
    const theta=turn*(.25+.35*q.stroke)*q.fall
    const c=q.c*cos(theta)-q.s*sin(theta),s=q.s*cos(theta)+q.c*sin(theta)
    const tug=q.fall*(.016*m.stroke+.011*sin(19*d-m.phase))
    const hem=q.fall*turn*(.003+.006*q.stroke)
    a[h]=c;a[h+1]=0;a[h+2]=-s;a[h+3]=0
    a[h+4]=c*tug;a[h+5]=1;a[h+6]=-s*tug;a[h+7]=0
    a[h+8]=s;a[h+9]=0;a[h+10]=c;a[h+11]=0
    a[h+12]=q.x+q.s*hem;a[h+13]=0;a[h+14]=.6+q.z+q.c*hem;a[h+15]=1
   }
  }
 }
 // A stationary weave, double woven borders and linked lozenges in the
 // dye. Pattern and crests travel with material coordinates as it feeds.
 function mesh(lod=0){
  const count=[48,20,8][lod],v=[],i=[]
  const along=lod===2?[0,.011,.019]:[0,.003,.006,.011,.015,.019]
  for(let k=1;k<count;k++)along.push(.019+(width-.038)*k/count)
  if(lod===2)along.push(.323,.331,.342)
  else along.push(.323,.327,.331,.336,.339,.342)
  const cols=along.length
  const weave=(h,y)=>{
   const p=2*PI*(y/.086+.17*sin(h*16+2*y))
   return .50+.30*sin(p+.22*cos(19*h))+.13*sin(2*p+11*h)+.06*cos(37*y+8*h)
  }
  const mirror=u=>1-abs(2*(u-Math.floor(u))-1)
  for(let j=0;j<=tail;j++)for(let k=0;k<cols;k++){
   const d=cuts[j],y=along[k],rim=min(y,width-y),w=weave(d,y)
   const a=mirror(y/.076),b=mirror(d/.105),ring=abs(a+b-1)
   const central=(1-smooth(ring,.12,.32))*(.68+.25*sin(238*y+23*d))
   const wash=.93+.078*sin(89*y+12*d)+.035*sin(353*y-106*d)
   const colour=d<.003||rim<.004?[.31,.22,.17]:
    d<.007||rim<.008?[.86,.67,.345]:
    d<.012||rim<.014?[.18,.265,.275]:
    d<.017||rim<.018?[.76,.54,.29]:[.498,.701,.669]
   const stain=d<.017||rim<.018?1:wash*(1-.36*central+.095*cos(82*y)*cos(60*d))
   const slopeX=(weave(d+.002,y)-weave(d-.002,y))*2.6
   const slopeY=(weave(d,y-.002)-weave(d,y+.002))*2.6
   const length=hypot(1,slopeX,slopeY)
   const hem=j===0?-.0009:j===1?.0008:j===2?.0015:rim<.006?.0008:0
   const u=v.length/18
   v.push(0,start+y,hem,slopeX/length,slopeY/length,1/length,
    y/width,d/cuts[tail],30,2*j,2*j+1,w,colour[0]*stain,colour[1]*stain,colour[2]*stain,0,0,0)
   if(j&&k)i.push(u-cols-1,u-cols,u,u,u-1,u-cols-1)
  }
  return {v:new Float32Array(v),i:new Uint32Array(i)}
 }
 return {sample,write,mesh}
}
