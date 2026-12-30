// Bind positions are shared with the tailoring pattern. Spin about X to move along +Y.
export function townRig(anim){
 const {sin,cos,PI,min,max}=Math
 const joints=[[-1,0,0,.887],[0,0,0,1.04],[1,0,0,1.435]]
 for(const s of [-1,1])joints.push([0,s*.103,0,.873],[joints.length,s*.103,0,.464],[joints.length+1,s*.103,0,.095])
 for(const s of [-1,1])joints.push([1,s*.20,0,1.344],[joints.length,s*.275,0,1.055],[joints.length+1,s*.275,.055,.808])
 const n=joints.length,inv=new Float32Array(n*16),rest=new Float32Array(n*7)
 joints.forEach(([p,x,y,z],i)=>{
  const [,a,b,c]=joints[p]||[-1,0,0,0]
  rest.set([x-a,y-b,z-c,0,0,0,1],7*i)
  inv.set([1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1],16*i)
 })
 const writer=anim.createPoseWriter(joints.map(j=>j[0]),inv)
 const arms=[11,14].map(j=>anim.createLimbIK(joints.map(b=>b[0]),j))
 const legs=[5,8].map(j=>anim.createLimbIK(joints.map(b=>b[0]),j))
 const idle=rest.slice(),stride=rest.slice(),out=rest.slice(),skin=inv.slice()
 function turn(p,b,x,z=0,y=0){
  const i=b*7+3,s=sin(x*.5),c=cos(x*.5),u=sin(z*.5),v=cos(z*.5),k=sin(y*.5),l=cos(y*.5)
  p[i]=s*v*l-c*u*k;p[i+1]=s*u*l+c*v*k;p[i+2]=c*u*l-s*v*k;p[i+3]=c*v*l+s*u*k
 }
 function sample(a,clock,staticPose){
  let t=staticPose?0:clock+a.phase,r=staticPose?0:a.phase*PI*2,m=staticPose?0:a.strength
  const action=staticPose?0:a.work,g=staticPose?0:a.greet,wave=sin(t*3.5+a.id),slow=sin(t*1.94)
  const hurry=max(0,min(1,(a.speed-1.4)/1.6))
  turn(idle,1,.012*slow-g*(.048+.21*max(0,1-(a.greetTime||0)*1.28))-action*(a.task===1?.193:.083+.067*wave),.06*slow)
  turn(idle,2,-.036+.042*sin(t*1.26)-action*.115-g*.017-.085*g*max(0,1-(a.greetTime||0)),.19*sin(t*.9)*(1-g)+a.look)
  turn(stride,1,-.056-hurry*.18,.105*sin(r),.044*cos(r))
  turn(stride,2,.036+hurry*.09,-.085*sin(r)+a.look)
  for(const s of [-1,1]){
   const i=s<0?3:6,b=i+6,q=r+(s<0?PI:0)
   const travel=.386+.13*hurry,lift=max(0,sin(q)),bend=.13+(.68+.54*hurry)*lift**2
   const angle=-travel*cos(q)+bend*.45
   turn(stride,i,angle);turn(stride,i+1,-bend);turn(stride,i+2,bend-angle-.39*lift)
   turn(stride,b,.31*cos(q)+.12,s*.057,s*.08)
   turn(stride,b+1,.13+.88*hurry)
   const swing=a.task===2?sin(t*5+s):wave*s
   turn(idle,b,.063+action*(.36+.18*swing)+g*.23,.04*s,-s*(g*.18+action*.24))
   turn(idle,b+1,.17+.047*slow+g*.62+action*(.76+.29*swing),-s*(action*.41+g*.56))
   turn(idle,b+2,.07*wave*action)
  }
  anim.mixPose(out,idle,stride,m)
  out[2]+=.003*slow+.022*m*-cos(2*r)-.025*action
  // Bring palms together for the bow. Match the hand targets to the workpiece.
  if((action+g)>.001&&a.lod!==2){
   for(let j=0;j<2;j++){
    const side=j?1:-1,u=a.tool===3?.19+.056*wave:.106
    const wrist=[side*(u*(1-g)+.042*g),.331-.115*g+.028*wave*(j?1:-1),1.044+.055*(1-g)*wave*(j?1:-1)+g*(.038*side+.037*sin(a.id))]
    arms[j](out,wrist,[.441*side,.012,.863],{weight:min(1,(action+g)*(1-m)),orientation:[.62,0,0,.785]})
   }
  }
  if(a.cart)for(let j=0;j<2;j++){
   const s=j?1:-1
   arms[j](out,[.211*s,.352,.964],[s*.42,.04,.78],{orientation:[.24,0,0,.971]})
  }
  if(a.lod===0&&a.slope&&Math.abs(a.slope)>.006){
   const j=a.slope>0?1:0
   legs[j](out,[j?.103:-.103,.02,.095+min(.22,Math.abs(a.slope))],[0,.84,.45],{weight:1-.68*m})
  }
  writer.write(skin,0,out)
  // Align the lower of the two animated sandal contact points with the sampled floor.
  let low=10
  for(const b of [5,8]){
   const k=b*16,x=b===5?-.103:.103
   low=min(low,x*skin[k+2]+skin[k+14]+min(skin[k+6]*.155,-skin[k+6]*.056))
  }
  for(let k=14;k<skin.length;k+=16)skin[k]-=low
  return skin
 }
 return {sample,n}
}
