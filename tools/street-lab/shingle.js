 // Spend exactly the former nine bed random draws here. The later grass,
 // sedge and drain placements must not drift when the stone shape changes.
 function stone(x,y,z,r){
   const m=19*32+Math.floor(2+rand()*26)
   const a=rand()*6.28,s=rand()*.41+.52
   const C=cos(a),S=sin(a),start=v.length/9
   const high=r*(.14+.25*s)
   const dx=(bed.height(x+r,y)-bed.height(x-r,y))*.5
   const dy=(bed.height(x,y+r)-bed.height(x,y-r))*.5
   for(let j=0;j<6;j++){
     const l=cos(1.0472*j),t=sin(1.0472*j)
     const e=.68+.45*rand(),u=(l*C-t*s*S)*e,w=(l*S+t*s*C)*e
     const X=l*C-t*S,Y=l*S+t*C
     put(x+r*u*.67,y+r*w*.67,z+high*(.78+.22*l)+.67*(dx*u+dy*w),
       X*.27-dx/r,Y*.27-dy/r,1,.5+.35*l,.5+.35*t,m)
     put(x+r*u,y+r*w,z+dx*u+dy*w-r*.24,X,Y,.25,.5+.5*l,.5+.5*t,m)
     const k=start+j*2,b=start+(j+1)%6*2
     idx.push(k,k+1,b,b,k+1,b+1)
     if(j>0&&j<5)idx.push(start,k,b)
   }
 }
