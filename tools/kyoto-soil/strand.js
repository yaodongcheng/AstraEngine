// Keep washed gravel on the exposed side. The dry end of the swash line
// drifts slowly along a bank and is independent of the page boundaries.
export function shoreLitter(X,Y,bed,add,idx){
 const tau=Math.PI*2
 let seed=Math.imul(X,1831565813)^Math.imul(Y,2654435761)^81441
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let stones=0,blades=0
 if(bed.bank(X+2,Y+2)>9||bed.bank(X+2,Y+2)<-4)return {stones,blades}
 for(let k=0;k<93;k++){
   const x=X+4*r(),y=Y+4*r(),d=bed.bank(x,y)
   if(d<.79||d>5.2||bed.blocked(x,y))continue
   if(d>4.1&&r()<.76)continue
   const band=1.7+.61*Math.sin(.71*x-.62*y)+.33*Math.cos(x*1.8+1.14*y)
   const wash=Math.max(0,1-Math.abs(d-band)*.72)
   const roots=.5+.5*Math.sin(x*1.19-.59*y)*Math.sin(.82*y+.43*x)
   // A few fans of arched blades. Ground contact is buried by 8 mm.
   if(roots>.62&&k<46&&r()<.6){
     const h=.065+.19*r(),hue=r()
     for(let b=0;b<13;b++){
       const a=tau*r(),l=Math.cos(a),m=Math.sin(a),H=h*(.55+.64*r())
       const ox=x+.043*l*r(),oy=y+.043*m*r(),oz=bed.height(ox,oy)-.008
       const lean=.32+.89*r(),w=.006+.008*r()
       const at=(side,along,high)=>{
         const f=H*lean*along
         return add(ox+l*f+side*m*w+.16*f,oy+m*f-side*l*w,oz+H*high,-l,-m,.28+high,H*high,hue,7)
       }
       const i=at(-1,0,0)
       at(1,0,0);at(-.54,.21,.63);at(.54,.21,.63);at(0,1,.82+.24*r())
       idx.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4)
       blades++
     }
   }
   if(r()>.032+.63*wash*roots)continue
   const count=3+Math.floor(r()*10),size=.013+.061*r()**2
   for(let n=0;n<count;n++){
     const u=x+(r()-.5)*.59,v=y+(r()-.5)*.53
     if(bed.bank(u,v)<.79||bed.blocked(u,v))continue
     const R=size*(n?.21+.57*r():1.24)
     const a=r()*tau,c=Math.cos(a),s=Math.sin(a),H=R*(.21+.29*r()),t=r()
     const z0=bed.height(u,v)
     const hub=add(u,v,z0+H,0,0,1,H,t,6)
     for(let j=0;j<8;j++){
       const f=tau*j/8,L=Math.cos(f)*(.78+.44*r()),M=Math.sin(f)*(.52+.28*r())
       const dx=c*L-s*M,dy=c*M+s*L,oz=bed.height(u+R*dx,v+R*dy)
       add(u+.71*R*dx,v+.71*R*dy,oz+.65*H,dx,dy,.9,H*.65,t,6)
       add(u+R*dx,v+R*dy,oz-.006,dx,dy,.12,-.006,t,6)
       const a0=hub+1+j*2,b0=hub+1+(j+1)%8*2
       idx.push(hub,a0,b0,a0,a0+1,b0,b0,a0+1,b0+1)
     }
     stones++
   }
 }
 return {stones,blades}
}
