// Original study meshes. Millimetres, +Y forward, Z up. No source character
// topology or facial curves. UV doubles as local lid / lip coordinates.
const {cos,sin,PI,exp,abs,pow,sqrt,max,min,hypot}=Math
const {gzipSync}=require('node:zlib')
const zip=a=>gzipSync(Buffer.from(a.buffer),{mtime:0}).toString('base64')
const tint=(a,f)=>a.map(v=>v*f)
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const sat=t=>min(1,max(t,0)),gauss=(x,y)=>exp(-x*x-y*y)
function surface(part,id){
 const v=[],indices=[],j=[],w=[]
 function grid(n,m,fn){
  const base=v.length/12
  for(let b=0;b<=m;b++)for(let a=0;a<=n;a++){
   const u=a/n,t=b/m,[p,color,bones=48,type=0,uv=[0,0]]=fn(u,t)
   const dx=fn(u+.0001,t)[0].map((x,k)=>x-p[k]),dy=fn(u,t+.0001)[0].map((x,k)=>x-p[k])
   const normal=dx.map((_,i)=>dx[(i+1)%3]*dy[(i+2)%3]-dx[(i+2)%3]*dy[(i+1)%3])
   const h=hypot(...normal)||1
   v.push(...p.map(x=>x*.001),...normal.map(x=>x/h),...uv,...color,type)
   const [l,r=l,f=0]=typeof bones==='number'?[bones]:bones
   j.push(l,r,0,0);w.push(1-f,f,0,0)
   const k=base+a+b*(n+1)
   if(a&&b)indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
  }
 }
 function ball(center,r,color,bone=48,n=16,m=10,type=0){
  grid(n,m,(u,t)=>{
   const a=2*PI*u,b=PI*(t-.5)
   return [center.map((v,i)=>v+r[i]*[sin(a)*cos(b),cos(a)*cos(b),sin(b)][i]),
    typeof color==='function'?color(a,b):color,bone,type]
  })
 }
 function finish(){
  if(v.length/12>=65536||!v.every(Number.isFinite))throw Error(id)
  return {part,id,count:v.length/12,width:4,v:zip(Float32Array.from(v)),i:zip(Uint16Array.from(indices)),j:zip(Uint8Array.from(j)),w:zip(Float32Array.from(w))}
 }
 return {grid,ball,finish}
}
const skin=[[.75,.535,.40],[.91,.696,.555],[.69,.477,.36],[.82,.604,.473],[.831,.598,.449],[.918,.706,.545]]
function head(k,far=false){
 const mesh=surface(1,'face'+k)
 const {finish}=mesh
 const grid=(n,m,f)=>mesh.grid(far?max(5,Math.ceil(n*.32)):n,far?max(2,Math.ceil(m*.32)):m,f)
 const ball=(c,r,col,b,n=16,m=10,type)=>mesh.ball(c,r,col,b,far?8:n,far?6:m,type)
 const female=k%2,young=k>=4,old=k===2||k===3
 const s=[1,.975,.99,.96,1.24,1.28][k],sx=s*(young?1.055:female?.946:1)
 const z0=1479+s*(young?74:84),base=skin[k]
 const hair=old?(female?[.43,.403,.37]:[.64,.61,.55]):[.126,.092,.083]
 const eye=young?32:31,mouth=young?-46:old?-59:-55,mw=young?19:female?21:24
 const loc=(x,y,z)=>[x*sx,y*s,z0+z*s]
 // Height, half breadth, anterior and posterior limits of each contour.
 const profile=[[-105,1,66,64],[-101,24,85,18],[-92,40,94,-4],[-77,female?49:56,95,-29],[-56,61,98,-56],[-35,67,98,-75],[-18,73,96,-87],[0,74,94,-95],[19,73,98,-96],[46,73,94,-89],[68,65,81,-77],[86,48,60,-52],[98,26,34,-27],[102,.5,6,5]]
 if(young)for(const row of profile)if(row[0]<0){row[0]*=.836;row[1]*=1.028}
 function section(z){
  let i=1
  while(i<profile.length-1&&z>profile[i][0])i++
  const a=profile[i-1],b=profile[i],t=sat((z-a[0])/(b[0]-a[0]))
  return a.map((x,h)=>{
   const p=profile[max(0,i-2)],q=profile[min(profile.length-1,i+1)]
   const d=(b[h]-p[h])/(b[0]-p[0]),e=(q[h]-x)/(q[0]-a[0])
   return x+(b[h]-x)*t*t*(3-2*t)+(b[0]-a[0])*t*(1-t)*(d*(1-t)-e*t)
  })
 }
 function relief(x,z){
  const r=abs(x),g=(a,b,c,d)=>gauss((r-a)/c,(z-b)/d)
  const nose=young?-24:-31
  return (young?.74:female?.9:1)*(9*g(0,-12,10,26)+14*g(0,nose+4,11,10)+7*g(10,nose,7,6))
    -7*g(eye,0,21,11)+5*g(eye,13,22,8)+(young?9:6)*g(39,-21,17,17)
    +4*g(0,mouth,23,12)-3*g(0,mouth-12,19,5)-2*g(0,mouth+10,3,7)
    -(old?3:.8)*g(20+(nose-z)*.42,mouth+6,4,21)
 }
 function front(x,z){
  const [,w,f,b]=section(z)
  return (b+f)*.5+(f-b)*.5*sqrt(max(0,1-pow(min(1,abs(x/w)),2.42)))+relief(x,z)
 }
 function paint(x,z){
  const r=abs(x),g=(a,b,c,d)=>gauss((r-a)/c,(z-b)/d)
  const ao=.24*g(eye,1,21,10)+.22*g(0,young?-29:-36,14,4)+.14*g(0,mouth-11,22,4)+.15*g(55,-58,20,48)
   +(old?.23:.06)*g(eye,-10,19,6)+.26*g(0,-96,62,16)
  return tint(blend(base,[.91,.387,.286],.31*g(40,-20,19,13)+.22*g(0,-27,12,11)),1-ao)
 }
 grid(100,88,(u,t)=>{
  const a=2*PI*(u-.5),z=profile[0][0]+(102-profile[0][0])*t
  const [,w,f,b]=section(z),x=w*sin(a),y=cos(a)>0?front(x,z):(b+f)*.5+(f-b)*.5*cos(a)
  return [loc(x,y,z),cos(a)>0?paint(x,z):tint(base,.84),48,0]
 })
 const line=(p,q,width,col,kind=6,raise=1.5)=>grid(24,2,(u,v)=>{
  const x=p(u),z=q(u)+(v-.5)*width*(.16+.84*sin(PI*u))
  return [loc(x,front(x,z)+raise,z),col,48,kind]
 })
 for(const side of [-1,1]){
  ball(loc(side*76,10,-14),[12*sx,16*s,27*s],tint(base,.91))
  ball(loc(side*84,13,-13),[5*sx,10*s,19*s],tint(base,.68))
  ball(loc(side*84,19,-16),[5*sx,6*s,10*s],tint(base,.96))
  const dx=young?16:15
  // Eyelashes follow the same edge as the eye aperture, including a blink.
  for(const band of [1,2,3,4]){
   grid(36,band===1?8:2,(u,v)=>{
    const w=2*u-1,x=side*(eye+dx*w),f=1-w*w
    const slope=(old?-1.5:1.42)*w,hi=(young?6.1:old?3.15:4.55)*f,lo=-(young?4.6:3.15)*f
    const dz=band===1?lo+(hi-lo)*v:band===2?hi+v*(.6+1.28*f):band===3?lo-v*1.15:hi+f*(3+v*.82)
    const z=dz+slope,offset=band===1?2.5+1.6*f*sin(PI*v):band===4?1.45:2.77
    const col=band===1?[.92,.864,.773]:band===2?[.108,.068,.058]:tint(base,band===4?.68:.61)
    return [loc(x,front(x,z)+offset,z),col,48,band===1?1:2,[side*w*dx,band===1?dz:band===3?lo:hi]]
   })
  }
  line(u=>side*(12+41*u),u=>(female?16:13)+sin(PI*u)*5.5+(old?-5:1)*u,female?4.4:7.6,tint(hair,old?.72:1.38),3,2.8)
  line(u=>side*(5.5+8*u),u=>(young?-27:-34)+1.8*sin(u*PI),2.5,tint(base,.29),6,3.4)
  if(old){
   for(let i=0;i<3;i++)line(u=>side*(42+u*15),u=>-2+u*(i*4-5),.91,tint(base,.71))
   line(u=>side*(16+u*30),u=>-6-6*sin(PI*u),1.16,tint(base,.69))
   line(u=>side*(14+u*19),u=>-34-32*u,.94,tint(base,.65))
  }
 }
 if(old)for(let i=0;i<3;i++)line(u=>66*u-33,u=>31+7*i-2*sin(PI*u),1,tint(base,.77))
 // Cavity and lip ribbons. Inner edges have independent lower-jaw weights.
 for(const band of [0,1,2]){
  grid(44,band===0?8:4,(u,v)=>{
   const a=2*u-1,f=1-a*a,x=a*mw,l=band===0?v:band===1?0:1
   const edge=mouth+(old?-1.4:.26)*a*a-.42*cos(a*PI*2)
   const z=edge-l*.74*f+(band===1?4+gauss(abs(a)*5-1.3,0)*1.2:band===2?-5.4:0)*v*f
   const lip=blend(base,[.72,.314,.28],female?.71:.46)
   return [loc(x,front(x,z)+1.6+f*(band?1.35*sin(v*PI):0),z),
    band?tint(lip,(band===1?.76:1)*(.84+.16*sin(v*PI))):[.16,.048,.05],48,band?4:5,[a,l]]
  })
 }
 // Swept hairline with grooved locks. Cap falls behind the ears.
 const bob=k===4||k===5
 grid(120,27,(u,t)=>{
  const a=2*PI*(u-.5),h=cos(a)
  const rim=bob?(-59+91*sat((h-.44)*5)+3*cos(19*a)):(-65+(old&&!female?138:121)*sat((h+.42)*.8)-18*gauss(abs(a)-1.1,0))
  const p=(1-t)*Math.acos(min(.99,rim/111)),r=sin(p)*(1+.012*cos(a*36+t*2))
  const z=111*cos(p),y=5+109*r*h+max(0,h)*max(0,z-16)*.26*r
  const width=82+8*sat((z-14)/41)
  return [loc(width*r*sin(a),y,z),tint(hair,.92+.17*cos(41*a+3*t)+.12*sin(a*17)+.14*t),48,7]
 })
 if(!bob){
  ball(loc(0,-42,95),[female?49:27,43,31],(a,b)=>tint(hair,1+.16*cos(25*a+b*4)),48,56,18,7)
  if(female)ball(loc(0,-80,52),[62,44,52],hair,48,26,16,7)
 }else if(female){
  for(const sign of [-1,1]){
   ball(loc(76*sign,-26,23),[26*s,31*s,34*s],hair,48,22,12,7)
   ball(loc(77*sign,-24,46),[23*s,26*s,7*s],[.81,.245,.14],48,16,8,7)
  }
 }
 if(k===2){
  for(const side of [-1,1])line(u=>side*(1+29*u),u=>-46-13*u*u,10,hair,7,5)
  ball(loc(0,76,-93),[32,22,24],(a,b)=>tint(hair,.95+.14*sin(a*28+b)),48,64,16,7)
 }
 return {...finish(),shape:[sx,s,z0,mouth],far}
}
function limbs(rig){
 const {grid,ball,finish}=surface(3,'limbs')
 const base=skin[0],point=i=>[12,13,14].map(k=>-1000*rig.bind[16*i+k])
 function tube(rows){
  grid(20,rows.length-1,(u,v)=>{
   const i=v*(rows.length-1),k=min(rows.length-2,Math.floor(i))
   const [x,y,z,r,d]=blend(rows[k].slice(0,5),rows[k+1],i-k)
   const a=2*PI*u
   return [[x+r*sin(a),y+d*cos(a),z],tint(base,.91+.09*cos(a)),rows[Math.round(i)][5]]
  })
 }
 tube([[0,7,1280,101,94,4],[0,11,1366,85,74,4],[0,8,1410,63,60,47],[0,5,1450,55,53,[47,48,.33]],[0,3,1510,52,51,48],[0,0,1550,56,51,48]])
 for(const sign of [-1,1]){
  const arm=sign<0?7:28,leg=sign<0?50:56,x=sign*103,h=sign*275
  tube([[sign*239,31,988,0,0,arm],[sign*242,31,964,24,28,arm],[sign*251,32,912,32,35,arm],[h,51,827,24,30,arm],[h,55,801,24,31,[arm,arm+1,.8]],[h,55,750,19,45,arm+1],[sign*268,52,716,14,43,arm+1]])
  for(let i=arm+2;i<=arm+14;i+=3){
   const p=point(i),q=point(i+1),r=point(i+2)
   const end=r.map((x,k)=>x+(x-q[k])*.81)
   tube([[...p.slice(0,2),p[2]+12,10,10,i],[...p,10,10,i],[...q,9,9,[i,i+1,.5]],[...r,8,8,[i+1,i+2,.5]],[...end,5,6,i+2],[end[0],end[1],end[2]-3,0,0,i+2]])
  }
  tube([[x,0,406,0,0,leg],[x,-9,348,45,47,leg],[x,-7,240,38,40,leg],[x,0,103,30,35,leg],[x,0,48,34,39,leg+2]])
  ball([x,40,58],[43,98,43],base,leg+2)
  ball([x,126,37],[49,58,22],base,leg+3)
  ball([x,62,15],[51,128,14],[.35,.22,.12],leg+2)
  ball([x,87,54],[48,17,35],[.206,.167,.144],leg+2)
 }
 return finish()
}
module.exports={head,limbs,surface}
