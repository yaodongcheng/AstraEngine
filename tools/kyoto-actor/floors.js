// Preserve the exact U,V and first-match tests in R19e. Pre-bin the conservative
// rotated footprint for all live room queries, including the extra entry margin.
export function indexedRooms(shops,createSpatialGrid,U,V){
 const cell=12,g=createSpatialGrid(cell),limit=.6
 let entries=0
 for(const room of shops){
  const {x,y,c,h,s}=room
  const reach=Math.hypot(5.5+limit,6.6+limit)*Math.abs(s)/Math.hypot(c,h)+1e-6
  if(!Number.isFinite(reach)||reach>cell*128)throw Error('Room basis')
  for(let i=Math.floor((x-reach)/cell);i<=Math.floor((x+reach)/cell);i++)
   for(let j=Math.floor((y-reach)/cell);j<=Math.floor((y+reach)/cell);j++){
    g.add(i*cell,j*cell,room);entries++
   }
 }
 function room(x,y,margin=0){
  let match
  function test(r){
   if(!match&&Math.abs(U(r,x,y))<5.5+margin&&Math.abs(V(r,x,y)-1)<5.6+margin)match=r
  }
  if(margin>limit){for(const r of shops)test(r)}
  else g.visit(x,y,0,test)
  return match
 }
 return {room,entries}
}
