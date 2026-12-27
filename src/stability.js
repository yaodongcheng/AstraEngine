// WebGL2, one RGBA8 attachment plus DEPTH_COMPONENT24. Excludes the resolve target.
export function sampleStorageBytes(width,height,samples) {
  if (![width,height,samples].every(Number.isSafeInteger) || width<1 || height<1 || samples<0 ||
      !Number.isSafeInteger(width*height*8*Math.max(1,samples))) throw RangeError('sample dimensions')
  return width*height*8*samples
}

// Fixed-size target. The owner disposes it before resizing. Null means use the single-sample path.
export function createSampleTarget(gl,width,height,{samples=4,budget=Infinity}={}) {
  sampleStorageBytes(width,height,samples)
  if (budget!==Infinity && (!Number.isSafeInteger(budget)||budget<0)) throw RangeError('sample budget')
  if (samples<2 || sampleStorageBytes(width,height,2)>budget ||
      Math.max(width,height)>gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)) return null
  const formats=[gl.RGBA8,gl.DEPTH_COMPONENT24]
  const [color,depth]=formats.map(k=>gl.getInternalformatParameter(gl.RENDERBUFFER,k,gl.SAMPLES))
  const count=Math.max(0,...Array.from(color||[]).filter(n=>n>=2 && n<=samples && depth?.includes(n) &&
    sampleStorageBytes(width,height,n)<=budget))
  if (!count) return null
  const fb=gl.createFramebuffer()
  if (!fb) return null
  const buffers=[]
  let live=false
  function free(){
    gl.deleteFramebuffer(fb)
    for(const r of buffers)gl.deleteRenderbuffer(r)
  }
  const draw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
  const oldBuffer=gl.getParameter(gl.RENDERBUFFER_BINDING)
  try {
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb)
    for(const format of formats){
      const r=gl.createRenderbuffer()
      if (!r) return null
      buffers.push(r)
      gl.bindRenderbuffer(gl.RENDERBUFFER,r)
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER,count,format,width,height)
      gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER,format===gl.RGBA8?gl.COLOR_ATTACHMENT0:gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r)
    }
    if(gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null
    live=true
  } finally {
    gl.bindRenderbuffer(gl.RENDERBUFFER,oldBuffer)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,draw)
    if(!live)free()
  }
  return {
    fb,samples:count,bytes:sampleStorageBytes(width,height,count),
    resolve(dest){
      if(!live || !dest || dest===fb)throw Error('invalid resolve target')
      const read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
      const draw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
      const scissor=gl.isEnabled(gl.SCISSOR_TEST)
      try {
        if(scissor)gl.disable(gl.SCISSOR_TEST)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,dest)
        gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST)
      } finally {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,draw)
        if(scissor)gl.enable(gl.SCISSOR_TEST)
      }
    },
    dispose(){if(live){live=false;free()}}
  }
}

// Measure the footprint before fract / floor. Distances are in repeat units.
export const stabilityGLSL=`
float astraDetailWeight(float footprint,float startFade,float endFade){
  return 1.-smoothstep(startFade,endFade,footprint);
}
float astraSeam(float edge,float footprint,float variance,float strength,float meanCoverage){
  float blur=sqrt(max(1.e-12,variance)+.44*footprint*footprint);
  float line=strength/blur*exp(-.5*edge*edge/(blur*blur));
  return mix(line,meanCoverage,smoothstep(.31,.62,footprint));
}
float astraProjectedSpan(float spacing,float lensPixels,float invDepth,float facing){
  return spacing*lensPixels*invDepth*abs(facing);
}
`
