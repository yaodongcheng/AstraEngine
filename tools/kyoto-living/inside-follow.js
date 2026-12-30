// Enter through the same doorway as the carrier. The shop frame gives
// the threshold and the transverse view of the desk, including rotated lots.
// Shops that trade directly across the aisle use desk and counter rather
// than the two standing marks of a production bench. Do not add a bench.
export function aislePositions(shop){
 if(!shop?.counter||!shop.desk||!Number.isFinite(shop.floorZ))return null
 const {desk:host,counter:guest}=shop
 return {host,guest,anchor:[(host[0]+guest[0])*.5,(host[1]+guest[1])*.5,shop.floorZ+.796]}
}
export function counterFollow(geometry=null,record=null){
 const {max,min,hypot,abs}=Math
 let tracked=null,b=null,weight=0,spot=null,inside=false,leaving=0
 return function aim(a,eye,dt,free,sightline,ground){
  const dest=a.transaction?a.destination:null
  const shop=dest&&(dest.exchangeDesk||geometry&&dest.counter&&dest.desk)?dest:null
  if(tracked!==a){tracked=a;b=null;weight=0;spot=null;leaving=0}
  if(shop&&b!==shop){b=shop;weight=0;spot=null;leaving=0}
  if(!b)return null
  const {door:[x,y],turnIn}=b,k=b.exchangeDesk||aislePositions(b)
  if(!k)return null
  const inward=hypot(turnIn[0]-x,turnIn[1]-y)
  if(inward<.001)return null
  const dx=(turnIn[0]-x)/inward,dy=(turnIn[1]-y)/inward
  const along=(a.x-x)*dx+(a.y-y)*dy
  const cam=(eye[0]-x)*dx+(eye[1]-y)*dy
  // The carrier loses its transaction as soon as the crate changes
  // hands. Walk back via the same threshold before normal pursuit resumes.
  const side=(a.x-x)*b.c-(a.y-y)*b.v
  if(shop)leaving=0
  else if(spot&&(leaving||a.inside===b||a.activity==='出门'||a.path?.length))leaving+=dt
  if(leaving>0&&leaving<15&&along> -3.25&&along<2.8&&abs(side)<3.7){
   const center=abs((eye[0]-x)*b.c-(eye[1]-y)*b.v)<.17
   if(along<inward-.14){
    const z=center?max(-.94,min(inward,along+2.18)):inward
    const u=x+z*dx-eye[0],v=y+z*dy-eye[1]
    const e=min(1,dt*9,dt*2.83/max(.001,hypot(u,v)))
    if(free(eye[0]+u*e,eye[1]+v*e)){eye[0]+=u*e;eye[1]+=v*e}
   }
   eye[2]+=(ground(eye[0],eye[1])+1.61-eye[2])*min(1,dt*9)
   return [a.x,a.y]
  }
  if(leaving){b=null;spot=null;weight=leaving=0;return null}
  const near=Math.min(hypot(a.x-x,a.y-y),hypot(a.x-k.guest[0],a.y-k.guest[1]))
  const live=shop&&along>-.33&&near<3.6&&hypot(eye[0]-x,eye[1]-y)<4.7
  if(!live){
   weight=max(0,weight-dt*2.7)
   if(!weight){if(!shop)b=null;spot=null;return null}
  }else weight=min(1,weight+dt*2.5)
  const [u,v]=k.anchor
  if(!spot){
   inside=false
   let best=Infinity
   const lateral=(u-x)*b.c-(v-y)*b.v
   const survey=geometry&&k.host?geometry(k.anchor):null
   const guide=survey?[...[k.guest,k.host].flatMap(([p,q])=>[[p,q,b.floorZ+1.5],[p+.22*b.c,q-.22*b.v,b.floorZ+1.22],[p-.22*b.c,q+.22*b.v,b.floorZ+1.22]]),
    [u,v,b.floorZ+1.02]]:[]
   let visible=null,checked=0
   const depths=survey?[.63,.55,.77,.48,.39,.91,1.1]:[.63,.55,.77,.48]
   for(const depth of depths)for(const shift of [1,.78,1.19,.56,.28,0]){
    const h=shift*lateral,X=x+depth*dx+h*b.c,Y=y+depth*dy-h*b.v
    if(!free(X,Y)||!sightline({x:turnIn[0],y:turnIn[1]},X,Y))continue
    const d=hypot(X-u,Y-v)
    if(d<=1.13)continue
    let score=abs(h-lateral)+.85*abs(d-1.69)+max(0,.55-depth)*2,hit=null
    if(survey){
     const origin=[X,Y,b.floorZ+1.61]
     hit=guide.map(t=>survey.clear(origin,t))
     score+=hit.reduce((n,g,i)=>n+(g?0:i%3===0?9:3),0)
     checked++
    }
    if(score<best){best=score;spot=[X,Y];visible=hit}
   }
   if(!spot)spot=turnIn
   if(survey&&record)record({id:b.id,aisle:!b.exchangeDesk,triangles:survey.triangles,checked,visible,spot,turnIn,door:b.door,focus:[u,v]})
  }
  // Once the lens clears the doorway it can approach a wall-side
  // viewpoint shallower than turnIn without pulling back to centre.
  if(cam>=inward*.89)inside=true
  if(cam<.25)inside=false
  const alongEye=cam<-.08,pass=!inside
  const target=alongEye?[x,y]:pass?turnIn:spot
  const distance=hypot(target[0]-eye[0],target[1]-eye[1])
  const ease=min(1,dt*(pass?10:7),dt*3.2/max(distance,.001))
  const X=eye[0]+(target[0]-eye[0])*ease,Y=eye[1]+(target[1]-eye[1])*ease
  if(free(X,Y)){eye[0]=X;eye[1]=Y}
  else if(free(X,eye[1]))eye[0]=X
  else if(free(eye[0],Y))eye[1]=Y
  eye[2]+=(ground(eye[0],eye[1])+1.61-eye[2])*min(1,dt*9)
  const w=weight*max(0,min(1,(along-.55)/.98))*.95
  return [a.x+(u-a.x)*w,a.y+(v-a.y)*w]
 }
}
