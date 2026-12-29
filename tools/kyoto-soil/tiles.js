// World-space 4 m pages. Empty pages are cached too. Road and cross-street
// profiles share a continuous centreline, independent of the page seed.
export function roadNetwork(city){
 const bins=new Map()
 for(const [width,path] of [...city.roads,...city.alleys.map(p=>[2.3,p]),...city.shopdoors.map(p=>[2,p])]){
   for(let j=1;j<path.length;j++){
     const [x,y]=path[j-1],[X,Y]=path[j]
     const a=x-211,b=260-y,c=X-211,d=260-Y
     const length=Math.hypot(c-a,d-b)
     if(length<.01)continue
     const reach=.5*width+1.4
     const seg={a,b,dx:(c-a)/length,dy:(d-b)/length,length,width}
     for(let v=Math.floor((Math.min(b,d)-reach)/4);v<=Math.floor((Math.max(b,d)+reach)/4);v++)
       for(let u=Math.floor((Math.min(a,c)-reach)/4);u<=Math.floor((Math.max(a,c)+reach)/4);u++){
         const key=u+4096*v
         if(!bins.has(key))bins.set(key,[])
         bins.get(key).push(seg)
       }
   }
 }
 function profile(x,y,group,out){
   let lane=0,crown=0,margin=0,cut=0
   for(let i=0;i<group.length;i++){
     const s=group[i],u=x-s.a,v=y-s.b,t=u*s.dx+v*s.dy,e=u*s.dy-v*s.dx
     const edge=s.width*.5-Math.abs(e),end=Math.min(t,s.length-t)
     if(edge< -1||end< -1)continue
     const fade=Math.min(1,1+end,1+edge)
     margin=Math.max(margin,fade*Math.max(0,1-Math.abs(edge-.54)*.72))
     lane=Math.max(lane,fade)
     if(s.width<3.4||edge<0||end<0)continue
     const side=e+.124*Math.sin(.66*x+.43*y)+.035*Math.sin(3.4*y-1.7*x)
     const rut=Math.abs(Math.abs(side)-.733)
     if(rut>.435)continue
     const grain=Math.sin(x*16.3-7.1*y)*Math.sin(y*18.6+4.7*x)
     const flow=Math.max(0,.49+.34*Math.sin(x*.86+y*1.24)+.32*Math.sin(2.38*x-.68*y+e*8)+.27*Math.sin(x*.43-y*2.08)+.14*grain)
     const w=Math.max(0,1-Math.abs(rut-.172+.044*grain+.032*Math.sin(t*1.36-e*4))*6.65)
     const move=Math.min(1,end*.62,edge*2)
     crown=Math.max(crown,w*w*(.045+.02*grain)*flow*move)
     cut=Math.max(cut,Math.max(0,1-rut*8)*flow*move)
   }
   out[0]=lane;out[1]=crown;out[2]=margin;out[3]=cut
 }
 return {bins,profile}
}
export function soilChunk(i,j,network,bed){
 const X=i*4,Y=j*4,group=network.bins.get(i+j*4096)||[]
 const v=[],idx=[],s=[0,0,0,0]
 let seed=Math.imul(i,211901)^Math.imul(j,374761393)^2561
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const add=(x,y,z,nx,ny,nz,h,t,m)=>{v.push(x,y,z,nx,ny,nz,h,t,m);return v.length/9-1}
 // Positive, eroded lips return into the untouched road. Negative parts
 // stay submerged in the base surface. A shared halo determines normals.
 let ridge=0,rocks=0,leaves=0
 if(group.some(s=>s.width>=3.4)){
   const width=67,q=new Float32Array(width*width)
   let high=0
   for(let b=-1;b<=65;b++)for(let a=-1;a<=65;a++){
     network.profile(X+a/16,Y+b/16,group,s)
     q[a+1+(b+1)*width]=s[1]
     if(s[1]>.003)high++
   }
   if(high){
     const ids=new Int32Array(q.length).fill(-1)
     function vertex(k){
       if(ids[k]>=0)return ids[k]
       const x=X+(k%width-1)/16,y=Y+((k/width|0)-1)/16,z=bed.height(x,y)
       const h=q[k]*Math.min(1,Math.max(0,(z+.009)*66))-.003
       return ids[k]=add(x,y,z+h,8*(q[k-1]-q[k+1]),8*(q[k-width]-q[k+width]),1,h,.5,3)
     }
     for(let b=0;b<64;b++)for(let a=0;a<64;a++){
       const k=a+1+(b+1)*width
       if(Math.max(q[k],q[k+1],q[k+width],q[k+width+1])<.0029)continue
       const l=vertex(k),m=vertex(k+1),n=vertex(k+width),o=vertex(k+width+1)
       idx.push(l,m,n,n,m,o)
     }
     ridge=idx.length/3
   }
 }
 const tau=2*Math.PI
 for(let g=0;g<32;g++){
   const x0=X+.17+3.66*r(),y0=Y+.17+3.66*r()
   network.profile(x0,y0,group,s)
   const leaf=g%5===0,cluster=.5+.5*Math.sin(x0*1.06-y0*.78)*Math.sin(.43*y0+1.48*x0)
   if(r()>.28+.41*s[2]+.29*cluster-.2*s[3])continue
   const count=1+Math.floor(r()**2*(leaf?8:16))
   for(let k=0;k<count;k++){
     const x=x0+(r()-.5)*.33,y=y0+(r()-.5)*.32
     let z=bed.height(x,y)
     if(z<.009||bed.blocked?.(x,y)||bed.wetAt?.(x,y)>.035)continue
     network.profile(x,y,group,s)
     z+=Math.max(0,s[1]-.003)
     const a=r()*tau,c=Math.cos(a),d=Math.sin(a),t=r()
     const R=leaf?.028+.042*r():.006+(.03+.022*s[2])*r()**3
     const H=leaf?.003:.38*R
     const slopeX=(bed.height(x+R,y)-z)/R,slopeY=(bed.height(x,y+R)-z)/R
     if(Math.abs(slopeX)+Math.abs(slopeY)>.65)continue
     const type=leaf?5:4
     const hub=add(x,y,z+H,-slopeX,-slopeY,1,H,t,type)
     const n=leaf?14:7
     for(let b=0;b<n;b++){
       let l=Math.cos(b*tau/n),m=Math.sin(b*tau/n)
       const rad=leaf?(b%2?.46+.12*r():(.7+.34*l)*(.88+.22*r())):(.67+.33*r())
       const u=l*rad*R,w=m*rad*R*(leaf?.72:.82),dx=c*u-d*w,dy=d*u+c*w
       const rim=leaf?.002+.009*l*l:H*(.45+.31*r())
       const base=z+slopeX*dx+slopeY*dy
       add(x+dx,y+dy,base+rim,dx/R,dy/R,leaf?2.5:1.16,rim,t,type)
       add(x+dx*1.17,y+dy*1.17,base-.005,1.13*dx/R,1.13*dy/R,.2,-.005,t,type)
       const h=hub+1+2*b,f=hub+1+2*((b+1)%n)
       idx.push(hub,h,f,h,h+1,f,f,h+1,f+1)
     }
     if(leaf)leaves++;else rocks++
   }
 }
 const nv=v.length/9,ni=idx.length,data=new ArrayBuffer(8+v.length*4+ni*4)
 new Uint32Array(data,0,2).set([nv,ni])
 new Float32Array(data,8,v.length).set(v);new Uint32Array(data,8+4*v.length).set(idx)
 return {data,ni,ridge,leaves,rocks}
}
export function soilStore(network,bed,upload,stats){
 const pages=new Map()
 const m=stats.soilTiles={made:0,deleted:0,bytes:0,peak:0,active:0,drawn:0,triangles:0,rocks:0,leaves:0,ridge:0}
 function update(eye){
   const [x,y,z]=eye,u=Math.floor(x/4),v=Math.floor(y/4),jobs=[]
   const active=z-bed.height(x,y)<30
   for(const [key,p] of pages){
     if(!active||Math.hypot(p.x-x,p.y-y)>23){
       if(p.gpu){p.gpu.dispose();m.bytes-=p.gpu.byteLength}
       pages.delete(key);m.deleted++
     }
   }
   if(active)for(let j=v-5;j<=v+5;j++)for(let i=u-5;i<=u+5;i++){
     const key=i+j*4096,d=Math.hypot(i*4+2-x,j*4+2-y)
     if(d<20&&!pages.has(key))jobs.push({key,i,j,d})
   }
   jobs.sort((a,b)=>a.d-b.d)
   let built=0
   for(const {key,i,j,d} of jobs){
     if(built>=6&&d>7)break
     const {data,ni,rocks,leaves,ridge}=soilChunk(i,j,network,bed)
     const gpu=ni?upload(data):null
     pages.set(key,{x:i*4+2,y:j*4+2,gpu,ni,rocks,leaves,ridge})
     if(gpu)m.bytes+=gpu.byteLength
     built++;m.made++
   }
   m.peak=Math.max(m.peak,m.bytes);m.active=pages.size;m.pending=jobs.length-built
   return pages
 }
 return {update,pages}
}
