// Scalar channels over a normalized lifetime. Copy once, sample without allocations.
export function compileCurve(definition){
  if(!definition||typeof definition!=='object'||Array.isArray(definition)||
      Object.keys(definition).some(k=>k!=='keys'&&k!=='mode'))throw new TypeError('curve')
  const {keys,mode='linear'}=definition
  if(!['linear','smooth','step'].includes(mode)||!Array.isArray(keys)||keys.length<2||keys.length>64)
    throw new RangeError('curve mode or key count')
  const n=keys.length,x=new Float64Array(n),y=new Float64Array(n),slope=new Float64Array(n)
  for(let i=0;i<n;i++){
    const p=keys[i]
    if(!Array.isArray(p)||p.length!==2||!Number.isFinite(p[0])||!Number.isFinite(p[1])||
       (i===0?p[0]!==0:p[0]-x[i-1]<1e-7)||p[0]>1||Math.abs(p[1])>1e12)
      throw new RangeError('curve key '+i)
    x[i]=p[0];y[i]=p[1]
  }
  if(x[n-1]!==1)throw new RangeError('curve endpoint')
  if(mode==='smooth'){
    // Monotone cubic Hermite interpolation. Zero tangent at extrema and flat spans.
    slope[0]=(y[1]-y[0])/x[1]
    slope[n-1]=(y[n-1]-y[n-2])/(1-x[n-2])
    for(let i=1;i<n-1;i++){
      const h=x[i]-x[i-1],k=x[i+1]-x[i]
      const left=(y[i]-y[i-1])/h,right=(y[i+1]-y[i])/k
      if(left*right>0)slope[i]=3*(h+k)/((2*k+h)/left+(k+2*h)/right)
    }
  }
  return function sample(time){
    if(!Number.isFinite(time))throw new TypeError('curve time')
    if(time<=0)return y[0]
    if(time>=1)return y[n-1]
    let i=0,j=n-1
    while(j-i>1){
      const mid=(i+j)>>1
      if(time<x[mid])j=mid
      else i=mid
    }
    if(mode==='step'||time===x[i])return y[i]
    const span=x[j]-x[i],u=(time-x[i])/span
    if(mode==='linear')return y[i]+(y[j]-y[i])*u
    const v=1-u
    return y[i]*v*v*(1+2*u)+y[j]*u*u*(1+2*v)+span*u*v*(slope[i]*v-slope[j]*u)
  }
}
