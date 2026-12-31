const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
function vector(v){
  if(v?.length!==3||!Number.isFinite(v[0])||!Number.isFinite(v[1])||!Number.isFinite(v[2]))
    throw RangeError('wind vector')
}

// Horizontal wind in metres per second. Cache static exposure at fixed points.
export function createWindField({velocity,up=2,gust=0,period=5,wavelength=20,phase=0,
                                 obstacles=[],wake=8,feather=.6}){
  vector(velocity)
  if(![0,1,2].includes(up)||velocity[up]!==0||
     ![gust,period,wavelength,phase,wake,feather].every(Number.isFinite)||
     gust<0||gust>1||period<=0||wavelength<=0||wake<=0||feather<=0)
    throw RangeError('wind settings')
  const i=(up+1)%3,j=(up+2)%3,u=velocity[i],v=velocity[j]
  const speed=Math.hypot(u,v),a=speed?u/speed:1,b=speed?v/speed:0
  const boxes=obstacles.map(({min,max})=>{
    vector(min);vector(max)
    if(min.some((x,k)=>x>=max[k]))throw RangeError('wind obstacle')
    return {x:(min[i]+max[i])/2,y:(min[j]+max[j])/2,w:(max[i]-min[i])/2,
      d:(max[j]-min[j])/2,bottom:min[up],top:max[up]}
  })
  function exposure(p){
    vector(p)
    let open=1
    for(const box of boxes){
      const z=p[up],x=p[i]-box.x,y=p[j]-box.y
      if(z<box.bottom||z>box.top+feather)continue
      const height=smooth((box.top+feather-z)/feather)
      const margin=Math.min(box.w-Math.abs(x),box.d-Math.abs(y))
      const room=smooth((margin+feather)/(2*feather))
      if(room===1&&height===1)return 0
      // Upwind ray vs expanded footprint. Smooth glancing hits and wake recovery.
      const w=box.w+feather*.5,d=box.d+feather*.5
      const near=Math.max(0,a?x/a-w/Math.abs(a):-Infinity,b?y/b-d/Math.abs(b):-Infinity)
      const far=Math.min(a?x/a+w/Math.abs(a):Infinity,b?y/b+d/Math.abs(b):Infinity)
      const side=box.w*Math.abs(b)+box.d*Math.abs(a)-Math.abs(x*b-y*a)
      const shade=.84*smooth((far-near)/feather)*smooth((side+feather*.5)/feather)*(1-smooth(near/wake))
      open=Math.min(open,1-height*Math.max(room,shade))
    }
    return open
  }
  function sample(time,p,out=[0,0,0],open=exposure(p)){
    vector(p)
    if(!Number.isFinite(time)||!Number.isFinite(open)||open<0||open>1||out.length!==3)
      throw RangeError('wind sample')
    const t=phase+2*Math.PI*(time/period-(a*p[i]+b*p[j])/wavelength)
    const gain=open*(1+gust*(.68*Math.sin(t)+.32*Math.sin(2.31*t+.47)))
    out[i]=u*gain;out[j]=v*gain;out[up]=0
    return out
  }
  return {exposure,sample}
}
