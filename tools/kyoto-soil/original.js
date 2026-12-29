// Independent reference, all four original 1K inputs per material.
async function unpackSoil(urls){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const [a,b,arm,h]=await Promise.all(urls.map(async src=>{
   const im=new Image();im.src='data:image/jpeg;base64,'+src;await im.decode()
   ctx.drawImage(im,0,0);return ctx.getImageData(0,0,1024,1024).data
 }))
 for(let k=0;k<a.length;k+=4){a[k+3]=arm[k];b[k+2]=h[k];b[k+3]=arm[k+1]}
 return [new Uint8Array(a.buffer),new Uint8Array(b.buffer)]
}
