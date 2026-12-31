// Local fitting for the J2-a11_0040 tie. Guides in bind-space millimetres.
// Columns travel from the inside edge to the outside of each lock.
const {gzipSync}=require('node:zlib')
const assert=require('node:assert/strict')
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const unit=a=>a.map(x=>x/Math.hypot(...a))
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const pack=arr=>gzipSync(Buffer.from(arr.buffer)).toString('base64')
function curve(points,t){
 const s=Math.max(0,Math.min(.999999,t))*(points.length-1),i=Math.floor(s),u=s-i
 const a=points[i-1]||points[i],b=points[i],c=points[i+1],d=points[i+2]||c
 return b.map((v,k)=>v+.5*u*((c[k]-a[k])+u*((2*a[k]-5*v+4*c[k]-d[k])+u*(3*(v-c[k])+d[k]-a[k]))))
}
module.exports=function makeLocks(style){
 const rows=[],ids=[],joints=[],weights=[]
 let state=325
 function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 function grid(cols,steps,point,seed){
  const base=rows.length/12
  for(let j=0;j<=steps;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,t=j/steps,p=point(u,t)
   const dir=unit(sub(point(u,t+.0001),point(u,t-.0001)))
   const normal=unit(cross(sub(point(u+.0001,t),point(u-.0001,t)),dir))
   rows.push(...p.map(x=>x*.001),...normal,u,t,...dir,seed)
   joints.push(48,0,0,0);weights.push(1,0,0,0)
   if(j&&i){
    const k=base+j*(cols+1)+i
    ids.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)
   }
  }
 }
 function sweep(inner,outer,count,sign,depth,side=false){
  // A continuous underlayer and two rows of staggered tapered wisps.
  for(let k=side?0:-1;k<count+Math.ceil(count*.6);k++){
   const base=k<0,fine=k>=count,phase=rand()*6.28
   const mid=base?.5:fine?(k-count+.3)/(count*.6):(.4+k+.26*rand())/count
   const span=base?1:(fine?.22+.45*rand():1.2+rand()*.66)/count
   const end=base?1:(fine?.79:.72)+rand()*(fine?.24:.26)
   const lift=base?0:(fine?3.1:1.1)+rand()*2.3
   const shift=base?0:(rand()-.53)*(side?.85:.34)
   grid(base?12:fine?2:4,36,(u,t)=>{
    const f=t*end,w=Math.max(0,(t-(side?.13:.36))/(side?.87:.64))
    const spread=span*(base?Math.max(.025,1-Math.pow(w,2.67)):1-.974*Math.pow(w,1.38))
    const m=mid+shift*w*w+(u-.5)*spread
    const p=mix(curve(inner,f),curve(outer,f),m)
    const bow=Math.sin(Math.PI*f)
    const h=bow*(depth*4*m*(1-m)+lift+.65*Math.sin(phase+f*7)+
      (base?0:(fine?.11:.42)*Math.sin(u*Math.PI)))
    if(side){p[1]-=17*Math.pow(1-f,4);p[0]-=11*Math.pow(1-f,3)}
    p[0]=sign*(p[0]+h*(side?.8:.31*f))
    p[1]+=h*(side?.53:1)
    p[2]+=h*(side?0:.48*(1-f))
    return p
   },base?0:(fine?2:1)+rand()*.96)
  }
 }
 if(style)style({curve,grid,rand})
 else{
 sweep([[-25,60,1658],[-25,104,1636],[-23,114,1601],[5,122,1584],[35,118,1563],[58,106,1547],[68,74,1515]],
       [[-16,56,1664],[1,97,1653],[28,109,1631],[53,107,1607],[71,99,1578],[80,81,1544],[74,60,1510]],14,1,7)
 sweep([[23,59,1661],[24,104,1637],[22,114,1605],[40,109,1585],[59,104,1563],[71,84,1552],[75,45,1540]],
       [[34,51,1654],[45,97,1641],[63,105,1617],[77,96,1593],[85,83,1561],[86,56,1551],[78,30,1541]],9,-1,5)
 for(const sign of [-1,1]){
  const dz=sign===1?0:18
  sweep([[55,71,1608],[63,99,1582],[65,100,1550],[65,87,1519],[64,83,1480],[60,85,1446+dz],[59,83,1408+dz]],
        [[72,53,1608],[77,84,1582],[81,83,1550],[80,73,1519],[76,69,1480],[71,75,1446+dz],[69,70,1408+dz]],7,sign,2.8,true)
 }
 // Loose strands fall below the heavier swept fringe.
 for(let k=0;k<22;k++){
  const off=rand()*12,twist=rand()*6,w=.31+rand()*.74
  const points=[[-25,103,1641],[-22,118,1616],[-14+twist,124,1592+off],
    [9+off,127,1572+off*.67],[36+twist,118,1558+off*.72],[57,105,1548+twist]]
  grid(1,26,(u,t)=>{
   const p=curve(points,t*(.66+.016*k))
   p[2]+=w*u*(1-.92*t*t)
   return p
  },2+rand()*.9)
 }
 }
 // The inner fans leave the skin together at the part, then turn into
 // their respective locks. Roots start inside the fitted forehead.
 for(const sign of [-1,1]){
  const near=sign>0
  const low=near?[[-26,96,1597],[-21,105,1595],[-11,112,1589],[4,118,1580],[23,116,1570],[46,108,1558]]:
    [[-21,97,1598],[-26,102,1595],[-33,103,1589],[-43,102,1580],[-51,100,1570],[-60,94,1554]]
  const high=near?[[-23,96,1606],[-22,111,1609],[-14,121,1607],[4,126,1598],[31,122,1582],[55,111,1561]]:
    [[-23,96,1606],[-26,109,1609],[-32,116,1605],[-46,114,1596],[-58,107,1579],[-70,97,1553]]
  for(let i=-1;i<15;i++){
   const solid=i<0,s=solid?.53:(i+rand())/15
   const length=.76+rand()*.23,offset=solid?0:rand()*1.6
   const spread=solid?.94:.063+rand()*.084
   grid(solid?9:2,23,(u,t)=>{
    const f=t*length
    const a=s+(u-.5)*spread*(1-.97*t*t*t)
    const p=mix(curve(low,f),curve(high,f),a)
    p[1]+=offset*Math.sin(Math.PI*t)
    return p
   },solid?.1:.2+rand()*.6)
  }
 }
 // Stagger the first few strands at the skin. Both faces of each
 // strip follow the same root, then narrow in the comb direction.
 for(const side of [-1,1])for(let i=0;i<13;i++){
  const x=-24+rand()*4,z=1593+rand()*6
  const drop=rand()*3.3,reach=.64+rand()*.36
  const guides=side>0?[[x,97,z],[x+4,106,z-2],[-9,115,1586-drop],[5,121,1577-drop],[24,118,1565-drop],[42,111,1559-drop]]:
   [[x,96,z+1],[x-3,104,z-1],[-33,106,1590-drop],[-43,106,1582-drop],[-52,104,1570-drop],[-61,99,1554-drop]]
  const width=.22+rand()*.36
  grid(1,22,(u,t)=>{
   const p=curve(guides,t*reach)
   p[2]+=width*(u-.5)*(1-t*.92)
   return p
  },.81+.18*rand())
 }
 // Fill the open folded tail with an inner sheaf and bind the fold.
 grid(36,24,(u,t)=>{
  const a=u*2*Math.PI
  const [y,z,rx,ry]=curve([[-99,1435,10,10],[-114,1405,14,12],[-132,1370,20,21],[-145,1330,23,27],[-152,1303,22,17],[-156,1288,12,6]],t)
  return [Math.cos(a)*rx,y+Math.sin(a)*ry,z]
 },3)
 for(let i=0;i<3;i++)grid(40,9,(u,t)=>{
  const a=u*2*Math.PI,b=t*2*Math.PI,r=3.45*Math.cos(b)
  const y=(21+r)*Math.sin(a),z=(i-1)*5.2+3.45*Math.sin(b)
  return [(18+r)*Math.cos(a),-106+.91*y+.41*z,1421-.41*y+.91*z]
 },4+i)
 const count=rows.length/12
 assert(count<65536&&rows.every(Number.isFinite)&&ids.every(x=>x>=0&&x<count))
 return {part:16,width:4,count,v:pack(Float32Array.from(rows)),i:pack(Uint16Array.from(ids)),j:pack(Uint8Array.from(joints)),w:pack(Float32Array.from(weights))}
}
