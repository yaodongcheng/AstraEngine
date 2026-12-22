// Bake source-view colour and the hidden cheek onto a common UV island.
// Mixing colours instead of coordinates avoids crossing unrelated image regions.
export function portraitSurface(face) {
  const {image}=face.material.map
  const tex=face.geometry.getAttribute('uv')
  const spec=face.userData.faceProjection
  if(!spec)return {image,tex}
  const {layout,opposite,weights}=spec
  const canvas=document.createElement('canvas')
  const w=canvas.width=image.width, h=canvas.height=image.height
  const context=canvas.getContext('2d')
  context.drawImage(image,0,0)
  const src=context.getImageData(0,0,w,h).data
  const pixels=src.slice()
  // Compensate for the two filter passes (reprojection then GPU sampling).
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)for(let c=0;c<3;c++){
    const k=4*(y*w+x)+c
    const surround=(src[k-4]+src[k+4]+src[k-w*4]+src[k+w*4])*.25
    pixels[k]+=Math.max(-25,Math.min(25,(src[k]-surround)*.82))
  }
  const size=640
  canvas.width=canvas.height=size
  const output=context.createImageData(size,size), dst=output.data
  const coords=layout.map(([u,v])=>[u*size-.5,v*size-.5])
  const source=layout.map((_,i)=>[tex.getX(i)*w-.5,tex.getY(i)*h-.5])
  const tap=new Float64Array(8)
  function kernel(t,i){
    // Cubic convolution preserves small features such as eyelid edges.
    const s=1-t
    tap[i]=-.75*t*s*s
    tap[i+1]=1-2.25*t*t+1.25*t*t*t
    tap[i+2]=1-2.25*s*s+1.25*s*s*s
    tap[i+3]=-.75*s*t*t
  }
  function sample(a,b,c,u,v,r,offset,mix) {
    const x=a[0]*u+b[0]*v+c[0]*r, y=a[1]*u+b[1]*v+c[1]*r
    const ix=Math.floor(x), iy=Math.floor(y)
    kernel(x-ix,0)
    kernel(y-iy,4)
    let red=0,green=0,blue=0
    for(let j=0;j<4;j++){
      const row=Math.min(h-1,Math.max(0,iy+j-1))*w
      for(let i=0;i<4;i++){
        const k=(row+Math.min(w-1,Math.max(0,ix+i-1)))*4
        const f=tap[i]*tap[4+j]
        red+=f*pixels[k]
        green+=f*pixels[k+1]
        blue+=f*pixels[k+2]
      }
    }
    dst[offset]=dst[offset]*(1-mix)+red*mix
    dst[offset+1]=dst[offset+1]*(1-mix)+green*mix
    dst[offset+2]=dst[offset+2]*(1-mix)+blue*mix
  }
  const order=face.geometry.index.array
  for(let i=0;i<order.length;i+=3){
    const a=order[i],b=order[i+1],c=order[i+2]
    const [ax,ay]=coords[a],[bx,by]=coords[b],[cx,cy]=coords[c]
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if(Math.abs(det)<1e-8)continue
    const xmax=Math.ceil(Math.max(ax,bx,cx)),ymax=Math.ceil(Math.max(ay,by,cy))
    for(let y=Math.floor(Math.min(ay,by,cy));y<=ymax;y++){
      for(let x=Math.floor(Math.min(ax,bx,cx));x<=xmax;x++){
        const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det
        const v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det
        const r=1-u-v
        if(Math.min(u,v,r)<-1e-6)continue
        const offset=4*(y*size+x)
        const alpha=u*weights[a]+v*weights[b]+r*weights[c]
        if(alpha<1)sample(source[a],source[b],source[c],u,v,r,offset,1)
        if(alpha>0)sample(source[opposite[a]],source[opposite[b]],source[opposite[c]],u,v,r,offset,alpha)
        dst[offset+3]=255
      }
    }
  }
  // Extend the island so bilinear filtering at the jaw cannot pull in black.
  for(let pass=0;pass<5;pass++){
    for(let i=4*size;i<dst.length-4*size;i+=4){
      if(dst[i+3])continue
      for(const j of [i-4,i+4,i-size*4,i+size*4]){
        if(dst[j+3]!==255-pass)continue
        dst[i]=dst[j];dst[i+1]=dst[j+1];dst[i+2]=dst[j+2];dst[i+3]=254-pass
        break
      }
    }
  }
  context.putImageData(output,0,0)
  return {image:canvas,tex:{getX:i=>layout[i][0],getY:i=>layout[i][1]}}
}
