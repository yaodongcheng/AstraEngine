// In-place clip on the 68-slot city bind. Phase counts right-to-right strides.
export function streetWalk(anim,human,track){
 const {n,names,rest}=human
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(track.data):Uint8Array.from(atob(track.data),c=>c.charCodeAt(0))
 const data=new Float32Array(bytes.buffer)
 if(data.length!==n*7*track.frames)throw Error('Invalid street walk')
 const mask=Float32Array.from(names,name=>/^(spine|clavicle|upperarm|lowerarm|hand|neck)/.test(name)?1:0)
 const legs=['r','l'].map(side=>['thigh','calf','foot','ball'].map(k=>human.index[k+'_'+side]))
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const sample=rest.slice(),relaxed=rest.slice()
 const arms=Float32Array.from(names,name=>/^(upperarm|lowerarm|hand)/.test(name)?1:0)
 for(let i=0;i<track.frames;i++)anim.mixPose(relaxed,relaxed,data.subarray(i*n*7,(i+1)*n*7),1/(i+1))
 return (a,pose)=>{
  if(a.streetWalk===false){a.captureWeight=a.legWeight=0;a.walkTick=undefined;return}
  const enabled=(1-a.greet)*(1-Math.max(0,Math.min(1,(a.speed-1.27)/.75)))
  const amount=Math.min(1,a.strength*1.24)
  const mix=amount*amount*(3-2*amount)
  a.captureWeight=mix*enabled
  // The recorded cycle assumes straight travel and level ground. Keep
  // the city's planted legs through pivots, braking and high thresholds.
  const groundError=Math.max(Math.abs(a.contactL||0),Math.abs(a.contactR||0))
  const planted=groundError>.035||Math.abs(a.turnRate||0)>.65||a.speed<(a.clipStride?1.02:.94)
  const dt=a.lastTick-a.walkTick
  if(!(dt>=0&&dt<.16))a.walkLegs=legs.map(()=>({weight:planted?0:1}))
  a.walkTick=a.lastTick
  for(let k=0;k<2;k++){
   const leg=a.walkLegs[k]
   if(planted){
    leg.start=undefined
    leg.weight=Math.max(0,leg.weight-(dt>0?dt/.18:0))
   }else if(leg.weight<1){
    // Blend each leg on its next swing, leaving the loaded foot in place.
    const phase=a.phase+k*.5
    if(leg.start===undefined){
     leg.start=Math.ceil(phase-.5)+.5
     leg.base=leg.weight
    }
    leg.weight=leg.base+(1-leg.base)*smooth((phase-leg.start)/.32)
   }
   for(const i of legs[k])mask[i]=leg.weight
  }
  const blend=(a.walkLegs[0].weight+a.walkLegs[1].weight)*.5
  mask[human.index.pelvis]=blend
  a.legWeight=a.captureWeight*blend
  anim.mixPose(pose,pose,relaxed,.76*enabled*(1-mix),arms)
  if(a.captureWeight<.0001)return
  anim.samplePose(sample,data,track.frames,a.phase*track.frames/(track.strides??1),true)
  anim.mixPose(pose,pose,sample,a.captureWeight,mask)
 }
}

// Rank 2 is the travelling population. Keep shopkeepers, residents,
// prop constraints and scripted actions on their existing pose graph.
export function passerWalk(anim,human,track){
 const apply=streetWalk(anim,human,track)
 function stride(a){
  if(a.rank===2&&a.state==='out'&&!a.inside&&!a.motion&&!a.cart&&!a.carry&&
     !a.pack&&!a.rescue&&!a.lantern&&!a.exchange&&!a.purchaseItem&&!a.rite&&
     !a.restWeight&&!a.station&&!a.shutter&&!a.parasol&&!a.handTool&&
     !a.transaction&&!(a.work>.01)&&!(a.speech>=0))return track.stride
 }
 function pose(a,out){
  if(!a.clipStride||!stride(a)||a.strength<.001||a.speed>=2.02){
   a.captureWeight=a.legWeight=0
   a.walkTick=undefined
   return
  }
  apply(a,out)
 }
 return {stride,pose}
}
