// Local damped surface wave field. Heights in metres. Only the rain
// channels tile. Foot contacts and the zero-flux banks stay in world space.
export function shoeWater(depth){
 const n=256,cell=1.92/n,rate=120,len=n*n
 let x0=0,y0=0,life=0,rest=0,elapsed=0,contacts=[],revision=0
 let h=new Float32Array(len),prev=h.slice()
 const c=h.slice(),friction=h.slice(),wet=new Uint32Array(len)
 let count=0
 function move(x,y,level){
   const a=Math.round(x/cell)-128,b=Math.round(y/cell)-128
   const dx=a-x0,dy=b-y0
   if(life&&Math.max(Math.abs(dx),Math.abs(dy))<40)return
   // Recenter only on a new contact. Keep earlier waves at their
   // original position, shedding the outer edge instead of wrapping.
   for(const v of [h,prev]){
     if(life&&Math.abs(dx)<n&&Math.abs(dy)<n){
       const start=dy>0?0:n-1,step=dy>0?1:-1
       for(let j=start;j>=0&&j<n;j+=step){
         const k=j*n,row=(j+dy)*n
         if(row<0||row>=len){v.fill(0,k,k+n);continue}
         v.copyWithin(k+Math.max(0,-dx),row+Math.max(0,dx),row+n+Math.min(0,dx))
         if(dx>=0)v.fill(0,k+n-dx,k+n)
         else v.fill(0,k,k-dx)
       }
     }else v.fill(0)
   }
   for(const v of [h,prev]){
     v.fill(0,0,n);v.fill(0,len-n)
     for(let j=n;j<len;j+=n)v[j]=v[j-1]=0
   }
   x0=a;y0=b;count=0
   for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
     const k=j*n+i,x=(a+i+.5)*cell,y=(b+j+.5)*cell
     const d=depth(x,y,level)
     // Small-scale shoaling over silt. Bound the wave Courant number
     // below 0.61, including the deepest drain.
     const t=.88+.2*Math.sin(63*x+24*y)*Math.cos(45*y-13*x)+.12*Math.sin(113*y+76*x)
     c[k]=d>.001?Math.min(.37,9.81*d*t/(rate*cell)**2):0
     if(c[k])wet[count++]=k
     else h[k]=prev[k]=0
     const edge=Math.min(1,Math.min(i,j,n-1-i,n-1-j)/24)
     friction[k]=.975-.105*Math.max(0,1-d/.008)-.33*(1-edge)**2
   }
 }
 const beads=[]
 function shed(x,y,angle,speed,side,lifting){
   const cos=Math.cos(angle),sin=Math.sin(angle)
   const count=lifting?7:15
   let seed=(Math.round(x*91)^Math.round(y*501))>>>0
   const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
   for(let i=0;i<count;i++){
     const u=lifting?.1+rand()*.035:rand()*.21-.09
     const sign=(rand()>.5?1:-1)*side,v=sign*(.043+.014*rand())
     const a=x+cos*u-sin*v,b=y+sin*u+cos*v
     const d=depth(a,b,levelAtHit)
     if(d<.0025)continue
     const energy=Math.min(1.35,Math.sqrt(d/.014))*(.62+.23*speed)
     const across=sign*(.14+rand()*.37)*energy
     const forward=(rand()-.48)*.61*energy+(lifting?.46:.04)
     const vx=cos*forward-sin*across,vy=sin*forward+cos*across
     const vz=(.22+rand()*.39)*energy,flight=2*vz/9.81
     const t=elapsed+(lifting?0:.043+.36*u)+rand()*.078
     const size=.00075+.00155*rand()**2
     beads.push({x:a,y:b,t,vx,vy,vz,flight,size})
     if(depth(a+vx*flight,b+vy*flight,levelAtHit)>.001)contacts.push({t:t+flight,x:a+vx*flight,y:b+vy*flight,cos,sin,rx:.009,ry:.009,amount:.63*size})
   }
 }
 let levelAtHit=0
 function hit(x,y,angle,speed,level,side){
   levelAtHit=level
   shed(x,y,angle,speed,side,false)
   move(x,y,level)
   const cos=Math.cos(angle),sin=Math.sin(angle)
   const amp=.0068*Math.min(1.55,.57+.32*speed)
   // Heel, outside edge, ball and two ends of the toe compress in
   // sequence. Release rolls forward, with weaker suction behind the toe.
   function pulse(t,u,v,rx,ry,gain){
     contacts.push({t:elapsed+t,x:x+cos*u-sin*v*side,y:y+sin*u+cos*v*side,
       cos,sin,rx,ry,amount:amp*gain})
   }
   pulse(0,-.068,.004,.023,.017,1.05)
   pulse(.035,-.016,.024,.038,.014,.73)
   pulse(.061,.046,-.005,.034,.024,1.17)
   pulse(.084,.093,-.018,.026,.014,.78)
   pulse(.097,.083,.032,.017,.013,.49)
   // Narrow jets from the open sides of a sandal land a little later.
   pulse(.112,-.035,.08,.012,.015,.48)
   pulse(.152,.076,-.073,.013,.011,.47)
   pulse(.168,-.072,-.057,.016,.012,.26)
   pulse(.196,.1,.045,.015,.012,.43)
   pulse(.075,-.096,.038,.012,.013,.42)
   pulse(.14,-.078,.097,.012,.01,.28)
   pulse(.204,.015,.112,.011,.012,.32)
   life=1.42
 }
 function release(x,y,angle){
   if(!life)return
   const cos=Math.cos(angle),sin=Math.sin(angle)
   contacts.push({t:elapsed,x:x+cos*.084,y:y+sin*.084,cos,sin,rx:.039,ry:.026,amount:-.0045})
   shed(x,y,angle,1,1,true)
   life=1.1
 }
 function press(p){
   const x=p.x/cell-x0-.5,y=p.y/cell-y0-.5
   const r=Math.ceil(3*Math.max(p.rx,p.ry)/cell)
   for(let j=Math.max(1,Math.floor(y)-r);j<=Math.min(n-2,y+r);j++)
    for(let i=Math.max(1,Math.floor(x)-r);i<=Math.min(n-2,x+r);i++){
     const k=j*n+i
     if(!c[k])continue
     const u=cell*((i-x)*p.cos+(j-y)*p.sin)/p.rx
     const v=cell*((j-y)*p.cos-(i-x)*p.sin)/p.ry
     const q=(u*u+v*v)*.5
     if(q>4.5)continue
     // A hollow and a displaced rim, zero integral on open water.
     const z=p.amount*(q-1)*Math.exp(-q)*Math.min(1,8*c[k])
     h[k]+=z;prev[k]+=z
    }
 }
 function advance(dt){
   if(!life)return false
   rest+=Math.min(.08,dt)*rate
   if(rest<1)return false
   while(rest>=1){
     rest--;elapsed+=1/rate;life-=1/rate
     if(life<=0){reset();return true}
     for(let i=beads.length-1;i>=0;i--)if(elapsed>beads[i].t+beads[i].flight)beads.splice(i,1)
     for(let q=contacts.length-1;q>=0;q--)if(contacts[q].t<=elapsed){
       press(contacts[q]);contacts.splice(q,1)
     }
     for(let j=0;j<count;j++){
       const k=wet[j],m=c[k],z=h[k]
       const a=Math.min(m,c[k-1])*(h[k-1]-z)+Math.min(m,c[k+1])*(h[k+1]-z)
       const b=Math.min(m,c[k-n])*(h[k-n]-z)+Math.min(m,c[k+n])*(h[k+n]-z)
       prev[k]=z+friction[k]*(z-prev[k])+a+b
     }
     const v=prev;prev=h;h=v
   }
   revision++
   return true
 }
 function reset(){
   life=rest=elapsed=0;contacts=[];beads.length=0;h.fill(0);prev.fill(0);revision++
 }
 function slopes(pixels){
   // Encode the two horizontal components of the normal in BA.
   const encode=x=>Math.max(0,Math.min(255,Math.round(128+x*(510/(2*cell)))))
   for(let k=0;k<len;k++){
     const z=h[k]
     pixels[k*4+2]=encode((c[k-1]?h[k-1]:z)-(c[k+1]?h[k+1]:z))
     pixels[k*4+3]=encode((c[k-n]?h[k-n]:z)-(c[k+n]?h[k+n]:z))
   }
 }
 function points(dst,level){
   let n=0
   for(const b of beads){
     const t=elapsed-b.t
     if(t<0||t>b.flight||n>=dst.length)continue
     dst[n++]=b.x+t*b.vx;dst[n++]=b.y+t*b.vy
     dst[n++]=level+t*(b.vz-4.905*t);dst[n++]=b.size
   }
   return n/4
 }
 return {hit,release,reset,advance,slopes,points,get revision(){return revision},
   get origin(){return [x0*cell,y0*cell]},get active(){return life>0},
   get height(){return h},get bytes(){return 5*len*4}}
}
