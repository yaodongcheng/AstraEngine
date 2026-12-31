// Small, bounded identity controls. Never read a challenge coefficient when sampling.
export const controls = ['面宽','颧骨','下颌','下巴长','下巴深','鼻高','鼻宽','眉弓','额头','面颊']
export function sample(seed){
 if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw RangeError('uint32 seed')
 function next(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 }
 return controls.map(()=>Math.round((next()+next()-1)*95))
}
export function sculpt(rows,shape,values){
 if(values.length!==controls.length||!values.every(x=>Number.isFinite(x)&&Math.abs(x)<=100))
  throw RangeError('Invalid face controls')
 const a=values.map(x=>x*.01)
 const v=rows.slice()
 for(let i=0;i<v.length;i+=12){
  const x=v[i]*1000,y=v[i+1]*1000,z=(v[i+2]-shape[2])*1000
  const u=Math.abs(x),l=(shape[3]-shape[2])*1000
  const bell=(X,Y,Z,r,h,b)=>Math.exp(-.5*(((u-X)/r)**2+((y-Y)/h)**2+((z-Z)/b)**2))
  const chin=bell(0,103,l-32,26,28,16)
  const nose=bell(0,shape[1]*1000+31,l*.56,11,17,15)
  const cheek=bell(47,93,-26,19,30,20)
  const side=Math.tanh(x/12)
  v[i]+=.001*side*(6*a[0]*bell(66,49,-15,31,59,64)+4*a[1]*cheek+
   6*a[2]*bell(53,57,l,22,41,24)+2.6*a[6]*nose)
  v[i+1]+=.001*(4*a[4]*chin+4*a[5]*nose+3*a[7]*bell(30,116,22,24,27,11)+
   5*a[8]*bell(0,108,56,50,30,27)+4*a[9]*bell(42,95,-50,16,28,22))
  v[i+2]-=.005*a[3]*chin
 }
 return v
}
