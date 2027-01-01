// Only drop a trailing lane when it is zero across the entire mesh.
// Preserve influence order, joint IDs and the exact Float32 weights.
export function trimStreetSkin(width,joints,weights){
 if(![4,8].includes(width)||!weights.length||weights.length!==joints.length||weights.length%width)
  throw Error('Invalid street skin')
 let lanes=1
 for(let i=0;i<weights.length;i++){
  if(!Number.isFinite(weights[i]))throw Error('Non-finite weight')
  if(weights[i]!==0)lanes=Math.max(lanes,i%width+1)
 }
 const select=(x,i)=>i%width<lanes
 return {lanes,joints:joints.filter(select),weights:weights.filter(select)}
}

// Use the original shader's vec4 layout. For rigid pieces a constant weight
// attribute replaces an entire buffer. Never rely on WebGL's implicit w=1.
export function expandStreetSkin(width,lanes,joints,weights,count){
 if(!Number.isInteger(lanes)||lanes<1||lanes>width||joints.length!==count*lanes||weights.length!==joints.length)
  throw Error('Invalid compact skin')
 const rigid=width===4&&lanes===1&&weights.every(x=>x===1)
 if(width===lanes)return {joints,weights}
 const ids=new Uint8Array(count*width),values=rigid?null:new Float32Array(count*width)
 for(let i=0;i<count;i++)for(let k=0;k<lanes;k++){
  ids[i*width+k]=joints[i*lanes+k]
  if(values)values[i*width+k]=weights[i*lanes+k]
 }
 return {joints:ids,weights:values}
}
