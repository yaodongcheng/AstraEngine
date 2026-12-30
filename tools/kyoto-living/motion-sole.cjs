// Paired sole measurements from the exact same browser roots replayed
// on a level floor. Does not replace the browser's terrain observations.
const assert=require('node:assert/strict')
const {groups}=require('./motion-bed.cjs')
const {load,project,stats,archived,visible}=require('./motion-stride.cjs')
const {livingRig}=require('./motion.js')
const {sin,cos,sqrt,min,max}=Math
const soles=groups.filter(({group,v,start,end,stride})=>{
 if(group!=='footL'&&group!=='footR')return false
 for(let i=start;i<end;i+=stride)if(v[i+2]===0)return true
 return false
})
const count=soles.reduce((n,p)=>n+(p.end-p.start)/p.stride,0)
assert.equal(count,2146)
function measure(rows,make,focus=false){
 const cache=new Map(),samples=[],stays=[],peaks=[],turn=[],steps=[],all=[],slots=[]
 let widest=0,where=null,pairs=0,contact=0,missing=0,deep=0
 project(rows,make,(f,a,m)=>{
  if(!visible(f)||focus&&!f.focus)return
  const c=cos(a.angle),d=sin(a.angle)
  let prior=cache.get(f.uid)
  if(!prior){prior={pts:new Float64Array(count*3)};cache.set(f.uid,prior)}
  const consecutive=prior.frame===f.frame-1&&prior.t<f.t&&f.t-prior.t<=.075
  if(consecutive)pairs++
  const last=prior.pts
  let j=0,low=Infinity,best=Infinity
  for(const {group,v,start,end,stride} of soles){
   let square=0,peak=0,n=0
   for(let i=start;i<end;i+=stride,j+=3){
    const k=v[i+9]*16,l=v[i+10]*16,w=v[i+11],q=1-w
    const x=v[i],y=v[i+1],z=v[i+2]
    const zz=a.height*1000*(q*(x*m[k+2]+y*m[k+6]+z*m[k+10]+m[k+14])+w*(x*m[l+2]+y*m[l+6]+z*m[l+10]+m[l+14]))
    low=min(low,zz)
    if(zz<=8){
     const xx=a.width*(q*(x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12])+w*(x*m[l]+y*m[l+4]+z*m[l+8]+m[l+12]))
     const yy=a.width*(q*(x*m[k+1]+y*m[k+5]+z*m[k+9]+m[k+13])+w*(x*m[l+1]+y*m[l+5]+z*m[l+9]+m[l+13]))
     const u=(a.x+xx*d+yy*c)*1000,r=(a.y-xx*c+yy*d)*1000
     if(consecutive&&last[j+2]<=8){
      const dist=(u-last[j])**2+(r-last[j+1])**2
      n++;square+=dist;peak=max(peak,dist)
     }
     last[j]=u;last[j+1]=r
    }
    last[j+2]=zz
   }
   if(!n)continue
   const movement=sqrt(square/n)
   contact+=n
   samples.push(movement);peaks.push(sqrt(peak))
   best=min(best,movement)
   if(movement>widest){widest=movement;where=[f.uid,f.frame,group,n]}
   if(Math.abs(f.rate)>1.4)turn.push(movement)
   if(f.speed>.7&&Math.abs(f.rate)<.2)stays.push(movement)
   if(n>=128)slots.push(movement)
  }
  if(best<Infinity)steps.push(best)
  else if(consecutive)missing++
  all.push(low)
  deep=min(deep,low)
  prior.frame=f.frame
  prior.t=f.t
 })
 return {pairs,contact,missing,deepestMm:+deep.toFixed(4),clearanceMm:stats(all),
  nearSoleRmsMm:stats(samples),nearSolePeakMm:stats(peaks),contact128RmsMm:stats(slots),
  walkRmsMm:stats(stays),turnRmsMm:stats(turn),smallerRmsMm:stats(steps),where}
}
if(require.main===module){
 const file=process.argv[2]||'r10',focus=process.argv.includes('--focus')
 const rows=load(file)
 const r16=measure(rows,archived(),focus),current=measure(rows,livingRig,focus)
 console.log(JSON.stringify({file,focus,count,
  definition:'Visible contacted LOD0 adjacent frames <=75ms on flat ground. All identical N sole vertices <=8 mm on both frames. Per-foot RMS, peak and denser contact subset; no interpolation. Missing counts pairs with no such vertices.',
  r16,current},null,2))
}
module.exports={measure}
