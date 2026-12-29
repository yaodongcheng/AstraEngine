// Elongated deposits in silt along the actual centreline, with broken stems.
export function deposits(X,Y,group,network,bed,add,idx,marks){
 let seed=Math.imul(X,27703)^Math.imul(Y,343997)^471
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let chips=0,straw=0,curbs=0
 const s=[]
 for(let n=0;n<62;n++){
   const x0=X+4*r(),y0=Y+4*r()
   network.profile(x0,y0,group,s)
   if(s[0]<.5||r()>.13+.78*s[2]+.56*s[4])continue
   const length=.22+.63*r(),dx=s[5],dy=s[6]
   const grass=n%4===0,size=.012+.032*r()**2
   for(let i=0,N=3+11*r();i<N;i++){
     const a=(r()-.5)*length,b=(r()-.5)*.27
     const x=x0+a*dx-b*dy,y=y0+a*dy+b*dx
     const z=bed.height(x,y)
     if(z<-.009||bed.blocked(x,y)||bed.wetAt(x,y)>.37)continue
     network.profile(x,y,group,s)
     if(s[3]>.3)continue
     const h=z+Math.max(0,s[1]-.003),t=r(),q=r()*6.283,c=Math.cos(q),d=Math.sin(q)
     if(grass){
       const L=.013+.066*r(),w=.0019+.0026*r(),bend=(r()-.5)*.019
       let j
       for(let l=-1;l<=1;l++){
         const f=l?0:bend,u=x+c*L*l-d*f,v=y+d*L*l+c*f
         const m=bed.height(u,v)+Math.max(0,h-z)+(l?.001:.005)
         j=add(u-d*w,v+c*w,m,-d,c,1,.004,t,8)
         add(u+d*w,v-c*w,m,d,-c,1,.004,t,8)
         if(l>=0)idx.push(j-2,j-1,j,j,j-1,j+1)
       }
       straw++
     }else{
       const R=size*(.33+1.24*r()**2),H=R*(.21+.34*r())
       const k=add(x,y,h+H,0,0,1,H,t,4)
       marks.push(x,y,R*2.26+.009,182)
       for(let j=0;j<6;j++){
         const l=Math.cos(j*1.0472)*(.79+.41*r()),m=Math.sin(j*1.0472)*(.48+.38*r())
         const u=l*c-m*d,v=l*d+m*c,b=k+j+1
         add(x+R*u,y+R*v,h-.002,u,v,.84,-.002,t,4)
         idx.push(k,b,k+(j+1)%6+1)
       }
       chips++
     }
   }
 }
 // Respect original plot entrances. Work in segment metres so curved roads
 // keep the same pitch and negative tile coordinates remain deterministic.
 for(const s of group){
   if(s.width<5)continue
   for(const side of [-1,1]){
     const e=side*(s.width*.5-.67)
     const centre=(X+2-s.a)*s.dx+(Y+2-s.b)*s.dy
     for(let k=Math.floor((centre-3)/.36);k*.36<centre+3;k++){
       const u=.36*k
       if(u<3||u>s.length-3)continue
       const offset=e+.042*Math.sin(k*.25)+.026*Math.cos(k*1.28)
       const x=s.a+u*s.dx+offset*s.dy,y=s.b+u*s.dy-offset*s.dx
       if(x<X||x>=X+4||y<Y||y>=Y+4)continue
       const z=bed.height(x,y)
       if(z<.01||bed.blocked(x,y)||bed.wetAt(x,y)>.048)continue
       if(group.some(t=>t!==s&&Math.abs((x-t.a)*t.dy-(y-t.b)*t.dx)<t.width*.5+.63))continue
       const patch=.49+.29*Math.cos(.195*u+side*3.7+s.a)+.24*Math.sin(.81*u+.79*s.b+side)
       if(patch<.42||r()<.11)continue
       const c=r(),H=(.059+.073*r())*patch,L=.115+.061*r(),W=.063+.049*r()
       const hub=add(x,y,z+H,0,0,1,H,c,9)
       for(let b=0;b<8;b++){
         const a=(b+.5)*Math.PI*.25
         const f=Math.cos(a),g=Math.sin(a)
         const dx=Math.sign(f)*Math.abs(f)**.48*L*(.83+.24*r())
         const dy=Math.sign(g)*Math.abs(g)**.54*W*(.77+.39*r())
         const v=dx*s.dx+dy*s.dy,w=dx*s.dy-dy*s.dx
         const h=H*(.63+.31*r())
         add(x+.82*v,y+.82*w,z+h,v/L,w/W,1.7,h,c,9)
         add(x+v,y+w,bed.height(x+v,y+w)-.018,v/L,w/W,.24,-.018,c,9)
         const l=hub+1+2*b,m=hub+1+2*((b+1)%8)
         idx.push(hub,m,l,m,m+1,l,l,m+1,l+1)
       }
       for(let i=-1;i<=1;i++)marks.push(x+i*L*.64*s.dx,y+i*L*.64*s.dy,W*1.72,223)
       curbs++
     }
   }
 }
 return {chips,straw,curbs}
}
