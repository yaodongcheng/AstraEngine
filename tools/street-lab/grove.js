 // Colonies on the banks, excluding liquid depressions. Each leaf is
 // folded along the midrib and roots at the sampled surface, not a plane.
 const old=idx.length
 function frond(x,y,z,a,len,width,rise,bend,m){
   const c=cos(a),s=sin(a)
   for(let i=0;i<5;i++){
     const t=i/4,h=rise*t+bend*4*t*(1-t),r=(.013+sin(3.14159*t)**.67)*(1.19-.61*t)*width
     for(let j=-1;j<=1;j++){
       const u=len*t,off=j*r
       const slope=(rise+4*bend*(1-2*t))/len
       const k=put(x+c*u-s*off,y+s*u+c*off,z+h+.21*Math.abs(off),
        -c*slope+.21*s*j,-s*slope-.21*c*j,1,(1+j)/2,t,m)
       if(i&&j>=0)idx.push(k-4,k-1,k,k-4,k,k-3)
     }
   }
 }
 for(const [x,y,h] of [[-2.83,-32,.48],[2.85,-38.25,.44],[-3.26,-44.7,.58],
   [2.94,-10,.45],[-3.91,-49.6,.64],[2.83,-27.6,.36],[-2.74,-14.8,.44],
   [-3.03,-40.9,.51],[3.23,-51.75,.38],[2.68,-5.7,.41],[-2.67,-27.87,.53]]){
   for(let i=0;i<14;i++){
     const u=x+.86*(rand()-.5),v=y+2.17*(rand()-.5)
     const z=bed.height(u,v),size=h*(.31+.72*rand())
     if(z<.003)continue
     for(let j=0;j<12;j++){
       const a=j*2.4+rand()*.28
       frond(u,v,z-.021,a,(.32+.77*rand())*size,size*(.026+.057*rand()),
         (.19+rand()*.7)*size,.34*size,15*32+Math.floor((.08+.65*rand())*31))
     }
     if(rand()>.62)shoots(u,v,z,size)
   }
 }
 // Windrows: interrupted arcs in the lee of trees, scattered towards the ruts.
 for(const [x,y,r] of [[-3.55,-49.8,3.8],[-2.6,-25.2,2.5],[2.95,-53,2.9],
    [2.54,-39.7,2.6],[-2.45,-43.5,1.8],[2.66,-14.9,2.7],[-2.57,-6,2.75]]){
   for(let i=0;i<105;i++){
     const k=(rand()-.5)*2*r,X=x+sin(k*1.7)*.29-Math.sign(x)*1.73*rand()**3,Y=y+k
     const z=bed.height(X,Y)
     if(z<-.009)continue
     const a=rand()*6.283,L=.042+.112*rand(),m=14*32+Math.floor(rand()*30)
     const lift=bed.height(X+cos(a)*L,Y+sin(a)*L)-z
     frond(X,Y,z+.006,a,L,L*.231,lift,.014,m)
     for(const side of [-1,1])frond(X,Y,z+.006,a+side*.79,.72*L,L*.134,lift*.65,.009,m)
   }
 }
 stats.grove={triangles:(idx.length-old)/3}
