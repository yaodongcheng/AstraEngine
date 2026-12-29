// Terrain nodes are up to 5 m apart. Evaluate the map outlines directly
// so the interpolator receives distances, rather than dry / submerged flags.
export function pondDistance(polygons){
 const edges=polygons.map(poly=>{
   const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1])
   return {left:Math.min(...xs)-16,right:Math.max(...xs)+16,
     top:Math.min(...ys)-16,bottom:Math.max(...ys)+16,poly}
 })
 return (x,y)=>{
   let best=16
   for(const e of edges){
     if(x<e.left||x>e.right||y<e.top||y>e.bottom)continue
     const p=e.poly
     let d=256,inside=false
     for(let i=0,j=p.length-1;i<p.length;j=i++){
       const a=p[j][0],b=p[j][1],u=p[i][0]-a,v=p[i][1]-b
       const X=x-a,Y=y-b
       if((b>y)!=(p[i][1]>y)&&X<Y*u/v)inside=!inside
       const k=Math.min(1,Math.max(0,(X*u+Y*v)/(u*u+v*v||1)))
       d=Math.min(d,(X-k*u)**2+(Y-k*v)**2)
     }
     best=Math.min(best,(inside?-1:1)*Math.sqrt(d))
   }
   return best
 }
}
