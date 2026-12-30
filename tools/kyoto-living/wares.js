// Three different counter loads, all using the same two-hand carry and
// single-owner exchange. Units are mm in the rest space of ik_hand_gun.
export function shopWares(piece){
 const b='ik_hand_gun',ink=0x42241b,red=0x9c3528,gold=0xd3a05a,rope=0xbc9059
 const {sin,cos,PI}=Math
 function tray({box,rod,lod}){
  // The lip reaches the palms even in a direct pass across a wide counter.
  box(33,0x4e3223,b,[0,370,922],[393,262,18])
  box(33,0x733c25,b,[0,370,979],[414,283,100])
  box(33,0x43231d,b,[0,370,1031],[432,300,6])
  box(30,0xdbc59c,b,[0,370,1035],[397,267,2])
  for(const side of [-1,1]){
   box(33,ink,b,[211*side,370,1008],[10,300,97])
   box(33,red,b,[0,370+side*146,1044],[414,8,25])
   if(lod===2)continue
   for(const z of [949,960,1009])box(33,0x321d16,b,[0,370+side*143,z],[416,4,4])
   box(33,gold,b,[0,370+side*146,1058],[430,8,3])
   box(33,gold,b,[211*side,370,1058],[10,285,3])
   for(const d of [-1,1]){
    box(34,0x9d7344,b,[side*192,370+d*143,979],[12,5,98])
    if(!lod)for(const z of [939,1019])rod(34,ink,b,[side*192,370+d*146,z],[side*192,370+d*148,z],2.8)
   }
  }
 }
 function paper(g){
  const {panel,rod,cord,lod}=g
  const n=[18,12,8][lod],theta=i=>-.48+i*.96/n
  const tip=(r,i,h=0)=>[-140+r*cos(theta(i)),370+r*sin(theta(i)),1045+.244*r+h]
  for(let j=0;j<=n;j++){
   const edge=j===0||j===n
   if(edge||j%2===0)rod(33,edge?ink:rope,b,tip(0,j),tip(edge?249:195,j),edge?6:3,edge?6:1.8)
   if(j===n)break
   const edgeAt=(u,r)=>tip(r,j+u,5+(j%2?u:1-u)*7)
   const band=(col,a,c)=>panel(1,1,30,col,b,(u,t)=>edgeAt(t,a+(c-a)*u))
   const wave=163+13*sin(j*PI*4/n),light=j%2
   band(light?0x314b59:0x496975,114,wave)
   band(light?0xbf8346:0xeeb96e,wave,wave+7)
   band(light?0xc7a77a:0xf8dfac,wave+7,239)
   band(red,239,247)
  }
  rod(34,gold,b,[-140,370,1038],[-140,370,1056],9)
  cord(30,red,b,[[-140,370,1056],[-162,374,1051],[-165,402,1042],[-144,422,1041],[-126,407,1043],[-138,386,1049],[-147,439,1042]],3)
  for(let j=-2;j<=2;j++)rod(30,red,b,[-147,439,1043],[-139+4*j,469,1041],2.5,3)
 }
 function sachet(g){
  const {ring,cord,rod,lod}=g
  for(const side of [-1,1]){
   const x=side*83,y=370+22*side,cloth=side<0?0xa53928:0x396466,thread=side<0?gold:0xe1c69a
   const rows=[[1036,2],[1037,48],[1051,65],[1084,69],[1106,57],[1135,25],[1142,23],[1161,43],[1167,2]]
   ring(30,cloth,b,rows.map(([z,r])=>[z,r,r*.86,x,y]),32,([a,d,z],t,f)=>{
    const fold=sin(t*9+f)*f
    return [x+(a-x)*(1+.109*fold),y+(d-y)*(1+.109*fold),z+f*fold*5,.94+.15*fold]
   })
   const loop=(r,z,dy)=>Array.from({length:19},(_,k)=>[x+r*sin(k*PI/9),y+dy*cos(k*PI/9),z+sin(k*PI/3)*1.1])
   cord(31,thread,b,loop(28,1138,25),5)
   if(lod<2){
    cord(30,thread,b,loop(70,1087,60),2)
    for(const dir of [-1,1])cord(31,thread,b,[[x,y-23,1136],[x+dir*25,y-42,1154],[x+dir*44,y-52,1141],[x+dir*29,y-54,1132],[x,y-23,1136]],3.5)
   }
   cord(31,thread,b,[[x,y-22,1139],[x-8,y-52,1123],[x+4,y-64,1091],[x,y-64,1078]],3.5)
   rod(34,gold,b,[x,y-64,1081],[x,y-64,1070],7)
   for(let i=-2;i<=2;i++)rod(30,thread,b,[x,y-64,1071],[x+4*i,y-65,1043],2,2.7)
  }
 }
 function sandals(g){
  const {ring,cord,rod,lod}=g
  for(const side of [-1,1]){
   const y=370+side*62
   const point=(u,v,z)=>[u-6,y+v*(1+.16*u/128),z]
   ring(31,rope,b,[[1036,2,1],[1037,123,48],[1046,129,51],[1058,123,48],[1059,2,1]],32,([x,v,z])=>point(x,v,z))
   for(const d of [-1,1]){
    const strand=[point(84,0,1055),point(76,d*12,1082),point(40,d*27,1118),point(-5,d*39,1116),point(-53,d*46,1062),point(-56,d*43,1045)]
    cord(31,0xc5a26b,b,strand,9,9)
    if(!lod)cord(30,red,b,strand.map(([x,y,z])=>[x,y+d*5,z+6]),2)
   }
   const loop=(r,h)=>Array.from({length:33},(_,i)=>point(124*r*cos(i*PI/16),48*r*sin(i*PI/16),h))
   cord(31,0xe3c188,b,loop(1,1056),4)
   if(lod<2){
    cord(31,0x715033,b,loop(.92,1059),2.5)
    for(let j=-11;j<=11;j++){
     const v=41*Math.sqrt(1-j*j/144)
     rod(31,j%2?0xdfb96e:0xc19153,b,point(j*9,-v,1061),point(j*9+3,v,1061),3.6,3.6,5)
    }
   }
  }
 }
 const list=[['fanTray','折扇','青山折扇',paper],['scentTray','香囊','双锦香囊',sachet],['shoeTray','草鞋','草编凉鞋',sandals]]
 for(const [id,item,title,build] of list)piece('tool',id,title+' · 朱缘托盘',g=>{tray(g);build(g)},{merchandise:item})
 return list.map(([prop,item])=>({prop,item,tool:'crate',base:.107}))
}
