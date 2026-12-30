// Static R19e instances only. The same subset is shared by the two eyes
// (identical XY), never by any of the independent shadow camera passes.
// A cluster is discarded only outside the union of all legal view regions.
export function cityReach(clusters,reachLimit,step=12){
 const n=clusters.length,boxes=new Float64Array(4*n)
 let x=Infinity,y=Infinity
 const rows=[]
 for(let i=0;i<n;i++){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  for(const o of clusters[i].items){
   const cutoff=reachLimit(o)+step+.001,extent=cutoff+o.radius
   // Reflected instances test center distance against radius + reach.
   x0=Math.min(x0,o.center[0]-extent);x1=Math.max(x1,o.center[0]+extent)
   y0=Math.min(y0,o.center[1]-extent);y1=Math.max(y1,o.center[1]+extent)
   // Main camera tests nearest point of each individual tight box.
   for(const {test:t} of o.parts){
    x0=Math.min(x0,t.center[0]-t.half[0]-cutoff);x1=Math.max(x1,t.center[0]+t.half[0]+cutoff)
    y0=Math.min(y0,t.center[1]-t.half[1]-cutoff);y1=Math.max(y1,t.center[1]+t.half[1]+cutoff)
   }
  }
  boxes[i*4]=x0;boxes[i*4+1]=x1;boxes[i*4+2]=y0;boxes[i*4+3]=y1
 }
 return eye=>{
  if(Math.abs(eye[0]-x)<=step&&Math.abs(eye[1]-y)<=step)return rows
  x=eye[0];y=eye[1];rows.length=0
  for(let k=0;k<n*4;k+=4){
   if(x<boxes[k]||x>boxes[k+1]||y<boxes[k+2]||y>boxes[k+3])continue
   rows.push(clusters[k>>2])
  }
  return rows
 }
}
