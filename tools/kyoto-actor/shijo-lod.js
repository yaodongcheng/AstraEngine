// The existing animation bands begin at 24 and 72 projected pixels.
// Hold the finer level for 16% on the way back out to avoid camera chatter.
export function streetFaceTier(select,pixels,previous=0,inspect=false){
 if(inspect)return 2
 return select([1/24,1/64,0],1,Math.max(.001,pixels),1,previous,.16)
}

// Sweep the caster down the light ray. Clip the common ray interval against
// all six normalized receiver planes, including a margin for shadow filtering.
export function streetShadowReach(fr,center,radius,sun){
 let enter=0,exit=Infinity
 for(const p of fr){
  const gap=p[0]*center[0]+p[1]*center[1]+p[2]*center[2]+p[3]+radius+.12
  const slope=p[0]*sun[0]+p[1]*sun[1]+p[2]*sun[2]
  if(slope>0)exit=Math.min(exit,gap/slope)
  else if(slope<0)enter=Math.max(enter,gap/slope)
  else if(gap<0)return false
  if(enter>exit)return false
 }
 return true
}
