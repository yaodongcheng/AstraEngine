function nonnegative(value) {
  if(!Number.isFinite(value) || value<0) throw RangeError('Expected finite nonnegative value')
  return value
}

// Depths per horizontal area. Ice is water-equivalent. The caller supplies rates
// in depth units per second, e.g. from air temperature, wind and exposure.
export function createSurfaceCycle({snowRatio,waterCap,snowCap,iceCap,snowInsulation=0,iceInsulation=0}) {
  for(const n of [snowRatio,waterCap,snowCap,iceCap,snowInsulation,iceInsulation]) nonnegative(n)
  if(!snowRatio) throw RangeError('Snow ratio')
  return function advance(state,seconds,{rain=0,snowfall=0,melt=0,thaw=0,freeze=0,dry=0}={}){
    let {water,snow,ice}=state
    for(const n of [water,snow,ice,seconds,rain,snowfall,melt,thaw,freeze,dry]) nonnegative(n)
    if(water>waterCap || snow>snowCap || ice>iceCap || seconds>60) throw RangeError('Surface bounds')
    const steps=Math.ceil(seconds*30)
    let runoff=0
    for(let i=0;i<steps;i++){
      const dt=Math.min(1/30,seconds-i/30)
      snow+=snowfall*dt
      water+=rain*dt
      const melted=Math.min(snow,melt*dt)
      snow-=melted
      water+=melted/snowRatio
      const thawed=Math.min(ice,thaw*dt)
      const frozen=Math.min(water,iceCap-ice,freeze*dt/(1+snowInsulation*snow+iceInsulation*ice))
      water=Math.max(0,water+(thawed-frozen)-dry*dt)
      ice=Math.min(iceCap,Math.max(0,ice+(frozen-thawed)))
      runoff+=Math.max(0,water-waterCap)+Math.max(0,snow-snowCap)/snowRatio
      water=Math.min(waterCap,water)
      snow=Math.min(snowCap,snow)
    }
    nonnegative(runoff)
    state.water=water
    state.snow=snow
    state.ice=ice
    return runoff
  }
}

// Periodic nine-point wave stencil. Output is interleaved RG8 with neutral 128.
// No graphics context or texture unit ownership. Reuse one field across puddles.
export function createRainSlopes({size=256,seed=1,impacts=3.2,gain=1720}={}) {
  if(!Number.isInteger(size) || size<16 || size>1024 || (size & (size-1)) ||
     !Number.isSafeInteger(seed) || nonnegative(impacts)>1024) throw RangeError('Rain grid')
  nonnegative(gain)
  const mask=size-1,length=size*size
  const slopes=new Uint8Array(2*length).fill(128)
  let a=new Float32Array(length), b=a.slice(), time=0, dryTicks=180
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  function impact(){
    const x=random()*size,y=random()*size,r=.66+random()*.65,amp=.024+.143*random()**3
    for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
      const u=Math.floor(x)+i,v=Math.floor(y)+j
      const d=((u-x)**2+(v-y)**2)/(2*r*r)
      a[(u&mask)+size*(v&mask)]+=amp*(d-1)*Math.exp(-d)
    }
  }
  function advance(rain){
    const count=Math.floor(random()+rain*impacts)
    for(let i=0;i<count;i++) impact()
    for(let j=0;j<length;j+=size){
      const up=(j-size)&(length-1),down=(j+size)&(length-1)
      for(let i=0;i<size;i++){
        const h=a[j+i],l=(i-1)&mask,r=(i+1)&mask
        const sides=a[j+l]+a[j+r]+a[up+i]+a[down+i]
        const corners=a[up+l]+a[up+r]+a[down+l]+a[down+r]
        b[j+i]=h+.957*(h-b[j+i])+.054*(4*sides+corners-20*h)
      }
    }
    const tmp=a;a=b;b=tmp
  }
  function step(seconds,rain){
    if(nonnegative(rain)>1) throw RangeError('Rain intensity')
    if(!nonnegative(seconds) || (!rain && dryTicks===180)) return false
    time+=Math.min(seconds,.065)*90
    if(time<1) return false
    while(time>=1){
      time--
      dryTicks=rain?0:dryTicks+1
      if(dryTicks===180){
        a.fill(0); b.fill(0); slopes.fill(128); time=0
        return true
      }
      advance(rain)
    }
    for(let j=0;j<length;j+=size)for(let i=0;i<size;i++){
      const k=j+i
      const x=a[j+((i-1)&mask)]-a[j+((i+1)&mask)]
      const y=a[(k-size)&(length-1)]-a[(k+size)&(length-1)]
      slopes[2*k]=Math.min(255,Math.max(0,Math.round(128+gain*x)))
      slopes[2*k+1]=Math.min(255,Math.max(0,Math.round(128+gain*y)))
    }
    return true
  }
  return {size,slopes,step}
}
