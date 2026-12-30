// Reuses the city pose texture reader, with a separate shader per primitive
// layout so ordinary garments do not pay for the second set.
export function skinGLSL(width){
 if(width!==4&&width!==8)throw Error('Expected 4 or 8 influences')
 const groups=width/4
 let inputs='',body='mat4 skin=mat4(0.0);'
 for(let g=0;g<groups;g++){
  inputs+='layout(location='+(8+2*g)+') in uvec4 slots'+g+';\n'
  inputs+='layout(location='+(9+2*g)+') in vec4 weights'+g+';\n'
  for(const c of 'xyzw')body+='skin+=bone(int(slots'+g+'.'+c+'))*weights'+g+'.'+c+';\n'
 }
 return inputs+'mat4 citySkin(){'+body+'return skin;}'
}

export function bindSkin(gl,{width,joints,weights,count}){
 if((width!==4&&width!==8)||!(joints instanceof Uint8Array)||!(weights instanceof Float32Array)||
    joints.length!==count*width||weights.length!==count*width)throw Error('Invalid GPU skin stream')
 const buffers=[]
 for(const data of [joints,weights]){
  const buffer=gl.createBuffer()
  buffers.push(buffer)
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  for(let g=0;g<width/4;g++){
   const attr=8+2*g+(data===weights?1:0)
   gl.enableVertexAttribArray(attr)
   if(data===joints)gl.vertexAttribIPointer(attr,4,gl.UNSIGNED_BYTE,width,4*g)
   else gl.vertexAttribPointer(attr,4,gl.FLOAT,false,4*width,16*g)
  }
 }
 return buffers
}
