// APC1. Little endian, bone-major on disk, frame-major xyz + xyzw in memory.
// Translation stays lossless (including root motion). Preserve quaternion signs.
const magic = 0x31435041
const header = 12
const limit = 0xffffffff

function dimension(n) {
  return Number.isSafeInteger(n) && n > 0 && n <= limit
}
function checkRotation(x,y,z,w) {
  const deviation = Math.abs(Math.hypot(x,y,z,w)-1)
  if (!(deviation <= 1e-3)) throw RangeError('Expected unit quaternion')
  return deviation
}
function trackSize(flags,frames) {
  let bytes = flags & 16 ? frames * 16 : flags & 8 ? frames * 8 : 16
  for(let j=0;j<3;j++) bytes += flags & (1<<j) ? frames*4 : 4
  return bytes
}

export function encodePoseClip(data,bones) {
  if (!(data instanceof Float32Array) || !dimension(bones)) throw RangeError('Pose layout')
  const stride = bones*7, frames = data.length/stride
  if (!dimension(frames)) throw RangeError('Pose frames')
  const tracks = new Uint8Array(bones)
  let bytes = header+bones
  for(let b=0;b<bones;b++){
    const base = b*7
    let flags = 0, exact = false
    for(let i=base;i<data.length;i+=stride){
      const drift = checkRotation(data[i+3],data[i+4],data[i+5],data[i+6])
      // Quantization can reverse the shortest interpolation arc at a half turn.
      // Include the wrap seam because looping is decided later by the player.
      const prev = i===base ? i+data.length-stride : i-stride
      let dot = 0
      for(let j=3;j<7;j++) dot += data[i+j]*data[prev+j]
      if(Math.abs(dot)<1e-4 || drift>1e-5) exact = true
      for(let j=0;j<7;j++){
        if(!Number.isFinite(data[i+j])) throw RangeError('Pose value')
        if(!Object.is(data[i+j],data[base+j])) flags |= 1<<Math.min(j,3)
      }
    }
    if(exact && (flags & 8)) flags += 8
    tracks[b] = flags
    bytes += trackSize(flags,frames)
  }
  const output = new Uint8Array(bytes), view = new DataView(output.buffer)
  view.setUint32(0,magic,true)
  view.setUint32(4,bones,true)
  view.setUint32(8,frames,true)
  output.set(tracks,header)
  let p = header+bones
  for(let b=0;b<bones;b++){
    const flags = tracks[b], base = b*7
    for(let j=0;j<3;j++){
      const count = flags & (1<<j) ? frames : 1
      for(let f=0;f<count;f++,p+=4) view.setFloat32(p,data[base+j+f*stride],true)
    }
    if(flags & 16){
      for(let i=base+3;i<data.length;i+=stride)
        for(let j=0;j<4;j++,p+=4) view.setFloat32(p,data[i+j],true)
    } else if(flags & 8){
      for(let i=base+3;i<data.length;i+=stride){
        const scale = 32767/Math.hypot(data[i],data[i+1],data[i+2],data[i+3])
        for(let j=0;j<4;j++,p+=2) view.setInt16(p,Math.round(data[i+j]*scale),true)
      }
    } else {
      for(let j=3;j<7;j++,p+=4) view.setFloat32(p,data[base+j],true)
    }
  }
  return output
}

export function decodePoseClip(bytes,{maxBytes=64*1024*1024}={}) {
  if(!(bytes instanceof Uint8Array) || bytes.length<header) throw RangeError('Clip header')
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const bones = view.getUint32(4,true), frames = view.getUint32(8,true)
  const stride = bones*7, size = stride*frames*4
  if(view.getUint32(0,true)!==magic || !bones || !frames || header+bones>bytes.length ||
     !Number.isSafeInteger(maxBytes) || maxBytes<size) throw RangeError('Clip layout or budget')
  const tracks = bytes.subarray(header,header+bones)
  let p = header+bones, expected = p
  for(const flags of tracks){
    if(flags>23) throw RangeError('Clip flags')
    expected += trackSize(flags,frames)
  }
  if(expected!==bytes.length) throw RangeError('Clip length')
  const data = new Float32Array(size/4)
  for(let b=0;b<bones;b++){
    const flags = tracks[b], base = b*7
    for(let j=0;j<3;j++){
      const step = flags & (1<<j) ? 4 : 0
      for(let i=base+j;i<data.length;i+=stride,p+=step){
        data[i] = view.getFloat32(p,true)
        if(!Number.isFinite(data[i])) throw RangeError('Clip translation')
      }
      if(!step) p+=4
    }
    if(flags & 16){
      for(let i=base+3;i<data.length;i+=stride){
        for(let j=0;j<4;j++,p+=4) data[i+j] = view.getFloat32(p,true)
        checkRotation(data[i],data[i+1],data[i+2],data[i+3])
      }
    } else if(flags & 8){
      for(let i=base+3;i<data.length;i+=stride){
        for(let j=0;j<4;j++,p+=2) data[i+j] = view.getInt16(p,true)/32767
        const length = Math.hypot(data[i],data[i+1],data[i+2],data[i+3])
        if(Math.abs(length-1)>0.0001) throw RangeError('Clip rotation')
        for(let j=0;j<4;j++) data[i+j]/=length
      }
    } else {
      for(let j=3;j<7;j++,p+=4) data[base+j] = view.getFloat32(p,true)
      checkRotation(data[base+3],data[base+4],data[base+5],data[base+6])
      for(let i=base+stride;i<data.length;i+=stride) data.copyWithin(i+3,base+3,base+7)
    }
  }
  return {bones,frames,data}
}
