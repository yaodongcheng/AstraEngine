// Installed before the document loads. Instrument indexed WebGL2 draws only.
// Unsupported draw and texture paths are rejected, never silently scored.
(cfg => {
  const glp = WebGL2RenderingContext.prototype
  const draw = glp.drawElements, upload = glp.texImage2D
  const png = HTMLCanvasElement.prototype.toDataURL
  const raf = requestAnimationFrame.bind(window)
  const mini = document.createElement('canvas')
  mini.width = 320
  mini.height = 180
  const ctx = mini.getContext('2d')
  const textures = [], faults = [], programs = new WeakMap()
  let mode, stats
  const select = s => document.querySelector(s)
  for (const method of ['texSubImage2D','texImage3D','compressedTexImage2D',
    'copyTexImage2D','copyTexSubImage2D','drawArrays','drawElementsInstanced',
    'drawArraysInstanced','drawRangeElements']) {
    const native = glp[method]
    glp[method] = function (...args) {
      faults.push(method)
      return native.apply(this,args)
    }
  }
  glp.texImage2D = function (...args) {
    const img = args.at(-1)
    if (img !== null) {
      if (!(img instanceof HTMLImageElement) || !img.src.startsWith('data:image/webp;base64,')) {
        faults.push('unknown texture')
      } else {
        const bytes = Uint8Array.from(atob(img.src.split(',')[1]), c => c.charCodeAt(0))
        textures.push(crypto.subtle.digest('SHA-256',bytes).then(buf =>
          Array.from(new Uint8Array(buf), x => x.toString(16).padStart(2,'0')).join('')))
      }
    }
    return upload.apply(this,args)
  }

  // Re-render submitted positions with our own material. RG = face direction,
  // B = log camera depth. Neither vertex colours nor game textures are read.
  function inspector(g) {
    if (programs.has(g)) return programs.get(g)
    const p = g.createProgram()
    function attach(type,body) {
      const s = g.createShader(type)
      g.shaderSource(s,'#version 300 es\nprecision highp float;\n'+body)
      g.compileShader(s)
      if (!g.getShaderParameter(s,g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s))
      g.attachShader(p,s)
      g.deleteShader(s)
    }
    attach(g.VERTEX_SHADER,`layout(location=0) in vec3 pos;
      uniform mat4 camera; out vec3 point;
      void main(){point=pos;gl_Position=camera*vec4(pos,1.);}`)
    attach(g.FRAGMENT_SHADER,`in vec3 point;out vec4 color;
      void main(){
        vec3 n=normalize(cross(dFdx(point),dFdy(point)));
        color=vec4(n.xy*.48+.5,clamp(log2(1.+1./gl_FragCoord.w)/12.,.01,.99),1.);
      }`)
    g.linkProgram(p)
    if (!g.getProgramParameter(p,g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p))
    programs.set(g,p)
    return p
  }
  glp.drawElements = function (...args) {
    const g = this
    if (stats && args[0] === g.TRIANGLES) {
      if (g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)) {
        if (g.getParameter(g.DRAW_BUFFER0) === g.NONE && g.isEnabled(g.DEPTH_TEST)) {
          stats.shadow += args[1]/3
          if (mode === 'noShadow') return
        }
      } else {
        if (g.canvas !== select(cfg.canvas) || !g.isEnabled(g.DEPTH_TEST)) faults.push('main depth')
        stats.triangles += args[1]/3
        const p = g.getParameter(g.CURRENT_PROGRAM)
        const m = g.getUniform(p,g.getUniformLocation(p,cfg.matrix))
        stats.matrix = Array.from(m)
        if (mode === 'geometry') {
          const probe = inspector(g)
          g.useProgram(probe)
          try {
            g.uniformMatrix4fv(g.getUniformLocation(probe,'camera'),false,m)
            return draw.apply(g,args)
          } finally { g.useProgram(p) }
        }
      }
    }
    return draw.apply(g,args)
  }
  function shot(kind,action) {
    stats = {triangles:0,shadow:0}
    mode = kind
    action()
    return new Promise((resolve,reject) => raf(() => {
      try {
        const canvas = select(cfg.canvas)
        if (!select(cfg.overlay).hidden || !stats.matrix || !canvas.checkVisibility() ||
            canvas.getContext('webgl2').getError()) throw Error('Invalid camera frame '+kind)
        if (kind !== 'full') ctx.drawImage(canvas,0,0,320,180)
        const data = png.call(kind === 'full' ? canvas : mini).split(',')[1]
        resolve({...stats,data})
      } catch(e) { reject(e) }
      finally { stats = mode = null }
    }))
  }
  Object.defineProperty(window,'__astraMeasure',{value:async (id,angle,view) => {
    const frame = () => select(cfg.frame).click()
    const sun = () => {
      const s = select(cfg.light)
      s.value = angle
      s.dispatchEvent(new Event('input'))
    }
    const full = await shot('full',frame)
    const base = await shot('base',frame)
    const geometry = await shot('geometry',frame)
    const lit = await shot('lit',sun)
    const noShadow = await shot('noShadow',sun)
    const restored = await shot('restored',sun)
    const other = await shot('other',() => select(view).click())
    if (document.body.getAttribute(cfg.attribute) !== String(id)) throw Error('Wrong scene')
    return {full,base,geometry,lit,noShadow,restored,other,textures:await Promise.all(textures),faults}
  }})
})(CONFIG)
