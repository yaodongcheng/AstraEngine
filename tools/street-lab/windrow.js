 // Curled maple clusters in sheltered pockets and fine spoil behind the
 // drain lip. Sample each corner on the grade. Do not disturb the bed RNG.
 const startFall=idx.length
 seed=381797
 function folded(x,y,r,a,lift){
   const c=cos(a),s=sin(a),start=v.length/9
   const dye=96+Math.floor(rand()*32)
   const curl=.04+.23*rand(),tip=.11*rand(),twist=.22*(rand()-.5)
   for(let j=0;j<3;j++)for(let i=0;i<3;i++){
     const u=i-1,t=j-1,X=x+r*(c*u-s*t),Y=y+r*(c*t+s*u)
     const z=bed.height(X,Y)+lift+r*(curl*u*u+tip*t*t+twist*u*t)
     const nx=-2*curl*u-twist*t,ny=-2*tip*t-twist*u
     put(X,Y,z,nx*c-ny*s,nx*s+ny*c,1,i*.5,j*.5,dye-5120)
     if(i&&j){
       const b=start+i+3*j
       idx.push(b-4,b-3,b,b-4,b,b-1)
     }
   }
 }
 for(const [x,y,len,spread,n] of [[-2.32,-5.83,2.53,1.17,44],[-3.55,-49.9,3.6,1.23,40],
   [2.61,-39.8,2.45,.51,17],[-2.29,-32.91,3.13,.59,19],[-2.7,-14.39,1.52,.61,15],
   [-3.01,-44.28,2.21,.78,21],[2.21,-47.4,1.5,.84,15],[-2.67,-25.5,2.16,.74,19]]){
   for(let i=0;i<n;i++){
     const p=(rand()-.5)*2*len,X=x+sin(p*2.3)*.21-Math.sign(x)*spread*rand(),Y=y+p
     const base=rand()*6.28,count=3+rand()*8
     for(let j=0;j<count;j++){
       const u=X+(rand()-.5)*.39,w=Y+(rand()-.5)*.63
       if(bed.height(u,w)<-.011)continue
       folded(u,w,.031+.052*rand(),base+5.33*rand(),.001+.009*rand()**2)
     }
   }
 }
 const leafTriangles=(idx.length-startFall)/3
 for(const [x,from,to] of [[-3.2,-50,-39.3],[-2.19,-35.5,-28],[2.56,-40.5,-27],[-2.67,-14.7,-9.1]]){
   for(let i=0;i<88;i++){
     const y=from+(to-from)*rand(),k=x+(x===-3.2?.019*(y+45):0)-Math.sign(x)*(.21+.23*rand())
     for(let j=0;j<5;j++){
       const X=k+.21*(rand()-.5),Y=y+.33*(rand()-.5),z=bed.height(X,Y)
       if(z>-.01)stone(X,Y,z,.012+.044*rand()**2)
     }
   }
 }
 stats.windrow={leafTriangles,edgeTriangles:(idx.length-startFall)/3-leafTriangles}
