// Clip the *bounds* of each projected reflective patch, not its mesh. On
// crossing the eye plane, project all twelve edge crossings instead of
// setting every pixel in the whole viewport wet. Keep the fast eight
// corner path from R19e for all other tiles and reflected buildings.
export function frontPatch(m,x1,x2,y1,y2,z1,z2,near=.002){
 const corners=[],box=[Infinity,-Infinity,Infinity,-Infinity]
 const extend=(x,y,w)=>{
  const a=.5+.5*x/w,b=.5+.5*y/w
  box[0]=Math.min(box[0],a);box[1]=Math.max(box[1],a)
  box[2]=Math.min(box[2],b);box[3]=Math.max(box[3],b)
 }
 for(let i=0;i<8;i++){
  const x=i&1?x1:x2,y=i&2?y1:y2,z=i&4?z1:z2
  const u=m[0]*x+m[4]*y+m[8]*z+m[12],v=m[1]*x+m[5]*y+m[9]*z+m[13],w=m[3]*x+m[7]*y+m[11]*z+m[15]
  corners.push([u,v,w])
  if(w>=near)extend(u,v,w)
  for(let j=1;j<=4;j*=2){
   if(!(i&j))continue
   const [p,q,r]=corners[i-j]
   if((w>=near)===(r>=near))continue
   const t=(near-w)/(r-w)
   extend(u+(p-u)*t,v+(q-v)*t,near)
  }
 }
 return box
}
