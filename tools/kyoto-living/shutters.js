// Set 28 measured clear frame, coordinates in b.at(u,v). +Y on the
// render instance points into the room, so a model depth is -v.
export function shojiLeaf(fixed){
 const v=[],i=[],{sin,cos,PI}=Math
 const lo=fixed?-.733:-2.154,hi=fixed?.718:-.694,depth=fixed?-4.51:-4.416
 const beam=[.31,.202,.133],wood=[.345,.221,.149],trim=[.445,.312,.191],pin=[.249,.213,.175]
 // 45–47 are animated ledger sheets and ink in wardrobeInkGLSL.
 const timber=48
 function quad(origin,a,b,n,col,kind=timber){
  const base=v.length/18
  let width=Math.hypot(...a),height=Math.hypot(...b)
  for(let [u,t] of [[0,0],[1,0],[1,1],[0,1]]){
   const p=origin.map((x,j)=>x+u*a[j]+t*b[j])
   v.push(...p,...n,...(width>height?[t*height,u*width]:[u*width,t*height]),kind,0,0,0,...col,0,0,0)
  }
  i.push(base,base+1,base+2,base,base+2,base+3)
 }
 function bar(x,x1,z,z1,w,col,dy=0,kind=timber){
  const p=[x,depth+dy-w/2,z],delta=[x1-x,w,z1-z]
  for(let k=0;k<3;k++)for(const side of [-1,1]){
   let a=[0,0,0],b=[0,0,0],n=[0,0,0],o=p.slice()
   const A=(k+(side===1?1:2))%3,B=3-k-A
   if(side===1)o[k]+=delta[k]
   n[k]=side;a[A]=delta[A];b[B]=delta[B]
   quad(o,a,b,n,col,kind)
  }
 }
 const tone=(base,k)=>base.map(c=>c*k)
 const x0=lo+.081,x1=hi-.081
 for(const u of [lo,x1])bar(u,u+.081,.018,2.952,.065,beam)
 for(const [z,d] of [[.018,.093],[.575,.086],[1.294,.075],[2.235,.052],[2.856,.096]])bar(x0,x1,z,z+d,.059,beam)
 for(const z of [.111,.557,2.838])bar(x0,x1,z,z+.018,.045,trim)
 for(let j=0;j<8;j++){
  const dx=(x1-x0)/8,x=x0+dx*j
  bar(x+.0008,x+dx-.0008,.129,.557,.024,tone(wood,.86+.13*cos(j*17.4)))
 }
 for(let k=1;k<=16;k++){
  const x=x0+(x1-x0)*k/17
  for(const [z,h] of [[.661,1.294],[1.369,2.235],[2.287,2.838]]){
   bar(x-.014,x+.014,z,h,.034,tone(wood,1+.086*cos(k*6.97)))
  }
 }
 // Shoulder-high midrail with small pegs and a worn return on both faces.
 for(const x of [x0+.06,x1-.06])for(const sign of [-1,1]){
  bar(x-.012,x+.012,1.316,1.34,.005,pin,sign*.031,34)
 }
 if(!fixed){
  const x=-2.005
  bar(x-.046,x+.046,.978,1.305,.048,beam)
  for(const z of [1.045,1.275]){
   bar(x-.037,x+.037,z-.026,z+.026,.014,pin,.031,34)
   bar(x-.013,x+.013,z-.012,z+.012,.099,pin,.084,34)
  }
  const seg=12
  for(let j=0;j<seg;j++){
   const q=j*2*PI/seg,r=(j+1)*2*PI/seg,m=(q+r)/2
   quad([x+.016*cos(q),-4.285+.016*sin(q),1.038],
    [.016*(cos(r)-cos(q)),.016*(sin(r)-sin(q)),0],[0,0,.244],
    [cos(m),sin(m),0],trim,35)
  }
 }
 return {v:new Float32Array(v),i:new Uint32Array(i)}
}
// Only bodies in first-person walking mode use the expanded threshold.
// Navigation keeps its static entrances, with opening hours handled in AI.
export function shutterClear(shops,x,y){
 for(const b of shops||[]){
  const dx=x-b.x,dy=y-b.y
  if(Math.abs(dx)>9||Math.abs(dy)>9)continue
  const t=-(dx*b.v+dy*b.c)/b.s
  if(t<4.18||t>4.73)continue
  const u=(dx*b.c-dy*b.v)/b.s
  if(u>=-2.154+1.42*b.shutter.open-.19/b.s&&u<=.718+.19/b.s)return false
 }
 return true
}
