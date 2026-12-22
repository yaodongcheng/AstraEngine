// One pool per scene. Distances in world units, rates per second, Z up.
const step = 1 / 60
const defaults = {
  rate: 0, burst: 0, life: 1, speed: [0,0,0], spread: 0, gravity: 0,
  size: [.1,0], start: [1,1,1,1], end: [1,1,1,0]
}
function vector(value, n, name, min = -Infinity, max = Infinity) {
  if (!Array.isArray(value) || value.length !== n ||
      !Array.from(value).every(v => Number.isFinite(v) && v >= min && v <= max))
    throw new TypeError('Invalid ' + name)
  return value.slice()
}

export function emitterConfig(options) {
  for (const key of Object.keys(options))
    if (!Object.hasOwn(defaults,key)) throw new TypeError('Unknown emitter field ' + key)
  const cfg = { ...defaults, ...options }
  for (const key of ['rate','burst','life','spread','gravity'])
    if (!Number.isFinite(cfg[key]) || (key !== 'gravity' && cfg[key] < 0)) throw new RangeError(key)
  if (!Number.isSafeInteger(cfg.burst) || !cfg.life || cfg.rate > 1e6) throw new RangeError('burst, rate or life')
  cfg.speed = vector(cfg.speed,3,'speed')
  cfg.size = vector(cfg.size,2,'size',0)
  for (const key of ['start','end']) cfg[key] = vector(cfg[key],4,key,0,1)
  return cfg
}

export function createFX({ capacity = 1024, seed = 1 } = {}) {
  if (!Number.isSafeInteger(capacity) || capacity < 1 || !Number.isSafeInteger(seed)) throw new RangeError('capacity or seed')
  const data = new Float32Array(capacity * 8)
  const active = new Set(), particles = [], free = [], timelines = new Set()
  let accumulator = 0, disposed = false, dropped = 0
  const random = () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0) / 4294967296) * 2 - 1
  function guard() { if (disposed) throw Error('FX disposed') }
  function emit(e, count) {
    const n = Math.min(count, capacity - particles.length)
    dropped += count - n
    for (let i=0; i<n; i++) {
      const p = free.pop() ?? {pos:[0,0,0],velocity:[0,0,0]}
      p.e = e
      p.age = 0
      for(let j=0;j<3;j++){
        p.pos[j] = e.origin[j]
        p.velocity[j] = e.cfg.speed[j] + e.random()*e.cfg.spread
      }
      particles.push(p)
      e.live++
    }
  }
  function spawn(options, origin = [0,0,0], {seed: stream, local=false, style=0} = {}) {
    guard()
    const cfg = emitterConfig(options)
    if(stream!==undefined && !Number.isSafeInteger(stream)) throw new RangeError('seed')
    if(!Number.isInteger(style)||style<0||style>255) throw new RangeError('style')
    const e = { cfg, style, origin:vector(origin,3,'origin'), fraction:0, live:0,
      random:stream===undefined ? random : () => ((stream=(Math.imul(1664525,stream)+1013904223)>>>0)/2147483648)-1 }
    if (cfg.rate) active.add(e)
    emit(e,cfg.burst)
    return {
      get alive() { return !disposed && (active.has(e) || e.live > 0) },
      move(position) {
        guard()
        const next=vector(position,3,'position')
        if(local) for(const p of particles) if(p.e===e)
          for(let j=0;j<3;j++) p.pos[j]+=next[j]-e.origin[j]
        e.origin=next
      },
      stop() { active.delete(e) },
      destroy() {
        active.delete(e)
        for (let i=particles.length-1; i>=0; i--)
          if (particles[i].e === e) recycle(particles.splice(i,1)[0])
        e.live = 0
      }
    }
  }
  function recycle(p) { p.e=null; free.push(p) }
  // Time zero bursts happen immediately. A one-step duration emits exactly one step.
  function play(tracks, origin=[0,0,0]) {
    guard()
    let pos=vector(origin,3,'origin'), age=0
    const lanes=tracks.map(({at=0,duration=Infinity,seed,local,style=0,emitter})=>{
      if(!Number.isFinite(at)||at<0||!(duration>0)||typeof duration!=='number'||
        (seed!==undefined&&!Number.isSafeInteger(seed))) throw new RangeError('track')
      if(!Number.isInteger(style)||style<0||style>255) throw new RangeError('style')
      return {at,duration,seed,local,style,config:emitterConfig(emitter)}
    })
    function advance(dt){
      age+=dt
      let pending=false
      for(const lane of lanes){
        if(age+1e-10<lane.at){pending=true;continue}
        if(!lane.handle) lane.handle=spawn(lane.config,pos,lane)
        if(age+1e-10>=lane.at+lane.duration) lane.handle.stop()
        else if(lane.config.rate && lane.duration!==Infinity) pending=true
      }
      if(!pending) timelines.delete(advance)
    }
    timelines.add(advance)
    advance(0)
    return {
      get alive(){return !disposed && (timelines.has(advance)||lanes.some(l=>l.handle?.alive))},
      move(p){guard();pos=vector(p,3,'position');for(const l of lanes) l.handle?.move(pos)},
      stop(){timelines.delete(advance);for(const l of lanes) l.handle?.stop()},
      destroy(){timelines.delete(advance);for(const l of lanes) l.handle?.destroy()}
    }
  }
  function simulate(wind) {
    let write = 0
    for (const p of particles) {
      const cfg = p.e.cfg
      p.age += step
      if (p.age + 1e-10 >= cfg.life) { p.e.live--; recycle(p); continue }
      p.velocity[2] += cfg.gravity * step
      for (let j=0;j<3;j++) p.pos[j] += (p.velocity[j]+wind[j])*step
      particles[write++] = p
    }
    particles.length = write
    for (const e of active) {
      e.fraction += e.cfg.rate * step
      const n = Math.floor(e.fraction + 1e-10)
      e.fraction -= n
      emit(e,n)
    }
    for(const advance of timelines) advance(step)
  }
  return {
    spawn, play,
    get count() { return particles.length },
    get dropped() { return dropped },
    get emitters() { return active.size },
    update(seconds, wind = [0,0,0]) {
      guard()
      if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('seconds')
      const flow = vector(wind,3,'wind')
      // Discard elapsed background time to avoid unbounded catch-up.
      accumulator += Math.min(seconds,.25)
      while (accumulator + 1e-10 >= step) { simulate(flow); accumulator -= step }
    },
    instances(styles) {
      guard()
      if(styles!==undefined && (!(styles instanceof Uint8Array)||styles.length<particles.length))
        throw new RangeError('style buffer')
      let i = 0
      for (const p of particles) {
        const {size,start,end,life} = p.e.cfg, t = p.age / life
        if(styles) styles[i/8]=p.e.style
        data.set(p.pos,i)
        data[i+3] = size[0] + t*(size[1]-size[0])
        for (let c=0;c<4;c++) data[i+4+c] = start[c] + t*(end[c]-start[c])
        i += 8
      }
      return data.subarray(0,i)
    },
    dispose() { disposed = true; active.clear(); timelines.clear(); particles.length = free.length = 0 }
  }
}
