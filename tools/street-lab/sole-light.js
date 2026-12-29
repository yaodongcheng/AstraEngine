// Cluster the skinned sole along the ankle-to-toe axis. Keep the motion
// solver and the floor sampler read-only, including on stepped thresholds.
function sampleSoles(actor,rig,floor,out){
 const c=Math.cos(actor.angle),s=Math.sin(actor.angle)
 for(let i=0;i<2;i++){
   const ankle=rig.world[7+i],toe=rig.world[23+i]
   const u=toe[12]-ankle[12],v=toe[14]-ankle[14],length=Math.hypot(u,v)
   const dx=length>1e-6?u/length:0,dy=length>1e-6?v/length:1
   const low=[Infinity,Infinity,Infinity]
   rig.sole(i,(x,y,z)=>{
     const t=(x-ankle[12])*dx+(y-ankle[14])*dy
     const j=t<.04?0:t<.13?1:2
     low[j]=Math.min(low[j],z)
   })
   for(let j=0;j<3;j++){
     const t=j*.09-.005
     const x=ankle[12]+dx*t,y=ankle[14]+dy*t
     const X=actor.x-s*x+c*y,Y=actor.y+c*x+s*y,Z=floor(X,Y)
     const gap=Math.max(0,actor.z+low[j]-Z)
     const k=12*i+4*j
     out[k]=X;out[k+1]=Y;out[k+2]=Z;out[k+3]=Math.exp(-gap*19)
   }
 }
 return out
}
