// Times can be seconds or source samples, provided every argument uses the same unit.
const valid=t=>Number.isFinite(t)&&t>=0
export function crossed(from,to,at,entering=false){
  return (from<at||entering&&from===at)&&at<=to
}
export function overlapsWindow(from,to,on,off){
  return on<off&&to>=on&&from<off&&to>=from
}
export function compileTrack({duration,markers=[],windows=[]}){
  if(!valid(duration)||!duration)throw RangeError('duration')
  const points=markers.map(({id,at})=>{
    if(!valid(at)||at>duration)throw RangeError('marker')
    return {id,at}
  }).sort((a,b)=>a.at-b.at)
  const spans=windows.map(({id,on,off})=>{
    if(!valid(on)||!valid(off)||on>=off||off>duration)throw RangeError('window')
    return {id,on,off}
  })
  return {
    visit({from,to,cycles=0,entering=false},marker,window){
      if(!valid(from)||from>duration||!valid(to)||to>duration||!Number.isInteger(cycles)||
          cycles<0||cycles>10000||(!cycles&&to<from))throw RangeError('range')
      for(let i=0;i<=cycles;i++){
        const a=i?0:from,b=i===cycles?to:duration
        if(marker)for(const m of points)if(crossed(a,b,m.at,i>0||entering))marker(m.id,m.at,i)
        if(window)for(const w of spans)if(overlapsWindow(a,b,w.on,w.off))
          window(w.id,Math.max(a,w.on),Math.min(b,w.off),b>=w.on&&b<w.off,i)
      }
    }
  }
}

// One cursor per actor and channel. The same compiled track may be shared.
// Suppress stale markers after seeks or long suspensions, re-anchor immediately.
export function createTrackCursor({maxCycles=2}={}){
  if(!Number.isInteger(maxCycles)||maxCycles<0||maxCycles>10000)throw RangeError('Cycle budget')
  let last=null
  function reset(){last=null}
  function step(track,source,{duration,serial=0,start=0,loop=false,absolute=false},marker,window){
    if(!valid(duration)||!duration||!Number.isFinite(source)||!valid(start)||loop&&source<0)
      throw RangeError('Track sample')
    const to=loop?source%duration:Math.min(duration,Math.max(0,source))
    const entering=last?.track!==track||last.serial!==serial||last.loop!==loop||last.absolute!==absolute
    const from=entering?(loop?to:Math.min(start,to)):last.to
    const cycles=entering||!loop?0:absolute?Math.floor(source/duration)-Math.floor(last.source/duration):Number(to<from)
    last={track,serial,to,source,loop,absolute}
    if(cycles<0||cycles>maxCycles||(!cycles&&to<from))return false
    track.visit({from,to,cycles,entering},marker,window)
    return true
  }
  return {step,reset}
}
