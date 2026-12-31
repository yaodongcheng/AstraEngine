// Split texture corners at a sagittal seam for the renderer only. No change
// to triangle count, winding, material, positions or deformation controls.
export function splitScalp(vertices,indices) {
 const count=vertices.length/12
 const duplicate=new Map(), extra=[]
 const faces=indices.slice()
 for(let j=0;j<indices.length;j+=3){
  const a=indices[j]*12,b=indices[j+1]*12,c=indices[j+2]*12
  if(Math.min(vertices[a+2],vertices[b+2],vertices[c+2])<1.61)continue
  const lo=Math.min(vertices[a+6],vertices[b+6],vertices[c+6])
  const hi=Math.max(vertices[a+6],vertices[b+6],vertices[c+6])
  if(lo>.46||hi<.54||hi-lo<.14)continue
  const positive=vertices[a]+vertices[b]+vertices[c]>0
  for(let k=j;k<j+3;k++){
   const index=indices[k],s=index*12
   if(Math.abs(vertices[s])>.005||(vertices[s+6]<.5)===positive)continue
   if(!duplicate.has(index)){
    duplicate.set(index,count+duplicate.size)
    const copy=vertices.slice(s,s+12)
    copy[6]=1-copy[6]
    extra.push(...copy)
   }
   faces[k]=duplicate.get(index)
  }
 }
 const result=new Float32Array(vertices.length+extra.length)
 result.set(vertices)
 result.set(extra,vertices.length)
 return [result,faces]
}
