// 36 unique vertices on the authored head border plus the repeated first one.
// Transfer the actual profile, blend-shape and jaw displacement across the UV split.
export function bindNeck(vertices,start){
 const at=j=>(start+j)*18,anchors=[]
 for(let j=0;j<=36;j++){
  const base=at(468+j)
  let id=-1,best=Infinity
  for(let k=0;k<468;k++){
   const q=at(k)
   const error=Math.hypot(vertices[base]-vertices[q],vertices[base+1]-vertices[q+1],vertices[base+2]-vertices[q+2])
   if(error<best){best=error;id=k}
  }
  if(best>.0001)throw Error('Open portrait boundary '+j+' '+best)
  anchors.push(id)
  for(let ring=0;ring<9;ring++){
   const k=at(468+j+ring*37),a=at(id)
   if(vertices[k+8]!==20)throw Error('Unexpected neck material')
   vertices[k+6]=id
   vertices[k+7]=ring
   if(!ring){
    for(let i=0;i<6;i++)vertices[k+i]=vertices[a+i]
    for(let i=9;i<18;i++)vertices[k+i]=vertices[a+i]
   }else{
    // The old baked brown neck tint already included a chin shadow.
    // Preserve gentle occlusion once using the live cheek colour.
    const tone=[1,.96,.925,.85,.79,.765,.77,.78,.8][ring]
    for(let m=0;m<3;m++){
     const w=ring<4?1-ring*.25:0
     vertices[k+12+m]=tone*(1+w*(vertices[a+12+m]-1))
    }
   }
  }
 }
 if(new Set(anchors).size!==36||anchors[36]!==anchors[0])throw Error('Incomplete loop')
 return anchors
}
