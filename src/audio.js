// Coordinates are in the caller's orthonormal frame. Pan along the listener's
// right vector, with a low-pass for distance and partial occlusion.
export function spatialMix(position, listener, right, range, obstruction = 0) {
  if (!(range > 0)) throw new RangeError('Positive range required')
  const x = position[0]-listener[0], y = position[1]-listener[1], z = position[2]-listener[2]
  const d = Math.hypot(x,y,z), t = Math.min(1,d/range)
  const cover = Math.max(0,Math.min(1,obstruction))
  return {
    pan: Math.max(-1,Math.min(1,(x*right[0]+y*right[1]+z*right[2])/Math.max(1,d))),
    gain: (1-t*t)**2 * (1-.7*cover) / (1+.12*d),
    cutoff: 800+18500*(1-t)**2*(1-.95*cover)
  }
}

export function createAudioMixer(context, {capacity=24, random=Math.random, impulse=null}={}) {
  if (!Number.isInteger(capacity)||capacity<1) throw new RangeError('Invalid capacity')
  const c=context, groups=new Map(), bank=new Map(), pool=[]
  const output=c.createDynamicsCompressor(), room=c.createGain()
  output.connect(c.destination)
  const reverb=impulse && c.createConvolver()
  if(reverb){
    reverb.buffer=impulse
    room.connect(reverb).connect(output)
  }
  room.gain.value=0
  let listener=[0,0,0], right=[1,0,0], disposed=false, dropped=0, played=0
  function bus(name){
    if(!groups.has(name)){
      const node=c.createGain()
      node.connect(output)
      if(reverb)node.connect(room)
      groups.set(name,node)
    }
    return groups.get(name)
  }
  function slot(){
    const gain=c.createGain(), pan=c.createStereoPanner(), filter=c.createBiquadFilter()
    filter.type='lowpass'
    filter.connect(pan).connect(gain)
    const voice={gain,pan,filter,source:null}
    pool.push(voice)
    return voice
  }
  function refresh(v,initial=false){
    const mix=spatialMix(v.position,listener,right,v.range,v.obstruction)
    const param=(p,value)=>{
      if(initial){p.cancelScheduledValues(c.currentTime);p.value=value}
      else p.setTargetAtTime(value,c.currentTime,.018)
    }
    param(v.gain.gain,v.volume*mix.gain)
    param(v.pan.pan,mix.pan)
    param(v.filter.frequency,Math.min(.48*c.sampleRate,mix.cutoff))
    v.score=v.priority+mix.gain*.95
  }
  function stop(v){
    if(v.source){
      v.source.onended=null
      v.source.stop()
      v.source.disconnect()
      v.source=null
    }
    v.gain.disconnect()
  }
  function clear(){for(const v of pool)stop(v)}
  return {
    register(id,buffers){
      if(disposed||!buffers.length||!buffers.every(Boolean)) throw new Error('Invalid sound bank')
      bank.set(id,{buffers:[...buffers],last:-1})
    },
    volume(group,value){if(!disposed)bus(group).gain.setTargetAtTime(value,c.currentTime,.015)},
    ambience(value){if(!disposed)room.gain.setTargetAtTime(value,c.currentTime,.08)},
    listen(position,rightAxis){
      listener=position
      right=rightAxis
      for(const v of pool)if(v.source)refresh(v)
    },
    play(id,{position=listener,group='main',range=32,priority=0,volume=1,
      pitch=1,variation=.05,obstruction=0,limit=capacity}={}){
      const sound=bank.get(id)
      if(!sound||disposed||c.state!=='running')return false
      const mix=spatialMix(position,listener,right,range,obstruction)
      const reject=()=>{dropped++;return false}
      if(mix.gain<.008||limit<=0)return reject()
      const active=pool.filter(v=>v.source&&v.group===group)
      let v
      if(active.length<limit)v=pool.find(v=>!v.source)??(pool.length<capacity?slot():null)
      if(!v){
        const choices=active.length>=limit?active:pool
        v=choices.reduce((a,b)=>a.score<=b.score?a:b)
        if(v.score>priority+mix.gain*.95)return reject()
        stop(v)
      }
      const count=sound.buffers.length
      const skip=count>1&&sound.last>=0
      let i=Math.floor(random()*(count-Number(skip)))
      if(skip&&i>=sound.last)i++
      sound.last=i
      // AudioBufferSourceNode is single-use. The expensive processing chain is pooled.
      const source=c.createBufferSource()
      source.buffer=sound.buffers[i]
      source.playbackRate.value=Math.max(.1,pitch*(1+variation*(2*random()-1)))
      Object.assign(v,{position:[...position],group,range,priority,obstruction,source,
        volume:volume*(1-variation*random())})
      refresh(v,true)
      source.connect(v.filter)
      v.gain.connect(bus(group))
      source.onended=()=>{
        if(v.source===source){source.disconnect();v.gain.disconnect();v.source=null}
      }
      source.start()
      played++
      return true
    },
    get stats(){return {played,dropped,active:pool.filter(v=>v.source).length,allocated:pool.length}},
    unlock(){if(!disposed)return c.resume()},
    pause(){if(!disposed)return c.suspend()},
    clear,
    dispose(){
      if(disposed)return
      disposed=true
      clear()
      for(const v of pool){v.filter.disconnect();v.pan.disconnect()}
      for(const group of groups.values())group.disconnect()
      room.disconnect()
      reverb?.disconnect()
      output.disconnect()
      pool.length=0
      bank.clear()
      groups.clear()
    }
  }
}

// The caller owns both HTMLMediaElements, URLs and the user gesture.
// A superseded play() promise must never change the current track's UI.
export function createMediaPair(music, speech, {level=1, duck=.4}={}) {
  if (!music || !speech || music===speech ||
      ![level,duck].every(x=>Number.isFinite(x)&&x>=0&&x<=1) || duck>level)
    throw new RangeError('Expected two media players and 0 <= duck <= level <= 1')
  let background=null, generation=0, line=0, disposed=false
  music.volume=level
  music.loop=true
  const restore=()=>{if(speech.ended || speech.paused || speech.error)music.volume=level}
  const lower=()=>{if(!speech.paused&&!speech.ended)music.volume=duck}
  const events={playing:lower,ended:restore,pause:restore,error:restore}
  for(const [event,fn] of Object.entries(events))speech.addEventListener(event,fn)
  async function start(player,valid){
    try {
      await player.play()
      return valid()?'playing':'superseded'
    } catch(error) {
      if(!valid() || error.name==='AbortError')return 'superseded'
      if(error.name==='NotAllowedError')return 'blocked'
      throw error
    }
  }
  function stopSpeech(){
    if(disposed)return
    line++
    speech.pause()
    speech.removeAttribute('src')
    speech.load()
    music.volume=level
  }
  return {
    async score(url=background){
      if(disposed||!url)throw new Error('No active media source')
      const id=++generation
      if(url!==background){music.src=url;background=url}
      if(music.muted)return 'muted'
      if(!music.paused&&music.readyState>=2)return 'playing'
      return start(music,()=>id===generation)
    },
    async speak(url){
      if(disposed||!url)throw new Error('No speech source')
      stopSpeech()
      const id=line
      speech.src=url
      return start(speech,()=>id===line)
    },
    stopSpeech,
    dispose(){
      if(disposed)return
      stopSpeech()
      disposed=true
      generation++
      music.pause()
      for(const [event,fn] of Object.entries(events))speech.removeEventListener(event,fn)
    }
  }
}
