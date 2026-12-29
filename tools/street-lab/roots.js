 // Visible root collars at the two street maples. Cross sections follow
 // grade from inside the trunk to where the root goes back under the clay.
 const startRoot=idx.length
 seed=123097
 for(const [X,Y,size] of [[-2.31,-5.83,1.32],[-4.35,-50.46,.76]]){
   for(let j=0;j<11;j++){
     const a=j*2.4+.36*rand(),c=cos(a),s=sin(a),bend=.45*(rand()-.5)
     const span=(.83+rand()*.62)*size,breadth=size*(.1+.121*rand())
     const phase=rand()*6.28,mat=19*32+Math.floor(rand()*24)
     for(let i=0;i<=18;i++){
       const t=i/18,d=(.17*size+t*span)
       const off=sin(phase+8*t)*bend*t
       const r=breadth*(1.-.87*t)*(.85+.23*sin(phase+15*t))
       for(let l=0;l<=8;l++){
         const angle=(l/8-.5)*3.73,u=sin(angle),w=cos(angle)
         const x=X+c*d-s*(off+u*r),y=Y+s*d+c*(off+u*r)
         const z=bed.height(x,y)-.018+.021*sin(phase+t*8)*t-.043*t**5
         const h=r*(.91-.73*t)*(.96+.16*sin(l*4.81+phase+6*t))+.26*size*(1-t)**5
         const k=put(x,y,z+h*w,-s*u+c*.21*(1-t),c*u+s*.21*(1-t),w,4.+d,l/8,mat)
         if(i&&l)idx.push(k-10,k-1,k,k-10,k,k-9)
       }
     }
   }
 }
 stats.windrow.roots=(idx.length-startRoot)/3
