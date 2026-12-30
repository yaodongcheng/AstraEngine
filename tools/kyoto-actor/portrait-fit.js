// Authoring adjustments for the single workwear portrait. Distances are metres.
// The same fit runs on full and repacked inputs before they enter the shared VAO.
export function fitPortrait(stream,index,start){
 const {min,max,sin,cos,PI,abs,exp,pow}=Math
 const unit=x=>max(0,min(1,x))
 const smooth=x=>{const q=unit(x);return q*q*(3-2*q)}
 const upper=[78,191,80,81,82,13,312,311,310,415,308]
 const lower=[78,95,88,178,87,14,317,402,318,324,308]
 const lip=new Set([...upper,...lower])
 const jaw=new Set([...lower.slice(1,-1),96,89,179,86,15,316,403,319,325])
 const row=i=>stream.subarray((start+i)*18,(start+i+1)*18)
 const edge=new Set([152,148,176,149,150,136,172,58,132,377,400,378,379,365,397,288,361])
 for(let i=0;i<stream.length/18;i++){
  const v=row(i-start),part=v[8]
  const x=abs(v[0]),y=v[1]-.035,z=v[2]-1.551
  if(part===10||part===11){
   // Keep the ear and sideburn distinct. Ease the scalp back from the helix.
   const helix=exp(-pow((y+.030)/.022,4)-pow((z-.004)/.027,4))*smooth((x-.050)/.017)
   v[0]*=1-.211*helix
   v[1]-=.004*helix
   const lighten=part===10&&v[6]<.5?1:.70
   for(let j=12;j<15;j++)v[j]*=lighten
  }
  if(part===13){
   // Shorten the beard tip just enough to clear the collar during a nod.
   v[2]+=.010*smooth((-z-.088)/.031)
   v[16]=-.0042;v[17]=-.007
  }
  if(part!==16)continue
  const landmark=i-start
  const neck=landmark>=468
  if(neck){
   const ring=Math.floor((landmark-468)/37)
   if(ring===8){
    // Continue under the V front, kept inside the collar on both sides.
    v[2]-=.056
    v[0]*=1.12
    v[1]+=.042*smooth((y+.026)/.042)
   }
   const throat=unit(-z/.095)*smooth((y+.062)/.078)
   if(ring>0){
    const pull=smooth((-z-.042)/.049)*sin(PI*min(1,ring/8))
    v[0]*=1-.092*pull
    v[1]-=.006*pull*throat
   }
   const shade=1-.15*throat
   v[8]=20
   v[6]=v[0]*1000;v[7]=(v[2]-1.551)*1000
   const relief=smooth((-z-.036)/.064)*(.026*exp(-pow((x-.027)/.012,2))+.063*exp(-pow(x/.009,2)))
   if(ring>0)v[1]+=relief*.036*throat
   for(let j=12;j<15;j++)v[j]*=shade
  }else if(edge.has(landmark)){
   const a=.82+.12*unit((z+.09)/.08)
   for(let k=12;k<15;k++)v[k]*=a
  }
  if(z>-.021)continue
  // Approximate jaw rotation about the condyles, weighted down to zero in the neck.
  const lowered=jaw.has(landmark)?1:smooth((-z-.0457)/.005)
  const open=lowered*smooth((.066-x)/.044)*smooth((y+.026)/.052)*smooth((.117+z)/.022)
  const spread=1-.72*smooth((x-.009)/.016)
  const base=smooth((-z-.054)/.019)
  const f=open*(spread*(1-base)+base)
  v[16]=-.0041*f*smooth((-z-.038)/.041)
  v[17]=-.0076*f
  if(upper.includes(landmark))v[17]=.00125*smooth((.024-x)/.017)
 }
 const extra=[],indices=[]
 const begin=stream.length/18
 for(let j=0;j<5;j++)for(let i=0;i<=10;i++){
  const top=upper[i],bottom=lower[i],a=row(top),b=row(bottom),t=j*.25
  const v=Array.from(a,(x,k)=>x*(1-t)+b[k]*t)
  const depth=.0046*sin(PI*t)*sin(PI*i/10)
  v[16]-=depth
  v[6]=top;v[7]=bottom;v[8]=19
  v[12]=t;v[13]=v[0]*1000;v[14]=i/10
  extra.push(...v)
  const n=begin+j*11+i
  if(i&&j){
   if(i>1)indices.push(n-12,n-1,n-11)
   if(i<10)indices.push(n-1,n,n-11)
  }
 }
 const merged=new Float32Array(stream.length+extra.length)
 merged.set(stream);merged.set(extra,stream.length)
 const idx=new Uint32Array(index.length+indices.length)
 let n=0,cut=0
 for(let k=0;k<index.length;k+=3){
  if(lip.has(index[k]-start)&&lip.has(index[k+1]-start)&&lip.has(index[k+2]-start)){cut++;continue}
  idx[n++]=index[k];idx[n++]=index[k+1];idx[n++]=index[k+2]
 }
 if(cut!==18)throw Error('Lip topology')
 idx.set(indices,n)
 return {vertices:merged,indices:idx.slice(0,n+indices.length),cut,added:indices.length/3}
}
