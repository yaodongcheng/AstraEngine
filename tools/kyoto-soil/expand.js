// Four native-scale surface exemplars per material. The wrap is shared by
// albedo, occlusion, normals, height and roughness, including reflections.
function unpackSoil(encoded,salt){
 const bin=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 const a=new Uint8Array(4*1024*1024),b=new Uint8Array(a.length)
 // 10x10 placement with overlapping windows on a torus.
 const cells=[]
 for(let i=0;i<100;i++){
   salt=Math.imul(1664525,salt)+1013904223>>>0
   cells.push([salt>>>30,(salt>>>19)&1,(salt>>>14)&1,(salt>>>16)&1])
 }
 const blend=new Float32Array(8)
 for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
   const u=x*10/1024,v=y*10/1024,i=u|0,j=v|0
   const q=(u-i)*1024/10,t=(v-j)*1024/10
   blend.fill(0)
   for(let l=0;l<=(t<21?1:0);l++)for(let k=0;k<=(q<21?1:0);k++){
     const tile=cells[(j+10-l)%10*10+(i+10-k)%10]
     const fx=Math.min(1,q/21),fy=Math.min(1,t/21)
     const w=(k?1-fx:fx)*(l?1-fy:fy)
     const xx=(q+k*1024/10)|0,yy=(t+l*1024/10)|0
     const m=tile[1]?123-xx:xx,n=tile[2]?123-yy:yy
     const r=8*bin[2048+tile[0]*15376+(tile[3]?m*124+n:n*124+m)]
     for(let c=0;c<8;c++)blend[c]+=w*bin[r+c]
     const nx=bin[r+4+tile[3]],ny=bin[r+5-tile[3]]
     blend[4]+=w*((tile[1]?255-nx:nx)-bin[r+4])
     blend[5]+=w*((tile[2]?255-ny:ny)-bin[r+5])
   }
   for(let c=0;c<4;c++){a[(y*1024+x)*4+c]=Math.round(blend[c]);b[(y*1024+x)*4+c]=Math.round(blend[c+4])}
 }
 return [a,b]
}
