// A parcel stays with the player. Offer turns at actual doorways and
// road centre lines. A direction to an unlinked shop is a bearing only.
export function walkingBill(src,dest){
 const {hypot,min,max,round,PI,atan2}=Math
 const pts=[],add=p=>{if(p&&(!pts.length||hypot(p[0]-pts.at(-1)[0],p[1]-pts.at(-1)[1])>.12))pts.push(p)}
 const link=src?.link&&dest?.link&&src.link.r===dest.link.r
 if(link){
  for(const p of [src.turnIn,src.door,src.front,src.link.turn,src.link.center,dest.link.center,dest.link.turn])add(p)
 }
 const gate=pts.length
 for(const p of [dest.front,dest.door,dest.turnIn])add(p)
 const left=new Array(pts.length).fill(0)
 for(let i=pts.length-2;i>=0;i--)left[i]=left[i+1]+hypot(pts[i][0]-pts[i+1][0],pts[i][1]-pts[i+1][1])
 return {points:pts,gate,guide(eye,yaw){
  let cost=Infinity,index=0
  const [x,y]=eye
  for(let i=1;i<pts.length;i++){
   const [a,b]=pts[i-1],dx=pts[i][0]-a,dy=pts[i][1]-b
   const t=max(0,min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
   const d=hypot(x-a-t*dx,y-b-t*dy)
   if(d<=cost){cost=d;index=i}
  }
  if(cost>6||!link&&cost>1.25)index=gate
  let next=pts[index],dist=hypot(x-next[0],y-next[1])
  while(dist<.94&&index<pts.length-1){
   next=pts[++index];dist=hypot(x-next[0],y-next[1])
  }
  const heading=atan2(next[1]-y,next[0]-x)
  const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(8+round((heading-yaw)*4/PI))%8]
  const arrived=index===pts.length-1&&dist<1.55
  const stage=arrived?'入内找掌柜':index>gate?'进店':!link||cost>6?'店门方向':index===gate?'走向门口':index<=2?'出店':index===gate-2?'走向街心':'沿街走'
  return {arrived,stage,arrow,index,next,distance:dist+left[index],heading,linked:!!link&&cost<=6}
 }}
}
