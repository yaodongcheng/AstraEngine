// Astra's common human bind, not a vendor skeleton. Names follow the UE4
// Mannequin convention. Right handed, Z up, forward +Y, distances in metres.
// All LODs, clips and clothing use the same order. Authoring imports remap once.
export function humanoid(){
 const names=[],parents=[],offsets=[],index=Object.create(null)
 function joint(name,parent,x,y,z){
  if(Object.hasOwn(index,name)||parent&&!Object.hasOwn(index,parent))throw Error('Joint '+name)
  index[name]=names.length
  names.push(name);parents.push(parent?index[parent]:-1);offsets.push([x,y,z])
 }
 joint('root',null,0,0,0)
 joint('pelvis','root',0,0,.887)
 joint('spine_01','pelvis',0,0,1.04)
 joint('spine_02','spine_01',0,0,1.155)
 joint('spine_03','spine_02',0,0,1.295)
 joint('neck_01','spine_03',0,0,1.406)
 joint('head','neck_01',0,0,1.479)
 for(const s of [-1,1]){
  const side=s<0?'_l':'_r'
  function limb(name,parent,x,y,z){
   joint(name+side,Object.hasOwn(index,parent)?parent:parent+side,x*s,y,z)
  }
  limb('clavicle','spine_03',.037,0,1.367)
  limb('upperarm','clavicle',.20,0,1.344)
  limb('lowerarm','upperarm',.275,0,1.055)
  limb('hand','lowerarm',.275,.055,.808)
  limb('upperarm_twist_01','upperarm',.24,0,1.19)
  limb('lowerarm_twist_01','lowerarm',.275,.032,.914)
  for(const [j,digit] of ['pinky','ring','middle','index','thumb'].entries()){
   const y=.019+j*.021,l=[.065,.078,.084,.077,.073][j]
   const points=j===4?[[.264,.08,.794],[.254,.094,.765],[.244,.101,.74]]:
    [[.268,y,.724],[.262,y,.724-.53*l],[.244,y+.003,.724-.89*l]]
   points.forEach((p,k)=>limb(digit+'_0'+(k+1),k?digit+'_0'+k:'hand',...p))
  }
  limb('thigh','pelvis',.103,0,.873)
  limb('calf','thigh',.103,0,.464)
  limb('foot','calf',.103,0,.095)
  limb('ball','foot',.103,.132,.035)
  limb('thigh_twist_01','thigh',.103,0,.68)
  limb('calf_twist_01','calf',.103,0,.256)
 }
 joint('ik_foot_root','root',0,0,0)
 for(const s of ['l','r'])joint('ik_foot_'+s,'ik_foot_root',...offsets[index['foot_'+s]])
 joint('ik_hand_root','root',0,0,0)
 joint('ik_hand_gun','ik_hand_root',...offsets[index.hand_r])
 for(const s of ['l','r'])joint('ik_hand_'+s,'ik_hand_gun',...offsets[index['hand_'+s]])
 const n=names.length,bind=new Float32Array(16*n),rest=new Float32Array(7*n)
 for(let i=0;i<n;i++){
  const [x,y,z]=offsets[i],[a,b,c]=offsets[parents[i]]||[0,0,0]
  rest.set([x-a,y-b,z-c,0,0,0,1],i*7)
  bind.set([1,0,0,0,0,1,0,0,0,0,1,0,0-x,0-y,0-z,1],i*16)
 }
 return {n,names,index,parents,bind,rest,up:'Z',unit:1,forward:'+Y'}
}

export function townRig(anim){
 const human=humanoid(),{n,parents,index:id,rest,bind}=human
 const writer=anim.createPoseWriter(parents,bind)
 const {sin,cos,PI,min,max,abs}=Math
 const skin=new Float32Array(n*16),idle=rest.slice(),stride=rest.slice(),mixed=rest.slice()
 const limbs=['l','r'].map((suffix,i)=>{
  const j=name=>id[name+'_'+suffix]
  return {j,s:i?1:-1,arm:anim.createLimbIK(parents,j('hand')),leg:anim.createLimbIK(parents,j('foot'))}
 })
 function turn(p,b,x,z=0,y=0){
  const i=b*7+3,s=sin(x*.5),c=cos(x*.5),u=sin(z*.5),v=cos(z*.5),k=sin(y*.5),l=cos(y*.5)
  p[i]=s*v*l-c*u*k;p[i+1]=s*u*l+c*v*k;p[i+2]=c*u*l-s*v*k;p[i+3]=c*v*l+s*u*k
 }
 function sample(a,time){
  const slow=sin(time*2.04),r=a.phase*PI*2,m=a.strength
  const hurry=max(0,min(1,(a.speed-1.35)/1.72))
  const bow=a.greet*sin(PI*min(1,a.greetTime/1.8))
  turn(idle,id.spine_01,.012*slow-.25*bow)
  turn(idle,id.spine_02,-.17*bow)
  const pitch=(a.elevation||0)+(a.nod||0),roll=a.tilt||0
  turn(idle,id.neck_01,-.09*bow+.36*pitch,a.look*.34,.28*roll)
  turn(idle,id.head,-.025+.023*sin(time*1.47)-.07*bow+.64*pitch,.04*sin(time*.91)+a.look*.66,.72*roll)
  turn(stride,id.spine_01,-.056-hurry*.16,.094*sin(r),.042*cos(r))
  turn(stride,id.head,.04+hurry*.07,-.07*sin(r)+a.look)
  for(const {s,j} of limbs){
   const q=r+(s<0?PI:0),lift=max(0,sin(q))
   const bend=.114+(.67+.59*hurry)*lift**2,angle=-(.383+hurry*.14)*cos(q)+.44*bend
   turn(stride,j('thigh'),angle)
   turn(stride,j('calf'),-bend)
   turn(stride,j('foot'),bend-angle-.36*lift)
   turn(stride,j('ball'),.2*lift)
   turn(stride,j('upperarm'),.32*cos(q)+.06,s*.067,s*.09)
   turn(stride,j('lowerarm'),.21+.85*hurry)
   turn(idle,j('upperarm'),-.03+.024*sin(time+s),s*.045,-s*.026)
   turn(idle,j('lowerarm'),.17+.05*slow,-s*.05)
   turn(idle,j('hand'),-.06+.03*slow)
   for(const name of ['index','middle','ring','pinky']){
    turn(idle,j(name+'_01'),0,0,s*(.06+.025*slow))
    turn(stride,j(name+'_01'),0,0,s*(.11+.32*hurry))
   }
  }
  anim.mixPose(mixed,idle,stride,m)
  mixed[7*id.pelvis+2]+=.003*slow-.014*m*cos(2*r)-.012*bow
  for(const {s,arm,leg} of limbs){
   if(a.greet>.001)arm(mixed,[s*.071,.261,.99+.044*s-.097*bow],[.443*s,.014,.887],{weight:a.greet*(1-m),orientation:[.62,0,0,.785]})
   if(s*a.slope>.006)leg(mixed,[s*.103,.018,.095+min(.24,abs(a.slope))],[0,.84,.45],{weight:1-.56*m})
  }
  writer.write(skin,0,mixed)
  let low=10
  for(const {j,s} of limbs){
   const k=j('foot')*16
   low=min(low,s*.103*skin[k+2]+skin[k+14]+min(skin[k+6]*.14,-skin[k+6]*.052))
  }
  for(let k=14;k<skin.length;k+=16)skin[k]-=low
  return skin
 }
 return {n,sample,human}
}
