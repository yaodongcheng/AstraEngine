// Non-colliding centimetre-scale visual dressing. Same positions and normals
// through all passes. Road surface and avatar continue to use the same sampler.
function streetVerge(bed){
 let seed=47381
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {sin,cos,abs}=Math
 const v=[],idx=[]
 function put(x,y,z,nx,ny,nz,u,w,m){
    const i=v.length/9
    v.push(x,y,z,nx,ny,nz,u,w,7168+m)
    return i
 }
 function stone(x,y,z,r){
    const m=19*32+Math.floor(2+rand()*26)
    const a=rand()*6.28,s=rand()*.46+.35
    const crown=put(x,y,z+r*.43,0,0,1,.5,.5,m)
    for(let i=0;i<6;i++){
      const px=cos(a+1.0472*i),py=sin(a+1.0472*i),width=r*(.67+.4*rand())
      put(x+px*width,y+py*width*s,z-r*.12,px,py,.7,.5+.5*px,.5+.5*py,m)
      idx.push(crown,crown+1+i,crown+1+(i+1)%6)
    }
 }
 function shoots(x,y,z,scale){
   const family=rand()*.67
   for(let i=0;i<18;i++){
    const a=rand()*6.283,c=cos(a),s=sin(a),reach=rand()*scale*.58
    const m=15*32+Math.floor(31*(family+.33*rand()))
    const h=scale*(.35+rand()*.83)-reach*.38,b=.002+rand()*.005
    const X=x+c*reach*.52,Y=y+s*reach*.52
    const j=put(X-s*b,Y+c*b,z-.022,c,s,.25,0,0,m)
    put(X+s*b,Y-c*b,z-.022,c,s,.25,1,0,m)
    put(X+c*reach*.43-s*b*.62,Y+s*reach*.43+c*b*.62,z+.66*h,c,s,.49,0,.6,m)
    put(X+c*reach*.43+s*b*.62,Y+s*reach*.43-c*b*.62,z+.66*h,c,s,.49,1,.6,m)
    put(X+c*reach*1.24,Y+s*reach*1.24,z+h,c,s,.89,.5,1,m)
    idx.push(j,j+1,j+2,j+2,j+1,j+3,j+2,j+3,j+4)
   }
 }
 for(let i=0;i<1820;i++){
   const y=rand()*61-54
   const side=rand()>.5?1:-1
   const shoulder=rand()>.33
   const line=-.22+.39*sin(1.2+y*.164)+.24*sin(y*.308)+.065*sin(y*.83)
   const x=shoulder?side*(1.74+rand()*1.62):line+side*(.28+.91*rand())
   for(let j=0,n=rand()*9;j<n;j++){
     const X=x+.33*(rand()-.5),Y=y+.57*(rand()-.5)
     const z=bed.height(X,Y)
     if(z<-.009)continue
     stone(X,Y,z,(.006+.049*rand()**2)*(shoulder?1:.72))
   }
 }
 for(let i=0;i<140;i++){
   const y=rand()*61-54,x=(rand()>.5?1:-1)*(2.71+.72*rand())
   if(abs(y+21)<3.6||abs(y+47)<1.6||abs(y+5)<2.)continue
   for(let j=0,n=rand()*11;j<n;j++){
     const X=x+.46*(rand()-.5),Y=y+1.07*(rand()-.5)
     const z=bed.height(X,Y)
     if(z>-.009)shoots(X,Y,z,.047+.205*rand()**2)
   }
 }
 const page=upload(new Float32Array(v),new Uint32Array(idx))
 stats.verge={bytes:page.byteLength,triangles:idx.length/3}
 return [[{pose:[0,0,0,1],rotation:[1,0]},page,[0,idx.length]]]
}
