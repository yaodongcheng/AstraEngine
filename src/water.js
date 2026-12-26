// Continuous, dispersive deep-water modes. Integer wave vectors make the
// slope atlas periodic in both axes. Two independent spectra share RGBA8.
export function waveSpectrum({seed=1357,spread=.82,period=2.9}={}){
  if(!Number.isSafeInteger(seed)||!Number.isFinite(spread)||spread<.1||spread>1.5||
    !Number.isFinite(period)||period<.01||period>1e4)throw RangeError('Invalid wave spectrum')
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const modes=new Float32Array(64*4)
  for(let band=0;band<2;band++){
    const used=new Set()
    for(let j=0;j<32;j++){
      // Stratify the directions independently of phase and frequency.
      const a=spread*(2*(j+random())/32-1)
      const k=(band?9:4)*Math.pow(3.7,random())
      let x=Math.round(k*Math.cos(a)),y=Math.round(k*Math.sin(a))
      while(used.has(x+','+y))x++
      used.add(x+','+y)
      const length=Math.hypot(x,y)
      modes.set([x,y,random(),Math.sqrt(length/8)/period],(band*32+j)*4)
    }
  }
  return modes
}

// Caller supplies the WebGL2 program factory, keeping the entry self-contained.
// update owns a small pass, binds the caller-selected 2D texture unit and
// leaves the default framebuffer bound. Set viewport and state for the next pass.
export function createWaveField(gl,createProgram,{resolution=256,unit=0,...options}={}){
  const modes=waveSpectrum(options)
  if(![128,256,512].includes(resolution)||resolution>gl.getParameter(gl.MAX_TEXTURE_SIZE)||
     !Number.isInteger(unit)||unit<0||unit>=gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)||
     typeof createProgram!=='function')throw RangeError('Invalid wave field')
  const texture=gl.createTexture(),target=gl.createFramebuffer()
  let program,disposed=false,previous,phase
  function dispose(){
    if(disposed)return
    disposed=true
    if(texture)gl.deleteTexture(texture)
    if(target)gl.deleteFramebuffer(target)
    if(program)gl.deleteProgram(program)
  }
  const bind=()=>{
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_2D,texture)
  }
  try{
    if(!texture||!target)throw Error('Wave allocation failed')
    program=createProgram(gl,`
      out vec2 uv;
      void main(){
        uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
        gl_Position=vec4(uv*2.-1.,0.,1.);
      }`,`
      in vec2 uv;
      uniform vec4 modes[64];
      uniform vec4 phase[16];
      out vec4 slopes;
      void main(){
        vec4 sum=vec4(0.);
        for(int i=0;i<32;i++){
          vec4 lo=modes[i],hi=modes[i+32];
          vec2 arg=vec2(dot(uv,lo.xy)+phase[i/4][i%4],dot(uv,hi.xy)+phase[8+i/4][i%4]);
          vec2 s=sin(6.2831853*arg);
          sum+=vec4(normalize(lo.xy)*s.x,normalize(hi.xy)*s.y);
        }
        slopes=vec4(128./255.)+sum*.036;
      }`)
    gl.useProgram(program)
    gl.uniform4fv(gl.getUniformLocation(program,'modes[0]'),modes)
    phase=gl.getUniformLocation(program,'phase[0]')
    bind()
    gl.texStorage2D(gl.TEXTURE_2D,1+Math.log2(resolution),gl.RGBA8,resolution,resolution)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete wave target')
  }catch(e){dispose();throw e}
  finally{gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  const offsets=new Float32Array(64)
  function update(seconds){
    if(disposed)throw Error('Wave field disposed')
    if(!Number.isFinite(seconds)||Math.abs(seconds)>1e10)throw RangeError('Invalid wave time')
    bind()
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    if(seconds===previous)return texture
    for(let i=0;i<64;i++){
      const f=modes[i*4+2]-seconds*modes[i*4+3]
      offsets[i]=f-Math.floor(f)
    }
    gl.useProgram(program)
    gl.uniform4fv(phase,offsets)
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    gl.viewport(0,0,resolution,resolution)
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.CULL_FACE)
    gl.bindVertexArray(null)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.generateMipmap(gl.TEXTURE_2D)
    previous=seconds
    return texture
  }
  return {texture,update,dispose}
}

// Fragment-stage helpers. Supply world-space derivatives even when drawing
// through a divergent shore mask. All vectors use a Z-up frame.
export const waterSurfaceGLSL=`
vec3 astraWaterNormal(highp sampler2D field,vec2 p,vec2 dx,vec2 dy,vec2 wind,float strength){
  vec2 u=wind/max(.0001,length(wind));
  mat2 rot=mat2(u.x,-u.y,u.y,u.x);
  mat2 crosswind=mat2(.884,-.467,.467,.884)*rot;
  mat2 fine=mat2(.94,.341,-.341,.94)*rot;
  vec2 a=textureGrad(field,rot*p,rot*dx,rot*dy).rg-128./255.;
  vec2 b=textureGrad(field,crosswind*p*1.48,crosswind*dx*1.48,crosswind*dy*1.48).ba-128./255.;
  vec2 c=textureGrad(field,fine*p*6.31,fine*dx*6.31,fine*dy*6.31).rg-128./255.;
  vec2 slope=transpose(rot)*a*.72+transpose(crosswind)*b*.64+transpose(fine)*c*.39;
  return normalize(vec3(strength*slope,1.));
}
float astraWaterFresnel(vec3 n,vec3 eye){
  return .0204+.9796*pow(1.-clamp(dot(n,eye),0.,1.),5.);
}
float astraWaterGlint(vec3 ray,vec3 sun,float roughness){
  float a=clamp(roughness,.035,.65);
  float d=max(0.,1.-dot(ray,sun));
  float r=a*a;
  return .003*r/((r+d)*(r+d));
}
`
