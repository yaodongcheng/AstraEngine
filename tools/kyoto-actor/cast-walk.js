// CMU Graphics Lab. One cycle shared across the 68-slot city bind.
export function streetWalk(anim,human,track){
 const {n,names,rest}=human
 const data=new Float32Array(Uint8Array.fromBase64(track.data).buffer)
 if(data.length!==n*7*track.frames)throw Error('Invalid street walk')
 const mask=Float32Array.from(names,name=>/^(pelvis|spine|thigh|calf|foot|ball|clavicle|upperarm|lowerarm|hand|neck)/.test(name)?1:0)
 const sample=rest.slice(),relaxed=rest.slice()
 const arms=Float32Array.from(names,name=>/^(upperarm|lowerarm|hand)/.test(name)?1:0)
 for(let i=0;i<track.frames;i++)anim.mixPose(relaxed,relaxed,data.subarray(i*n*7,(i+1)*n*7),1/(i+1))
 return (a,pose)=>{
  if(a.streetWalk===false){a.captureWeight=0;return}
  const enabled=(1-a.greet)*(1-Math.max(0,Math.min(1,(a.speed-1.27)/.75)))
  const amount=Math.min(1,a.strength*1.24)
  const mix=amount*amount*(3-2*amount)
  a.captureWeight=mix*enabled
  anim.mixPose(pose,pose,relaxed,.76*enabled*(1-mix),arms)
  if(a.captureWeight<.0001)return
  anim.samplePose(sample,data,track.frames,a.phase*track.frames,true)
  anim.mixPose(pose,pose,sample,a.captureWeight,mask)
 }
}
