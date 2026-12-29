 // Small fans of washed-out material collect on a few stretches of road,
 // with fragments left at the sides of wheel channels. Separate RNG stream.
 const washStart=idx.length
 seed=76591
 for(let i=0;i<294;i++){
   const side=rand()<.5?1:-1
   const cross=i%4===1,along=cross?-17+rand()*30:-53+rand()*59
   const route=cross?-21.24+.43*sin(.46*along):-.22+.39*sin(1.2+along*.164)+.24*sin(along*.308)+.065*sin(along*.83)
   const edge=rand()>.44
   const lateral=(edge?1.43+rand()*1.48:.49+Math.round(rand())*.392)*side+route
   const size=.01+.031*rand()**2,span=rand()*.6+.16
   const count=5+rand()*17
   for(let j=0;j<count;j++){
     const u=lateral+(.23+span*.22)*(rand()-.5)*(edge?1:.54),w=along+span*(rand()-.5)
     const x=cross?w:u,y=cross?u:w,z=bed.height(x,y)
     if(z<-.011)continue
     stone(x,y,z,size*(.3+1.41*rand()**2))
   }
 }
 // Broken stalks carried out of the work area. Sample the bed at each end
 // and bend at the central node. The ends can disappear under silt.
 function straw(x,y,a,len,w,mat){
   const start=v.length/9,c=cos(a),s=sin(a)
   const bend=(rand()-.5)*.38
   for(let k=0;k<3;k++){
     const u=x+k*len*c-(k===2?s*bend*len:0),l=y+k*len*s+(k===2?c*bend*len:0)
     const d=w*[.55,1,.33][k],z=bed.height(u,l)+(k===1?.006:.001)
     put(u-s*d,l+c*d,z,-s*.42,c*.42,.88,0,k*.5,mat)
     put(u+s*d,l-c*d,z,s*.42,-c*.42,.88,1,k*.5,mat)
     const j=start+k*2
     if(k)idx.push(j-2,j-1,j,j,j-1,j+1)
   }
 }
 for(let i=0;i<158;i++){
   const y=-53+rand()*57,x=(rand()<.5?-1:1)*(.9+1.96*rand())
   const a=rand()*6.283
   for(let j=0,n=rand()*13;j<n;j++){
     const X=x+(rand()-.5)*.43,Y=y+(rand()-.5)*.77
     if(bed.height(X,Y)<-.009)continue
     straw(X,Y,a+2.78*(rand()-.5),.012+rand()*.071,.0014+.003*rand(),20*32+Math.floor(31*rand()))
   }
 }
 stats.wash={triangles:(idx.length-washStart)/3}
