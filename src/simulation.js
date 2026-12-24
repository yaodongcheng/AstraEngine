const valid=v=>Number.isFinite(v)&&v>=0
export function createFixedClock({hz,maxFrameSeconds=.25,maxSteps=256,epsilon=0}){
  if(!valid(hz)||!hz||!valid(maxFrameSeconds)||!Number.isSafeInteger(maxSteps)||maxSteps<1||
      !valid(epsilon)||epsilon>=1/hz||!Number.isFinite(1/hz))throw RangeError('clock')
  const dt=1/hz
  let remainder=0,index=0
  function stepOnce(tick){tick(dt,++index)}
  return {
    get index(){return index},
    get alpha(){return Math.max(0,remainder/dt)},
    reset(){remainder=0;index=0},
    advance(seconds,scale,tick){
      if(!valid(seconds)||!valid(scale)||!valid(seconds*scale))throw RangeError('time')
      const elapsed=Math.min(seconds,maxFrameSeconds)
      let droppedSeconds=(seconds-elapsed)*scale,steps=0
      remainder+=elapsed*scale
      while(remainder+epsilon>=dt&&steps<maxSteps){
        remainder-=dt
        stepOnce(tick)
        steps++
      }
      if(remainder+epsilon>=dt){
        const discard=Math.floor((remainder+epsilon)/dt)*dt
        droppedSeconds+=discard
        remainder-=discard
      }
      return {steps,alpha:Math.max(0,remainder/dt),droppedSeconds}
    },
    stepOnce
  }
}

// Reproducible, non-cryptographic stream. One instance per independent consumer.
export function createRandom(seed){
  function reset(value){
    if(!Number.isSafeInteger(value))throw RangeError('seed')
    seed=value>>>0
  }
  reset(seed)
  function next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  return {next,reset,get state(){return seed}}
}

// Record after the host resolves events. Never forward a pooled payload by reference.
export function createEventTrace(capacity=256){
  if(!Number.isSafeInteger(capacity)||capacity<1)throw RangeError('capacity')
  const ring=[]
  let seq=0
  return {
    record(tick,kind,data){
      if(!Number.isSafeInteger(tick)||tick<0||typeof kind!=='string')throw RangeError('event')
      const copy=structuredClone(data)
      ring[seq%capacity]={tick,kind,data:copy,seq:seq++}
    },
    snapshot(){
      const start=seq-ring.length
      return structuredClone(ring.map((_,i)=>ring[(start+i)%capacity]))
    },
    clear(){seq=ring.length=0}
  }
}
