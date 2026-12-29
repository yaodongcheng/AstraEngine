// One 16 metre window in world coordinates. The ambient occlusion field
// follows the actual mesh samples, including overlaps across page edges.
export function printBed(send){
 const pixels=new Uint8Array(256*256*4),slots=Array(16)
 return function update(pages,eye){
   const u=Math.round(eye[0]/4),v=Math.round(eye[1]/4)
   let count=0
   for(let y=v-2;y<v+2;y++)for(let x=u-2;x<u+2;x++){
     const tile=pages.get(x+y*4096),k=(x&3)+4*(y&3)
     if(slots[k]===tile)continue
     slots[k]=tile
     pixels.fill(0)
     if(tile)for(let b=y-1;b<=y+1;b++)for(let a=x-1;a<=x+1;a++){
       const src=pages.get(a+b*4096)?.marks
       if(!src)continue
       for(let i=0;i<src.length;i+=4){
         const X=64*(src[i]-4*x)-.5,Y=64*(src[i+1]-4*y)-.5
         const R=src[i+2]*64,alpha=src[i+3]
         if(X< -R||Y< -R||X>255+R||Y>255+R)continue
         for(let l=Math.max(0,Math.ceil(Y-R));l<=Math.min(255,Y+R);l++){
           for(let j=Math.max(0,Math.ceil(X-R));j<=Math.min(255,X+R);j++){
             const weight=1-((X-j)**2+(Y-l)**2)/(R*R)
             const h=4*(j+256*l)
             if(weight>0)pixels[h]=Math.max(pixels[h],Math.round(alpha*weight*weight))
           }
         }
       }
     }
     send(256*(x&3),256*(y&3),pixels);count++
   }
   return count
 }
}
