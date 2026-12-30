// Facial overlays live outside the shared skeletal hierarchy. Bake neutral-space
// displacements once; only the 468 facial vertices address the extra palette rows.
export function faceShapes(vertices,offset){
 const rows=new Float32Array(468*16)
 const edge=new Set([10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109])
 for(let i=0;i<468;i++){
  const k=(offset+i)*18
  if(vertices[k+8]!==16)throw Error('Face topology changed')
  if(edge.has(i))continue
  const x=vertices[k]*1000,y=(vertices[k+2]-1.551)*1000,s=Math.sign(x)
  const band=(u,v,w,h)=>Math.exp(-(((Math.abs(x)-u)/w)**2+((y-v)/h)**2))
  const lip=band(26,-47,16,14),cheek=band(38,0,25,24)
  const brow=band(29,48,29,10),inner=band(14,45,16,13),lid=band(32,22,14,6)
  const mouth=band(0,-47,28,12),side=1+s*.11
  rows.set([
   s*.0037*lip,.0026*cheek-.0019*lip,(.0068*lip+.0036*cheek+.0010*lid+.00045*mouth)*side,0,
   s*.0006*brow,.0013*brow,(.0064*brow+.002*inner)*(1+s*.32),0,
   -s*.0029*inner,.0015*inner,-.0043*inner-.001*brow,0,
   -s*.001*lip,.0015*mouth,-.003*lip+.0016*mouth,0
  ],16*i)
 }
 return rows
}
export function expressionController(){
 const labels=['自然','放松','含笑','疑惑','凝神']
 const weights=new Float32Array(4),gaze=new Float32Array(2)
 let last=-1,contact=0,nextBlink=0,cycle=0
 const state={weights,gaze,blink:0,gain:0,nod:0,tilt:0,jaw:0,near:false,labels}
 function sample(mode,t,d,visible,look,greet,motion,replyTime=-1){
  const {min,max,sin,cos,exp}=Math
  const dt=last<0?0:min(.1,t-last);last=t
  const mix=min(1,max(0,(3.3-d)/1.25)),gain=mix*mix*(3-2*mix)
  if(!visible||!gain){
   if(state.near){weights.fill(0);gaze.fill(0)}
   state.near=false;state.gain=state.blink=state.nod=state.tilt=state.jaw=0;contact=0
   return state
  }
  if(!state.near)nextBlink=t+1.24+.5*sin(t)
  state.near=true
  contact+=dt
  if(t>nextBlink+.201)nextBlink=t+3.65+1.26*sin(++cycle*2.41)
  const phase=t-nextBlink
  state.blink=gain*max(0,min(phase/.071,(.201-phase)/.13,1))
  const reply=max(0,1-Math.abs(contact-1.2)/1.05),relax=1-motion*.9
  const smile=mode===0?min(1,.11+.14*sin(t*1.6)+.31*reply+.76*greet)*relax:mode===2?1:0
  const lift=mode===0?.08+.33*reply+.19*greet:mode===3?1:0
  const knit=mode===0?.23*motion:mode===4?1:0
  const f=1-exp(-dt*9)
  for(let j=0;j<4;j++){
   const target=j===0?smile:j===1?lift:j===2?knit:mode===3?.53:knit*.7
   weights[j]+=(target-weights[j])*f
  }
  const damp=gain*(1-state.blink)
  const beat=min(1,max(0,(contact-.23)/.66))
  state.nod=gain*relax*(1-greet)*(mode===0?-.092*sin(beat*Math.PI)**2:.017*weights[0]-.036*weights[2])
  state.tilt=gain*relax*(1-greet)*(.074*weights[1]-.023*weights[0]+.014*sin(t*1.84))
  gaze[0]=damp*max(-1,min(1,look*2.3+.22*Math.tanh(sin(t*2.24)*11)+.16*sin(.73*t)))
  gaze[1]=damp*(.13*cos(t*1.56)-.28*greet+.12*reply)
  const syllable=(offset,duration)=>sin(Math.PI*min(1,max(0,(replyTime-offset)/duration)))**2
  const talk=replyTime>=0?.73*syllable(.07,.35)+.41*syllable(.36,.29)+.84*syllable(.62,.48)+.39*syllable(1.07,.31):0
  state.jaw=gain*min(1,talk+(mode===0?.14*motion:mode===2?.11:mode===3?.23:0))
  state.gain=gain
  return state
 }
 return {sample,labels}
}
