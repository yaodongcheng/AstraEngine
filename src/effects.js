// Render adapters own the particles. This clock only schedules their lifetime.
// Call step after advancing all adapters for the same fixed simulation tick.
function point(p) {
  if(!Array.isArray(p)||p.length!==3||!Array.from(p).every(Number.isFinite))
    throw new TypeError('position')
  return p.slice()
}
function fields(record,keys) {
  if(!record||typeof record!=='object'||Array.isArray(record))throw new TypeError('record')
  for(const key of Object.keys(record))if(!keys.includes(key))throw new TypeError('unknown field '+key)
}
function id(value){
  if(typeof value!=='string'||!value.length||value.length>80)throw new TypeError('name')
  return value
}

// Bounded, ordered history. The copier detaches live socket values on submission.
export function createTrail(capacity,copy=structuredClone){
  if(!Number.isSafeInteger(capacity)||capacity<1||typeof copy!=='function')throw RangeError('trail')
  const slots=[]
  let first=0,size=0
  function at(i){return slots[(first+i)%capacity]}
  function shift(){
    if(size){slots[first]=undefined;first=(first+1)%capacity;size--}
  }
  return {
    get size(){return size},
    push(time,value,lifetime=Infinity){
      if(!Number.isFinite(time)||!(lifetime>0)||typeof lifetime!=='number'||
          size&&time<at(size-1).time)throw RangeError('sample')
      const entry={time,end:time+lifetime,value:copy(value)}
      if(size===capacity)shift()
      slots[(first+size++)%capacity]=entry
    },
    shift,
    expire(now){
      if(!Number.isFinite(now))throw RangeError('time')
      let write=0
      for(let i=0;i<size;i++){
        const e=at(i)
        if(e.end>now)slots[(first+write++)%capacity]=e
      }
      while(size>write)slots[(first+--size)%capacity]=undefined
    },
    visit(fn){for(let i=0;i<size;i++){const e=at(i);fn(e.value,e.time)}},
    clear(){first=size=slots.length=0}
  }
}

export function createEffectPlayer(renderers,{capacity=128}={}) {
  if(!Number.isSafeInteger(capacity)||capacity<1)throw new RangeError('capacity')
  const adapters=new Map(Object.entries(renderers))
  const definitions=new WeakMap(),live=new Map()
  let dropped=0
  function compile(asset){
    fields(asset,['version','tracks'])
    if(asset.version!==1||!Array.isArray(asset.tracks)||!asset.tracks.length||asset.tracks.length>64)
      throw new RangeError('version or tracks')
    const phases=new Map(),names=new Set()
    for(const track of asset.tracks){
      fields(track,['name','phase','renderer','settings','at','duration','offset','enabled'])
      const {name,phase,renderer,at=0,duration,offset=[0,0,0],enabled=true}=track
      if(names.has(id(name)))throw new Error('duplicate track '+name)
      names.add(name)
      const adapter=adapters.get(id(renderer))
      if(!adapter||typeof adapter.compile!=='function'||typeof adapter.spawn!=='function')
        throw new TypeError('renderer '+renderer)
      if(!Number.isFinite(at)||at<0||typeof enabled!=='boolean'||
         (duration!==undefined&&(!Number.isFinite(duration)||duration<=0)))
        throw new RangeError(name)
      const settings=adapter.compile(structuredClone(track.settings))
      const lane={adapter,settings,offset:point(offset),at,end:at+(duration??Infinity)}
      if(!phases.has(id(phase)))phases.set(phase,[])
      if(enabled)phases.get(phase).push(lane)
    }
    const key=Object.freeze({phases:Object.freeze([...phases.keys()])})
    definitions.set(key,phases)
    return key
  }
  function play(effect,phase,position,seed=1){
    const phases=definitions.get(effect)
    if(!phases||!Number.isSafeInteger(seed))throw new TypeError('effect or seed')
    const tracks=phases.get(id(phase))??[]
    let pos=point(position),age=0
    const lanes=tracks.map((track,index)=>({track,seed:(seed+index)>>>0,done:false}))
    function anchor(track){
      return track.offset.map((n,i)=>n+pos[i])
    }
    function advance(dt){
      age+=dt
      try{
        let pending=false
        for(const lane of lanes){
          const {track}=lane
          if(!lane.done&&age+1e-10>=track.end){
            lane.handle?.stop()
            lane.done=true
          }
          if(!lane.done&&!lane.handle&&age+1e-10>=track.at){
            lane.handle=track.adapter.spawn(track.settings,anchor(track),lane.seed)
            if(!lane.handle)lane.done=true
          }
          if(lane.handle ? lane.handle.alive : !lane.done)pending=true
        }
        if(!pending)live.delete(instance)
      }catch(error){instance.destroy();throw error}
    }
    const instance={
      get alive(){return live.has(instance)},
      move(p){
        pos=point(p)
        if(live.has(instance))for(const {track,handle,done} of lanes)
          if(!done&&handle?.alive)handle.move(anchor(track))
      },
      stop(){
        if(!live.has(instance))return
        for(const lane of lanes){
          if(!lane.done)lane.handle?.stop()
          lane.done=true
        }
        advance(0)
      },
      destroy(){
        if(!live.delete(instance))return
        for(const lane of lanes)lane.handle?.destroy()
      }
    }
    if(lanes.length){
      if(live.size>=capacity)dropped++
      else{live.set(instance,advance);advance(0)}
    }
    return instance
  }
  return {
    compile,play,
    get size(){return live.size},
    get dropped(){return dropped},
    step(dt){
      if(!Number.isFinite(dt)||dt<=0||dt>1)throw new RangeError('dt')
      for(const advance of live.values())advance(dt)
    },
    clear(){for(const instance of live.keys())instance.destroy();dropped=0}
  }
}
