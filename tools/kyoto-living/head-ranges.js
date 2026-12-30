// Skip only a contiguous prefix made entirely of triangles clipped in the
// original shader. Keep the element buffer and stride. A draw starting
// mid-buffer must not rely on a global gl_VertexID for facial atlas rows.
// Part 16 already replaces the imported UV with a per-face texture lookup.
// Reuse U for that lookup index after eyes, jaw and neck have been fitted.
export function bindFaceRows(v,base){
 if(!Number.isInteger(base)||base<0||v.length%18||v.length<(base+468)*18)throw Error('Head atlas layout')
 let n=0
 for(let k=8;k<v.length;k+=18)if(v[k]===16){
  const row=(k-8)/18-base
  if(row<0||row>=468)throw Error('Invalid head atlas index '+row)
  v[k-2]=row
  n++
 }
 if(n!==468)throw Error('Missing head atlas rows '+n)
 return n
}

export function hiddenHeadOffsets(v,e,stride=18){
 if(!(e instanceof Uint32Array)||e.length%3||stride<9)throw Error('Head index layout')
 const offsets=[0,0,0,0]
 if(e.length){
  let bits=0
  for(let i=0;i<e.length;i+=3){
   for(let j=i;j<i+3;j++){
    const part=v[e[j]*stride+8]
    if(part===10||part===11||part===12)bits|=1
    else if(part===13)bits|=2
    else return offsets
   }
   if(bits===1)offsets[1]=i+3
   else if(bits===2)offsets[2]=i+3
   offsets[3]=i+3
  }
 }
 return offsets
}
