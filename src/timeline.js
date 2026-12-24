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
