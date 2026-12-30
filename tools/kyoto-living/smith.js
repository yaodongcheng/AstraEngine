// Use the same steel striking face and hand matrix as the submitted model.
// A small missed contact is interpolated only across the measured down/up
// transition. Drop effects entirely outside the work bay.
export function forgeSignals(sim){
 const {sin,cos,abs,min,max,hypot}=Math
 const station=sim.shops.find(b=>b.worksite?.kind==='anvil')
 const glow=sim.hotSteel=new Float32Array(4)
 const blows=[],face=[],k=sim.rig.human.index.hand_r*16
 const mesh=sim.ward.parts.find(p=>p.id==='hammer')?.v
 for(let i=0;mesh&&i<mesh.length;i+=18)if(mesh[i+8]===34)face.push([mesh[i],mesh[i+1],mesh[i+2]])
 let last=null,low=1,lastHit=-1,source
 function sample(eye){
  const a=station?.owner,p=station?.worksite.top
  glow[3]=0
  if(!a||!p||hypot(p[0]-eye[0],p[1]-eye[1])>19){
   last=source=null
   return false
  }
  if(a.station?.kind!=='anvil'||a.suit?.prop!=='hammer'||!a.palette||!face.length){
   last=null;low=1
   return sim.clock-lastHit<.42
  }
  const q=a.station
  if(source!==q){last=null;source=q;low=1}
  const m=a.palette,c=cos(a.angle),s=sin(a.angle)
  let height=Infinity,x=0,y=0
  for(const [u,v,w] of face){
   const g=j=>m[k+j]*u+m[k+4+j]*v+m[k+8+j]*w+m[k+12+j]
   const z=g(2)*a.height+a.z-p[2]
   if(z<height){
    const dx=g(0)*a.width,dy=g(1)*a.width
    x=a.x+s*dx+c*dy;y=a.y-c*dx+s*dy;height=z
   }
  }
  if(last&&height>last.height&&last.height<=low&&low<.057&&low>-.019&&sim.clock-lastHit>.43&&hypot(last.x-p[0],last.y-p[1])<.114){
   lastHit=sim.clock
   blows.push({...last,clock:lastHit,elapsed:q.elapsed})
   if(blows.length>32)blows.shift()
  }
  low=height>.11?1:min(low,height)
  last={x,y,height}
  const t=sim.clock-lastHit
  glow.set([...p,min(1,q.elapsed*3,max(0,q.duration-q.elapsed)*3)*(.85-.063*q.elapsed+.28*max(0,1-t*5))])
  return t<.42
 }
 function scatter(emit){
  const t=sim.clock-lastHit,b=blows.at(-1)
  if(!b||t>=.42||t<0)return
  const [x,y,z]=station.worksite.top
  for(let j=0;j<12;j++){
   const a=j*2.4+b.clock,d=(.45+.93*abs(sin(17*j+1.31*b.elapsed)))*t
   const h=t*(.54+1.32*abs(cos(a))-4.905*t)
   if(h<-.025)continue
   emit(x+cos(a)*d,y+sin(a)*d,z+.011+h,.008,.012,3,(1-t/.42)**2*1.7,j+1)
  }
 }
 return {sample,scatter,blows}
}
