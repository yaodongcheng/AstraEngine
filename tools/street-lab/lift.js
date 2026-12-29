// Reuse the original roof and all tile seams. Low collision geometry remains
// unchanged. Refit both model bounds before camera, sun and reflection queries.
function liftUpperStorey(pts,idx,groups,models){
 const [first,count,lo,hi]=groups.m
 const visited=new Set()
 let raised=0
 for(let i=first;i<first+count;i++){
   const id=idx[i]
   if(visited.has(id))continue
   visited.add(id)
   const at=9*id,y=pts[at+1],z=pts[at+2],material=pts[at+8]
   if(z<=4.89)continue
   // Tiles on the lower canopy rise as far as 5.14 at the back corners.
   if(y>=4.28&&z<5.17&&material>=7168)continue
   pts[at+2]+=1.96
   raised++
 }
 hi[2]+=1.96
 const part=models.m[0]
 part.center[2]=(lo[2]+hi[2])/2
 part.half[2]=(hi[2]-lo[2])/2+.01
 return raised
}
