/** WebGL2 helpers. Callers own returned programs and the pass state. */
export function createProgram(gl, vertex, fragment) {
  const program = gl.createProgram()
  if (!program) throw Error('WebGL program allocation failed')
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER,vertex], [gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type)
      if (!shader) throw Error('Shader allocation failed')
      try {
        gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source)
        gl.compileShader(shader)
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
        gl.attachShader(program, shader)
      } finally { gl.deleteShader(shader) }
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    for (const shader of gl.getAttachedShaders(program)) gl.detachShader(program, shader)
    return program
  } catch (error) {
    gl.deleteProgram(program)
    throw error
  }
}

/** Allocates the depth target on the active texture unit. Use between render passes. */
export function shadowMap(gl, resolution = 2048) {
  if (!Number.isInteger(resolution) || resolution < 1) throw new RangeError('Invalid resolution')
  const size = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), resolution)
  const texture = gl.createTexture(), target = gl.createFramebuffer()
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    gl.deleteFramebuffer(target)
    gl.deleteTexture(texture)
  }
  if (!texture || !target) { dispose(); throw Error('Shadow allocation failed') }
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size)
  for (const [key, value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR], [gl.TEXTURE_MAG_FILTER,gl.LINEAR],
    [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])
    gl.texParameteri(gl.TEXTURE_2D,key,value)
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,texture,0)
  gl.drawBuffers([gl.NONE])
  gl.readBuffer(gl.NONE)
  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  if (!complete) { dispose(); throw Error('Incomplete shadow framebuffer') }
  function draw(submit) {
    if (disposed) throw Error('Shadow map disposed')
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    gl.viewport(0,0,size,size)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.POLYGON_OFFSET_FILL)
    gl.polygonOffset(1.18,1)
    try { submit() } finally {
      gl.disable(gl.POLYGON_OFFSET_FILL)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    }
  }
  return { texture, size, draw, dispose }
}

/** Soft camera-facing quads. Submit after opaque geometry. Depth test follows the caller. */
export function spritePass(gl) {
  const program = createProgram(gl, `
    uniform mat4 matrix;
    uniform vec3 right, up;
    layout(location=0) in vec4 centerSize;
    layout(location=1) in vec4 tint;
    out vec2 uv;
    out vec4 ink;
    void main(){
      uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
      gl_Position = matrix * vec4(centerSize.xyz + (right*uv.x + up*uv.y)*centerSize.w, 1.);
      ink = tint;
    }`, `
    in vec2 uv;
    in vec4 ink;
    out vec4 color;
    void main(){
      float falloff = max(0., 1.-dot(uv,uv));
      color = vec4(ink.rgb, ink.a*falloff*falloff);
    }`)
  const vao = gl.createVertexArray(), buffer = gl.createBuffer()
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    gl.deleteBuffer(buffer)
    gl.deleteVertexArray(vao)
    gl.deleteProgram(program)
  }
  if (!vao || !buffer) { dispose(); throw Error('Sprite allocation failed') }
  const previous = gl.getParameter(gl.VERTEX_ARRAY_BINDING), array = gl.getParameter(gl.ARRAY_BUFFER_BINDING)
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  for (let j=0; j<2; j++) {
    gl.enableVertexAttribArray(j)
    gl.vertexAttribPointer(j,4,gl.FLOAT,false,32,j*16)
    gl.vertexAttribDivisor(j,1)
  }
  gl.bindVertexArray(previous)
  gl.bindBuffer(gl.ARRAY_BUFFER,array)
  const [m,r,u] = ['matrix','right','up'].map(k => gl.getUniformLocation(program,k))
  function draw(data, camera, additive = false) {
    if (disposed) throw Error('Sprite pass disposed')
    if (!(data instanceof Float32Array) || data.length % 8) throw new TypeError('Invalid sprite data')
    if (!data.length) return
    const get = key => gl.getParameter(key)
    const old = [get(gl.CURRENT_PROGRAM), get(gl.VERTEX_ARRAY_BINDING), get(gl.ARRAY_BUFFER_BINDING)]
    const blend = gl.isEnabled(gl.BLEND), depth = get(gl.DEPTH_WRITEMASK)
    const factors = [gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(get)
    try {
      gl.useProgram(program)
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW)
      gl.uniformMatrix4fv(m,false,camera.matrix)
      gl.uniform3fv(r,camera.right)
      gl.uniform3fv(u,camera.up)
      gl.depthMask(false)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA,additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,data.length/8)
    } finally {
      gl.depthMask(depth)
      gl.blendFuncSeparate(...factors)
      if (!blend) gl.disable(gl.BLEND)
      gl.bindVertexArray(old[1])
      gl.bindBuffer(gl.ARRAY_BUFFER,old[2])
      gl.useProgram(old[0])
    }
  }
  return { draw, dispose }
}

// Repeatable tile of noise, rock strata and fine grain. All samples in world
// space so that rotating or dollying never makes the pattern swim.
export function noiseTexture(gl, seed=7947){
  const n=512, bytes=new Uint8Array(n*n*4)
  if (!Number.isInteger(seed)) throw new TypeError("Invalid noise seed")
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const smooth=x=>x*x*(3-2*x)
  function band(size){
    const v=Float32Array.from({length:size*size},random)
    const read=(x,y)=>v[(x%size)+(y%size)*size]
    return (u,v)=>{
      const x=u*size/n,y=v*size/n,i=Math.floor(x),j=Math.floor(y)
      const a=smooth(x-i),b=smooth(y-j)
      return (1-b)*((1-a)*read(i,j)+a*read(i+1,j))+b*((1-a)*read(i,j+1)+a*read(i+1,j+1))
    }
  }
  const oct=[4,8,16,32,64,128,256].map(band)
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
    const u=oct[0](x,y),v=oct[1](x,y),f=oct[2](x,y),m=oct[3](x,y),s=oct[4](x,y),b=oct[5](x,y)
    bytes[i]=255*(.44*u+.24*v+.15*f+.1*m+.05*s+.02*b)
    bytes[i+1]=255*(.55*f+.26*m+.12*s+.07*b)
    bytes[i+2]=255*(.5*s+.25*b+.15*oct[6](x,y)+.1*random())
    bytes[i+3]=255*random()
  }
  const texture=gl.createTexture()
  if(!texture) throw Error('Noise texture allocation failed')
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_2D)
  return texture
}

/** Composite a cached scene over a horizontal plane. Scene alpha is the
 * water mask. Flow data is RGB8, RG centered on 128, B is shore distance.
 * Uses three consecutive texture units. The caller owns any supplied grain. */
export function waterPass(gl, {
  field = new Uint8Array([128,128,255]), width=1, height=1,
  bounds=[0,0,1,1], velocityScale=1/127, shoreZero=0, shoreScale=1/64,
  waveSize=1, deep=[.105,.31,.39], shallow=[.28,.59,.56],
  grain=null, unit=0
}={}) {
  const valid=(a,n)=>a?.length===n && Array.from(a).every(Number.isFinite)
  const size=n=>Number.isInteger(n) && n>0 && n<=gl.getParameter(gl.MAX_TEXTURE_SIZE)
  if(!size(width)||!size(height)||!(field instanceof Uint8Array)||field.length!==width*height*3)
    throw new RangeError('Invalid water field')
  if(!valid(bounds,4)||!bounds[2]||!bounds[3]||!valid(deep,3)||!valid(shallow,3)||
     ![velocityScale,shoreZero,shoreScale,waveSize].every(Number.isFinite)||waveSize<=0||shoreScale<=0)
    throw new RangeError('Invalid water parameters')
  if(!Number.isInteger(unit)||unit<0||unit+3>gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS))
    throw new RangeError('Invalid water texture units')
  const program=createProgram(gl,`
    out vec3 position;
    uniform mat4 vp;
    uniform float level;
    void main(){
      vec2 clip=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;
      gl_Position=vec4(clip,0.,1.);
      // Inverse planar projection for both orthographic and perspective views.
      position=inverse(mat3(vp[0].xyw,vp[1].xyw,vp[3].xyw+level*vp[2].xyw))*vec3(clip,1.);
    }`,`
    in vec3 position;
    out vec4 color;
    uniform highp sampler2D scene, currents, grain;
    uniform float time, amount, waveSize;
    uniform vec3 sun, deep, shallow, decodeField;
    uniform vec4 bounds;
    vec3 drift(vec2 p,vec2 velocity,float phase){
      vec2 a=p-velocity*(phase-.5)*1.9;
      vec2 q=mat2(.882,-.471,.471,.882)*a;
      q+=.225*(texture(grain,a*.074).rg-.5);
      return texture(grain,vec2(.103,.337)*q).rgb;
    }
    void main(){
      vec4 base=texelFetch(scene,ivec2(gl_FragCoord.xy),0);
      color=vec4(base.rgb,1.);
      if(base.a<.005||amount<.001||abs(position.z)<.000001)return;
      vec2 xy=position.xy/position.z-bounds.xy;
      vec3 field=textureLod(currents,xy/bounds.zw,0.).rgb*255.;
      vec2 p=xy*sign(bounds.zw)/waveSize;
      float depth=max(0.,(field.b-decodeField.y)*decodeField.z);
      vec2 velocity=(field.rg-128.)*decodeField.x;
      float t=time*.42;
      vec3 n=mix(drift(p,velocity,fract(t)),drift(p,velocity,fract(t+.5)),abs(fract(t)-.5)*2.);
      vec2 chop=texture(grain,p*vec2(.32,.5)+time*vec2(.012,-.034)).gb-.5;
      float swells=.47*n.x+.34*n.y+.19*n.z;
      vec3 normal=normalize(vec3((n.yz-.5+chop*.48)*sign(bounds.zw)*1.34,1.));
      float facets=dot(normal,sun);
      float light=smoothstep(.80,.98,facets);
      float streaks=smoothstep(.57,.76,swells)*min(1.,length(velocity));
      float beach=exp(-depth*2.15);
      // Break up crests with cross-waves to avoid uniform contours on bays.
      float wave=.5+.5*cos(depth*13.+time*2.65+7.*n.y+3.*chop.x);
      float foam=exp(-depth*3.5)*smoothstep(.51,.96,wave)*smoothstep(.29,.68,n.z+.25*chop.y);
      vec3 water=mix(deep,shallow,beach)+vec3(.10,.14,.12)*(swells-.5);
      water=mix(base.rgb,water,.72);
      water+=vec3(.74,.89,.94)*((swells-.5)*.35+.06*chop.y+.11*streaks+.62*foam);
      water+=vec3(1.,.96,.77)*light*.52;
      color.rgb=mix(base.rgb,water,amount*base.a);
    }`)
  const loc=Object.fromEntries(['scene','grain','currents','vp','level','sun','amount','time',
    'bounds','decodeField','deep','shallow','waveSize'].map(k=>[k,gl.getUniformLocation(program,k)]))
  const fbo=gl.createFramebuffer(), depth=gl.createRenderbuffer()
  const scene=gl.createTexture(), currents=gl.createTexture()
  let disposed=false, noise=grain, w=0,h=0
  function dispose(){
    if(disposed)return
    disposed=true
    gl.deleteFramebuffer(fbo)
    gl.deleteRenderbuffer(depth)
    gl.deleteTexture(scene)
    gl.deleteTexture(currents)
    if(!grain)gl.deleteTexture(noise)
    gl.deleteProgram(program)
  }
  function bind(i,texture){
    gl.activeTexture(gl.TEXTURE0+unit+i)
    gl.bindTexture(gl.TEXTURE_2D,texture)
  }
  try {
    if(!fbo||!depth||!scene||!currents)throw Error('Water allocation failed')
    bind(0,scene)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,scene,0)
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
    bind(1,currents)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    const unpack=gl.getParameter(gl.UNPACK_ALIGNMENT)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
    try {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,width,height,0,gl.RGB,gl.UNSIGNED_BYTE,field)
    } finally {gl.pixelStorei(gl.UNPACK_ALIGNMENT,unpack)}
    bind(2,grain)
    if(!noise)noise=noiseTexture(gl)
    gl.useProgram(program)
    gl.uniform1i(loc.scene,unit)
    gl.uniform1i(loc.currents,unit+1)
    gl.uniform1i(loc.grain,unit+2)
    gl.uniform4fv(loc.bounds,bounds)
    gl.uniform3f(loc.decodeField,velocityScale,shoreZero,shoreScale)
    gl.uniform3fv(loc.deep,deep)
    gl.uniform3fv(loc.shallow,shallow)
    gl.uniform1f(loc.waveSize,waveSize)
  } catch(error) {
    dispose()
    throw error
  } finally {gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  function begin(width=gl.drawingBufferWidth,height=gl.drawingBufferHeight){
    if(disposed)throw Error('Water pass disposed')
    if(width!==w||height!==h||!w){
      if(!size(width)||!size(height)||Math.max(width,height)>gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
        throw new RangeError('Invalid water target size')
      bind(0,scene)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,width,height)
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
        gl.bindFramebuffer(gl.FRAMEBUFFER,null)
        w=h=0
        throw Error('Incomplete water framebuffer')
      }
      w=width; h=height
    }else gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
    gl.viewport(0,0,w,h)
    gl.enable(gl.DEPTH_TEST)
  }
  function draw({matrix,sun,level=0,time=0,amount=1,target=null}={}){
    if(disposed)throw Error('Water pass disposed')
    if(!w)throw Error('Call begin before drawing water')
    if(!valid(matrix,16)||!valid(sun,3)||![level,time,amount].every(Number.isFinite)||amount<0||amount>1)
      throw new RangeError('Invalid water view')
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    gl.viewport(0,0,w,h)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    gl.useProgram(program)
    gl.bindVertexArray(null)
    bind(0,scene); bind(1,currents); bind(2,noise)
    gl.uniformMatrix4fv(loc.vp,false,matrix)
    gl.uniform3fv(loc.sun,sun)
    gl.uniform1f(loc.level,level)
    gl.uniform1f(loc.time,time)
    gl.uniform1f(loc.amount,amount)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  return {begin,draw,dispose}
}
