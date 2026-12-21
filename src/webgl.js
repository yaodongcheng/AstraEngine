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
