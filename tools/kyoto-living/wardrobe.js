import {humanoid} from '../kyoto-actor/humanoid.js'
// Original wearable library for the R21 research scene. Tailoring dimensions are
// millimetres in the N bind pose. Vertex streams leave this file in metres.
// The compiler runs once per page, never per occupant or animation frame.
export function wardrobe(human,distinct=false,rites=false,yoke=false,locks=false,parasols=false,carrySilk=false,makeWares=null){
 const {sin,cos,PI,max,min,abs,hypot,round}=Math,tau=2*PI
 const slots={head:'发式与头具',face:'面具',beard:'胡须',neck:'围领',torso:'外衣与胴',sleeves:'衣袖',skirt:'下装',shoulder:'肩甲',arms:'手甲',legs:'胫甲',feet:'足具',back:'背负',waist:'腰饰',weapon:'兵器',tool:'手持物'}
 slots.fixture='坐卧具与作业台'
 // The carrier is an extra rigid assembly in the same actor draw. It is
 // not an alternative hand tool and is never offered by the fitting room.
 if(yoke)Object.defineProperty(slots,'yoke',{value:'货担'})
 if(carrySilk)Object.defineProperty(slots,'sling',{value:'绢绳'})
 const names=human.index
 if(human.n!==68||human.up!=='Z'||human.forward!=='+Y'||human.unit!==1)throw Error('R21 wardrobe requires Astra 68')
 const dark=0x2a2221,ink=0x23252a,iron=0x49484b,brass=0xb09054,red=0x8d3b2c,rope=0xb89b69,linen=0xc0af91,teal=0x355257,wood=0x865738,bamboo=0xa8814c,indigo=0x353c50
 const rgb=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]
 const sub=(a,b)=>a.map((x,i)=>x-b[i])
 const mul=(a,t)=>a.map(x=>x*t)
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
 const unit=a=>mul(a,1/(hypot(...a)||1))
 const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
 const sat=x=>max(0,min(1,x))
 const spine=([,,z])=>z>1140?['spine_01','spine_03',sat((z-1140)/180)]:['pelvis','spine_01',sat((z-940)/210)]
 const skirt=([x,,z])=>z>=995?spine([0,0,z]):['pelvis',x<0?'thigh_l':'thigh_r',sat((975-z)/150)*(.58+.38*sat(abs(x)/200))]
 const parts=[],byId=new Map()
 // Scratch space is shared by compiles, never by a returned mesh. Preserve
 // double precision through normal accumulation, then round once on output.
 let workV=new Float64Array(18*2048),workI=new Uint32Array(3*4096)
 function piece(slot,id,name,build,meta={}){
  const lods=[0,1,2].map(lod=>{
   let v=workV,i=workI,V=0,I=0
   const count=n=>max(3,round(n*[1,.62,.35][lod]))
   // Each panel keeps its own UVs and normals along hems. Ring surfaces
   // duplicate the seam for UVs only. Weld normals across that seam.
   function panel(m,n,material,color,joint,pos,wrap=false,top=false,base=false){
    const start=V/18,c=rgb(color)
    const end=V+18*(m+1)*(n+1),limit=I+6*m*n+3*(+top+ +base)*(m-2)
    if(v.length<end){
     workV=new Float64Array(max(end,v.length*2))
     workV.set(v);v=workV
    }
    if(i.length<limit){
     workI=new Uint32Array(max(limit,i.length*2))
     workI.set(i);i=workI
    }
    for(let y=0;y<=n;y++)for(let x=0;x<=m;x++){
     const u=x/m,t=y/n,p=pos(u,t),q=start+y*(m+1)+x
     const bind=typeof joint==='function'?joint(p):joint
     const one=typeof bind==='string'
     const gain=p[3]??1
     v[V++]=p[0]*.001;v[V++]=p[1]*.001;v[V++]=p[2]*.001
     v[V++]=0;v[V++]=0;v[V++]=0;v[V++]=p[5]??u;v[V++]=p[4]??t;v[V++]=material
     v[V++]=names[one?bind:bind[0]];v[V++]=names[one?bind:bind[1]];v[V++]=one?0:bind[2]
     v[V++]=min(1,c[0]*gain);v[V++]=min(1,c[1]*gain);v[V++]=min(1,c[2]*gain)
     // Hair only. The renderer routes this value to the hairline shader
     // instead of using it to displace a blinking eyelid.
     v[V++]=0;v[V++]=0;v[V++]=material===36?p[6]??0:0
     if(x*y){i[I++]=q-m-2;i[I++]=q-m-1;i[I++]=q;i[I++]=q;i[I++]=q-1;i[I++]=q-m-2}
    }
    if(wrap)seams.push([start,m,n])
    if(top||base){
     const q=start+n*(m+1)
     for(let k=1;k<m-1;k++){
      if(top){i[I++]=q;i[I++]=q+k;i[I++]=q+k+1}
      if(base){i[I++]=start;i[I++]=start+k+1;i[I++]=start+k}
     }
    }
   }
   const seams=[]
   function ring(mat,color,joint,profile,sides=20,shape=null){
    // Profile rows bottom to top as [z, half-width, half-depth, x, y].
    // Counter-clockwise from the front.
    panel(count(sides),profile.length-1,mat,color,joint,(u,t)=>{
     const k=round(t*(profile.length-1)),[z,w,d=w,x=0,y=0,g=1]=profile[k],a=tau*u
     const p=[x-w*sin(a),y+d*cos(a),z,g]
     return shape?shape(p,a,t,k):p
    },true,profile.at(-1)[1]<4,profile[0][1]<4)
   }
   function rod(mat,color,joint,start,end,r,r2=r,sides=8){
    const a=unit(sub(end,start)),b=unit(cross(abs(a[1])<.9?[0,1,0]:[1,0,0],a)),c=cross(a,b)
    panel(count(sides),1,mat,color,joint,(u,t)=>mix(start,end,t).map((x,k)=>x+(r+(r2-r)*t)*(b[k]*cos(tau*u)+c[k]*sin(tau*u))),true)
   }
   function cord(mat,color,joint,path,r,sides=6){
    // Parallel transport across the path avoids open seams on bent cords.
    const axes=path.map((p,k)=>unit(sub(path[min(k+1,path.length-1)],path[max(0,k-1)])))
    let basis=abs(axes[0][0])>.85?[0,1,0]:[1,0,0]
    const frames=axes.map(a=>{
     const c=unit(cross(a,basis))
     basis=cross(c,a)
     return [basis,c]
    })
    panel(count(sides),path.length-1,mat,color,joint,(u,t)=>{
     const k=round(t*(path.length-1)),[b,c]=frames[k],p=path[k]
     return p.slice(0,3).map((x,j)=>x+(p[3]??r)*(b[j]*cos(tau*u)+c[j]*sin(tau*u)))
    },true)
   }
   function box(mat,color,joint,center,size,angle=0){
    const ca=cos(angle),sa=sin(angle)
    for(let k=0;k<3;k++)for(let sign of [-1,1]){
     panel(1,1,mat,color,joint,(u,t)=>{
      const p=[]
      p[k]=sign*size[k]/2;p[(k+1)%3]=(u-.5)*size[(k+1)%3];p[(k+2)%3]=sign*(t-.5)*size[(k+2)%3]
      return [center[0]+p[0],center[1]+p[1]*ca-p[2]*sa,center[2]+p[2]*ca+p[1]*sa]
     })
    }
   }
   build({panel,ring,cord,rod,box,lod,count})
   for(let j=0;j<I;j+=3){
    const a=i[j]*18,b=i[j+1]*18,c=i[j+2]*18
    const X=v[b]-v[a],Y=v[b+1]-v[a+1],Z=v[b+2]-v[a+2]
    const x=v[c]-v[a],y=v[c+1]-v[a+1],z=v[c+2]-v[a+2]
    const nx=Y*z-Z*y,ny=Z*x-X*z,nz=X*y-Y*x
    for(let k=j;k<j+3;k++){
     const q=18*i[k]
     v[q+3]+=nx;v[q+4]+=ny;v[q+5]+=nz
    }
   }
   for(const [start,m,n] of seams)for(let y=0;y<=n;y++){
    const k=(start+y*(m+1))*18+3
    for(let j=k;j<k+3;j++)v[j]=v[j+m*18]=v[j]+v[j+m*18]
   }
   for(let j=3;j<V;j+=18){
    const f=hypot(v[j],v[j+1],v[j+2])
    if(!f)throw Error('Collapsed panel '+id+' L'+lod)
    for(let k=j;k<j+3;k++)v[k]/=f
   }
   if(!V)throw Error('Empty wearable '+id)
   for(let k=0;k<V;k++)if(!Number.isFinite(v[k]))throw Error('Wardrobe vertex or bone '+id)
   return {v:new Float32Array(v.subarray(0,V)),i:i.slice(0,I)}
  })
  const p={slot,id,name,...lods[0],lods,...meta}
  if(!slots[slot]||byId.has(id))throw Error('Wardrobe slot or id '+id)
  parts.push(p);byId.set(id,p)
 }
 // The N topknot belongs to the main hair shell, not the small tie mesh.
 // A helmet or replacement coiffure must cover the entire skull envelope.
 function scalp({panel,lod},color,high=0,style=''){
  // Polar cut in the bind frame. The ear flares out between 75 and 96
  // degrees. Let it come through under a raised arch, then follow the nape
  // down to two small points. Keep the same temples even in the street LOD.
  // [azimuth in degrees, hairline height, root radius before head shaping]
  const profile=[[0,1619,97],[14,1619,96],[24,1617,96.8],[31,1613,94],[45,1606,88.2],[56,1591,82],
   [63,1579,80],[69,1558,77],[73,1573,77],[78,1582,76],[87,1586,76],
   [95,1582,76],[100,1569,79],[104,1542,80],[110,1529,79],[121,1516,75],
   [134,1508,71],[146,1498,66],[160,1503,69],[171,1497,66],[180,1494,64]]
  const angles=lod===2?[0,14,31,45,56,69,78,95,104,121,146,160,180]:
   [...Array.from({length:14},(_,i)=>4*i),...profile.slice(5).map(p=>p[0])]
  const rows=[13,8,5][lod],segments=(angles.length-1)*(lod?2:4)
  // The parting changes the sweep of the temples and their fine tips,
  // independent of the height of the knot.
  const aged=style==='shiro',man=aged||style==='motodori'||high===.24||high<0
  const part=aged?.24:style==='motodori'?-.25:high===1?.07:high===.45?-.42:high===0?.34:high===.24?.17:-.13
  const peak=(q,c,r)=>Math.exp(-(((q-c)/r)**2))
  function edge(q,t,layer=0,row=-1){
   const f=max(0,cos(q)),b=max(0,-cos(q)),deg=abs(q)*180/PI
   let k=1
   while(k<profile.length-1&&deg>profile[k][0])k++
   const [da,za,ra]=profile[k-1],[db,zb,rb]=profile[k],u=sat((deg-da)/(db-da))
   const fore=sat((67-deg)/13),tip=q-part
   const cut=fore*(2.4*cos(5*tip)-3.8*Math.exp(-120*tip*tip)+1.2*sin(12*q-7*part))
   let line=za+(zb-za)*u+(1-.67*fore)*(1.35*sin(9*q)-1.1*cos(17*q)+.8*sin(27*q))+high*4*b+cut
   let adjust=0
   if(locks){
    // Alternating rises above the brows, a shallow widow's peak and a
    // notch above each temple. The two sides have different root angles.
    const guide=aged?.76:man?.63:.52
    const bays=peak(q,guide-.078,.192)+.83*peak(q,-guide-.05,.163)
    const point=peak(q,part*.39,.141)
    const split=peak(q,part,.071)
    const dip=peak(q,.91,.117)+.84*peak(q,-.89,.132)
    const ragged=.89*sin(12*q+sin(17*q))+.81*sin(26*q+3*part)+.56*cos(43*q-11*part)
    adjust=fore*((aged?3.9:man?1.7:.14)+(aged?9.7:man?7.4:4.8)*bays-
     (man?4.5:5.9)*point+3.4*split-2.8*dip+ragged-cut)
    line+=adjust
   }
   const top=1693+high*10
   if(row>0){
    const root=6.5/(1.51*(top-line))
    t=root+(1-root)*(row-1)/(rows-1)
   }
   const flow=sin(PI*t),grain=sin(4*q-1.2*part)+.4*cos(7*q+.72*t)
   const a=locks?q+(.13*sin(q*2)+.072*grain)*t+.07*t+
    (part*.46+.14*Math.tanh((q-part)*8))*f*flow:q+.12*sin(q*2)*t+.27*t+part*f*flow*.55
   const rise=sin(t*1.51),wave=locks?.74*cos(13*q+2*grain+4*t)+.44*sin(31*q-1.3*grain+2*t)+.35*sin(21*q+4.8*t):
    cos(23*q+4*t)+.6*sin(37*q+2*t)
   const fold=locks?flow*(.028*grain-.063*peak(q,part,.091)-.02*peak(q,-part+.79,.21)):0
   const r=(1+.013*wave+fold)*(1+.087*flow*(1-f))*cos(1.565*t)
   const x=-(90+layer)*r*sin(a)
   const y=(105+layer)*r*cos(a)-5-(12+high*7)*rise
   const dz=(top-line)*rise,z=line+dz+layer*rise+.8*wave+fold*69
   const shrink=locks?fore*(1.44+max(0,adjust)*.52-1.93*peak(deg,41,9)-(lod===2?.63:0)):0
   const radius=ra+(rb-ra)*u+layer+.58*wave+.48*min(dz,max(0,1533-line))-shrink
   const sweep=sat(dz/(39+46*b)),base=1-sweep*sweep*(3-2*sweep)
   const turn=q+sin(q)*(.084*rise+.036*base*sin(9*q)*sweep)
   return [x-base*(x+radius*sin(turn)),y+base*(radius*cos(turn)-y),z,
    locks?.91+.077*wave+.155*flow+.127*grain-.19*peak(q,part,.062):
    .99+.12*wave+.21*sin(PI*t)+.164*cos(11*q-2*t)]
  }
  panel(segments,rows,36,color,'head',(u,t)=>{
   const w=abs(2*u-1)*(angles.length-1),k=min(Math.floor(w),angles.length-2)
   const q=(angles[k]+(w-k)*(angles[k+1]-angles[k]))*(u<.5?-1:1)*PI/180
   const row=round(t*rows),p=edge(q,t,0,row)
   p[5]=sat(.5+q/tau)
   if(row===0)p[6]=1
   return p
  },true,true)
  if(lod===2)return edge
  if(locks){
   // Locks follow the shell along their entire length. Taper and bury
   // both ends of each lifted ridge, vary breadth and local parting.
   const n=lod?19:45
   // A grey swath reads as painted-on gloss at portrait distances.
   // Keep broad locks close in value, splitting out individual hairs.
   const dye=aged?[0x605951,0x514843,0x655e56,0x564841,0x6a645e]:
    [0x423329,0x523c31,0x4b382f,0x382d28,0x5c463b]
   for(let j=0;j<n;j++){
    const a=(j+.46+.28*sin(j*11.6))*tau/n-PI
    const length=.47+.17*cos(11*j)+.145*sin(24*j)
    const start=.018+.19*((.5+.5*cos(j*5.83))**2)
    const wide=.067+.081*(.5+.5*sin(6.64*j))
    panel(lod?2:3,lod?5:8,36,dye[j%5],'head',(u,t)=>{
     const f=sin(PI*t),q=a+(u-.5)*(.004+wide*f)+
      (.066*sin(12*j)+.077*sin(4*a))*t+.019*cos(4*j+5*t)
     const h=start+t*length
     const height=f*(1.2+1.08*sin(19*j)+2.36*sin(PI*u))-.53
     const p=edge(q,h,height)
     p[3]*=aged?.75+.13*sin(PI*u)+.108*f:.79+.18*sin(PI*u)+.19*f
     p[4]=h;p[5]=sat(.5+q/tau)
     return p
    })
   }
   if(aged)for(const s of [-1,1])for(let j=0;j<(lod?6:22);j++){
    const a=s*(.21+j*(lod?.207:.061)+.033*cos(14*j))+part*.19
    const start=.038+.088*(.5+.5*sin(15*j+2*s))
    const length=.28+.33*(.5+.5*cos(j*3.46))
    const width=.005+.008*(.5+.5*sin(23*j))
    panel(1,lod?5:9,36,j%3?0x837b71:0x998f82,'head',(u,t)=>{
     const f=sin(PI*t),h=start+t*length
     const q=a+.027*sin(4*t+11*j)+(.061*s+.067*cos(7*j))*t+
      (u-.5)*(.001+width*f)
     const p=edge(q,h,.94+2.64*f+.63*cos(5*j))
     p[3]=.76+.18*f+.045*cos(7*j+6*t)
     p[4]=h;p[5]=sat(.5+q/tau)
     return p
    })
   }
   // Uneven tufts at the forehead. Vary the root and taper instead of
   // combing the entire brow into a straight fringe.
   const roots=lod?12:39
   for(let j=0;j<roots;j++){
    const a=-1.105+2.21*(j+.48+.41*sin(j*17.4))/roots
    const side=a>part?1:-1,step=.7+.3*sin(8*j)
    const lowBun=high===0
    const start=-(lowBun?.005:.007)-(lowBun?.027:.043)*step*(.6+.4*sin(11.16*j))
    const length=.171+.14*step
    panel(1,6,36,dye[(j+2)%5],'head',(u,t)=>{
     const f=sin(PI*t),q=a+(.079*side+.061*cos(27*j))*t+.019*f*sin(j*.91)+
      (u-.5)*(.0013+(.008+.015*step)*f)
     const h=start+t*length,p=edge(q,h,.47+.84*cos(5*j)+f)
     p[3]*=.65+.43*f;p[4]=h+.08;p[5]=.5+q/tau
     // Make exposed ends emerge from the leading edge of the scalp.
     // Avoid crossing through the forehead and reappearing as hooks.
     if(t<.3)p[1]+=(1-t/.3)**2*(lowBun?1.65:1.1)
     p[6]=-(1-t)*(1-t)
     return p
    })
   }
   // A triangular patch begins in front of the ear and fans into
   // the upsweep. Its roots narrow and curve towards the cheek.
   for(const s of [-1,1])for(let j=0;j<(lod?4:10);j++){
    const g=j/(lod?3:9),a=s*(.986+.209*g)
    const drop=aged?18:man?21:high===0?6:high===1?10:13
    const length=drop*(.48+.38*sin(PI*g)+.21*cos(j*8+s*6+part*16))
    const temple=aged&&j%3===0?0x8d8073:dye[j%5]
    panel(1,lod?4:7,36,temple,'head',(u,t)=>{
     const f=sin(PI*t),q=a+s*(.27*t+.024*sin(4*t+9*j))+
      (u-.5)*(.002+(aged?.018:.025)*f)
     const p=edge(q,.05+.25*t+.03*g,1.13+f*1.53)
     const tip=[-s*(68+5*g+.85*sin(j*3)),38-10*g+2*sin(j*11)+s*part,
      1559-length+1.5*s-4*g+1.8*cos(j*5)]
     const r=sat(t/.72),w=(1-r)**2
     for(let k=0;k<3;k++)p[k]+=(tip[k]-p[k])*w
     p[0]+=s*(.5-u)*(.17+1.85*f)
     p[1]+=(man?-2.7:3.1)*sin(PI*r)+1.97*f*sin(4*g+7*t)
     p[3]*=.76+.4*f;p[5]=sat(.5+q/tau)
     if(!t)p[6]=1
     return p
    })
   }
   for(const s of [-1,1])for(let j=0;j<(lod?2:5);j++){
    panel(1,5,36,color,'head',(u,t)=>{
     const q=s*(2.08+.202*j+.078*sin(j*5+t*4)+.17*t)+(u-.5)*(.006+.044*sin(PI*t))
     const p=edge(q,-.033-.018*sin(j*19)+.37*t,1.2+sin(PI*t))
     p[3]*=.69+.4*sin(PI*t);p[5]=sat(.5+q/tau)
     return p
    })
   }
   return edge
  }
  const n=lod?16:49
  // Taper both ends. Raised ridges follow the same scalp surface as the
  // root field, so every film strip is attached even in profile.
  for(let j=0;j<n;j++){
   const angle=(j+.38+.23*sin(j*11))*tau/n-PI
   const start=(j%4===0?-.018:.029)+.019*cos(19*j)
   const length=.56+.27*sin(71*j)
   panel(lod?1:2,lod?5:9,36,[0x41352e,0x584437,0x49362e,0x362b27,0x665042][j%5],'head',(u,t)=>{
    const q=angle+(u-.5)*(.003+.060*sin(PI*t))+.041*t*sin(12*j)+.008*cos(j+10*t)
    const h=start+t*length
    const p=edge(q,h,.6+1.6*sin(u*PI)+.6*cos(j))
    p[3]*=.68+.59*sin(PI*t)
    p[5]=sat(.5+q/tau)
    return p
   })
  }
  if(!lod)for(let j=0;j<38;j++){
   const a=(j-18.5)*.057+.021*sin(j*9.3)
   panel(1,6,36,j%3===0?0x574336:0x3e2f27,'head',(u,t)=>{
    const w=t*(1-t)
    const q=a+.04*t*sin(j*7.3)-.16*part*t+(u-.5)*(.0018+.029*w)
    const h=-.031+.019*cos(8*j)+t*(.22+.084*sin(j*9))
    const p=edge(q,h,.48+.34*cos(j*11)+4*w)
    p[3]*=.62+.7*t
    p[5]=.5+q/tau
    p[6]=-(1-t)*(1-t)
    return p
   })
  }
  // Loose tapered strands terminate below the gathered centre of the
  // nape. Start narrow enough to keep the two sides of the neck visible.
  for(const s of [-1,1])for(let j=0;j<(lod?3:7);j++){
   panel(1,lod?4:7,36,color,'head',(u,t)=>{
    const q=s*(2.15+.14*j+.054*sin(j*5+t*3)+.19*t)+(u-.5)*(.004+.042*sin(PI*t))
    const p=edge(q,-.027-.019*sin(j*19)+.36*t,1.2+.8*sin(PI*t))
    p[3]*=.68+.45*sin(PI*t)
    return p
   })
  }
  return edge
 }
 for(const [id,title,w,z,c] of [['suge','菅笠',304,1635,0xb9955f],['sandogasa','深编笠',267,1593,0x977143],['jingasa','黑漆阵笠',251,1639,0x302727]]){
  piece('head',id,title,({ring,rod,cord,lod})=>{
   const military=id==='jingasa',peak=military?1790:1814
   const tilt=military?.023:.055
   const brim=([x,y,h],a,t)=>[x,y,h-y*tilt+(military?0:2*cos(16*a)),.87+.13*t+.035*sin(a*25)]
   ring(military?35:31,c,'head',[[z,w],[z+6,w+1],[z+14,w-14],[peak-56,w*.42],[peak-14,53],[peak-5,23],[peak,1]],40,brim)
   ring(military?34:31,military?brass:0x694930,'head',[[z-1,w+2],[z+7,w+2],[z+9,w-1]],40,brim)
   ring(32,dark,'head',[[peak-10,40],[peak,28],[peak+3,3]],20)
   if(!lod)for(let j=0;j<20;j++){
    const a=tau*j/20
    cord(military?35:31,military?iron:rope,'head',[[w-5,z+10],[w*.42,peak-55],[52,peak-12]].map(([r,h])=>brim([r*sin(a),r*cos(a),h],a,0).slice(0,3)),1.4,4)
   }
   for(const s of [-1,1])cord(30,military?red:dark,'head',[[s*93,21,1718],[s*91,27,1554],[s*61,60,1474],[0,67,1445]],3)
  })
 }
 piece('head','tenugui','绀染头巾',({ring,cord})=>{
  ring(30,indigo,'head',[[1590,95,114],[1602,99,116],[1627,100,116],[1635,96,114]],locks?40:32,
   ([x,y,z],a,t)=>[locks?1.022*x:x,(locks?1.007*y:y)-5,z+24*cos(a)+2*sin(5*a+t),.84+.18*sin(PI*t)+.12*sin(12*a)])
  for(const s of [-1,1])cord(30,indigo,'head',[[0,-117,1587,14],[29*s,-138,1571,10],[44*s,-140,1543,9],[52*s,-132,1498+17*s,6]],12)
 })
 for(const [id,label,col,high] of [['maru','低髻 · 木簪',0x382b26,0],['yui','高髻 · 朱绳',0x442f2a,1],['kushi','横髻 · 漆梳',0x352922,.45]]){
  piece('head',id,label,g=>{
   const {ring,rod,lod,panel,count}=g
   const edge=scalp(g,col,high)
   const y=-119+54*high,z=1593+105*high
   const cross=id==='kushi',tall=id==='yui'
   const [W,D,H,spin]=cross?[82,43,40,-.66]:tall?[61,53,45,.91]:[66,48,41,.55]
   // Wind the gathered hair up and around the pin. Fibres at each
   // latitude turn together, with two folds meeting at the tucked end.
   function knot(a,t,layer=0){
    const lat=(t-.5)*3.117,c=cos(lat),v=sin(lat),q=a+spin*v
    const roll=cos(7*a+v)+.57*sin(12*a-1.3*v)+.32*cos(23*a+v)
    const lobe=cos(q*2+v*.42)
    const lip=1-(cross?.061:.034)*lobe*v
    const r=c**.92*lip,raised=roll*1.4+layer
    const dx=(tall?6:3)*v+2*c*sin(q*v)
    const dy=(tall?-9:4)*v+2*c*lobe*v
    return [dx-(W+raised)*sin(q)*r,y+dy+(D+raised)*cos(q)*r,
     z+(H+layer)*v+(.95*roll+2.45*lobe)*c+3*sin(a)*c,
     1.21+.16*roll+.18*sin(16*a+v)+.16*cos(3*q)-.19*v*v]
   }
   panel(count(44),[14,9,6][lod],36,col,'head',(u,t)=>knot(u*tau,t),true,true,true)
   if(lod<2)for(let j=0;j<(lod?5:17);j++){
    const a=(j+.51+.21*cos(13*j))*tau/(lod?5:17)
    panel(lod?1:2,lod?5:9,36,[0x5b453a,0x45332b,0x694d3a][j%3],'head',(u,t)=>{
     const f=sin(PI*t),q=a+.074*sin(9*j+t*4)+(u-.5)*(.012+.106*f)
     const p=knot(q,.067+.868*t,.18+f*(.9+1.1*sin(PI*u)))
     p[3]*=.54+.49*f
     p[5]=.46+u*.024
     return p
    })
   }
   if(id==='kushi'){
    // Curved lacquer comb. The inserted teeth, spine, gilt line and
    // narrow exposed edge are cut from one bowed profile.
    function comb(u,t,depth=0){
     const q=u*2-1,b=1-q*q,h=17+7*b+t*(14+21*b)
     return [q*(57+3*t),y-23-h*.57+11*q*q+depth,z+h+.056*q*57,
      .95+.12*cos(13*u)+.079*sin(53*u+2*t)]
    }
    const n=count(22)
    panel(n,3,35,0x873823,'head',comb)
    panel(n,2,35,0x6b291f,'head',(u,t)=>comb(1-u,t,4))
    panel(n,1,35,0x4a2119,'head',(u,t)=>comb(u,1,4*t))
    for(const s of [0,1])panel(1,1,35,0x59251c,'head',(u,t)=>comb(s,t,4*u))
    if(lod<2){
     panel(n,1,34,0xc19454,'head',(u,t)=>comb(u,.839+.043*t,-.54))
     for(let j=0;j<9;j++){
      const u=.12+.095*j
      panel(2,2,34,brass,'head',(w,t)=>comb(u+.044*(w-.5)*(.21+.79*sin(PI*t)),.40+.26*t,-.76))
     }
     if(!lod)for(let j=0;j<15;j++){
      const u=.045+.065*j
      panel(1,1,35,0x532017,'head',(w,t)=>comb(u+.043*(w-.5)*(.5+.5*t),-.74*(1-t),1))
     }
    }
   }else{
    const pin=(d)=>[d,y-12+.046*d,z+10+.11*d]
    rod(33,tall?red:wood,'head',pin(-87),pin(88),1.3,3.6)
    rod(34,brass,'head',pin(77),pin(82),4,4.8)
    rod(35,tall?0x883826:0x573520,'head',pin(82),pin(90),5.8,6.5)
    rod(34,brass,'head',pin(90),pin(94),6,2)
   }
   for(const s of [-1,1]){
    // Sweep the temples into the knot, with no horizontal cord crossing
    // the helix. Local strand UVs run along the sweep, not across it.
    for(let j=0;j<[6,3,1][lod];j++){
     const layer=lod===2?.44:j/(lod===1?3:6)
     panel(lod?1:2,[15,9,6][lod],36,j%2?0x513b31:col,'head',(u,t)=>{
      const ripple=sin(t*PI),v=s*(.5-u)*(.01+(lod===2?.132:.064)*ripple)
      const a=s*(1.04+layer*.12+t*1.63+.09*sin(3*t+j*.24))
      const h=.008+layer*.257+(.21+.22*high)*t+.042*sin(6*t+.82*j)+v
      const p=edge(a,h,.72+ripple*(1+2.5*sin(PI*u)))
      const w=sat((t-.62)/.38),bend=w*w*(3-2*w)
      const dest=[-s*(21+14*layer),y-5,z-15+19*layer+.6*u]
      for(let i=0;i<3;i++)p[i]+=(dest[i]-p[i])*bend
      p[3]*=.87+.37*sin(PI*u)
      p[5]=.38+.033*u+.063*layer
      return p
     })
    }
    if(!locks)for(let j=0;j<[7,3,1][lod];j++){
     const a=j/(lod===0?7:3)
     panel(1,lod?3:6,36,j%3===0?0x594339:0x372d29,'head',(u,t)=>{
      const h=s*(.5-u)*(.18+(1-t)*(lod?4:2.7))
      return [s*(71+5*sin(PI*t)+a*2-3*t+h*.35),35-9*t+a*4+h+1.7*sin(t*6+j),
       1588+16*a-(45+16*a+5*cos(9*j))*t,.75+.51*sin(PI*t),t,.42+.004*u]
     })
    }
   }
   if(tall)for(const n of [0,1]){
    ring(30,n?0x9f3729:red,'head',[[z-36,49,43,-4,y+6],[z-32,52,45,-4,y+6],[z-30,50,43,-4,y+6]],28,
     ([x,b,h],q)=>[x,b,h+3.3*cos(q+2*n)+n*3,.95+.158*cos(7*q)])
   }
  },{hideHair:true})
 }
 piece('head','short','短发 · 鬓角',g=>{
  scalp(g,0x382e28,-.5)
  if(!locks)for(const s of [-1,1])g.cord(36,0x392820,'head',[[s*70,51,1605,6],[s*73,32,1574,6],[s*69,26,1532,1.4]],7)
 },{hideHair:true})
 piece('head','queue','束发 · 短尾',g=>{
  scalp(g,0x372a25,.24)
  g.cord(36,0x372a25,'head',[[0,-50,1668,26],[0,-99,1639,15],[0,-127,1612,14],[3,-140,1571,23],[8,-146,1527,20],[18,-147,1478,8]],18,14)
  g.rod(30,red,'head',[0,-111,1629],[0,-125,1614],19)
 },{hideHair:true})
 if(locks)for(const [id,title,grey] of [['motodori','束髻 · 折尾',false],['shiro','霜鬓 · 低束',true]]){
  piece('head',id,title,g=>{
   const {panel,cord,ring,lod,count}=g
   const col=grey?0x574e47:0x382b25
   scalp(g,col,grey?.12:.35,id)
   // A folded tail with an oval cross-section. Bind it above the
   // gathered roots, then bend over a broad crown instead of a spike.
   const path=grey?[
    [0,-76,1648,28],[0,-82,1659,24],[-1,-88,1669,19],[-1,-94,1679,14],
    [0,-99,1685,13],[2,-100,1694,15],[3,-95,1701,16],[4,-85,1706,15],
    [4,-74,1707,14],[6,-55,1706,11],[8,-42,1701,7],[9,-37,1698,1]
   ]:[
    [2,-47,1671,27],[1,-51,1683,25],[1,-56,1691,20],[0,-59,1698,16],
    [0,-60,1706,14],[0,-59,1715,17],[-1,-53,1722,18],[-2,-42,1724,18],
    [-3,-30,1723,16],[-4,-11,1718,13],[-4,1,1715,8],[-3,6,1713,1]
   ]
   function bun(u,t,layer=0){
    const i=round((path.length-1)*t),p=path[i],q=path[max(0,i-1)],r=path[min(path.length-1,i+1)]
    const dy=r[1]-q[1],dz=r[2]-q[2],f=hypot(dy,dz),turn=tau*u+.39*t
    const ridge=cos(7*turn+1.5*t)+.52*cos(13*turn-1.7*t)
    const d=p[3]*(1+.061*ridge)+layer
    const a=d*cos(turn),b=.64*d*sin(turn)
    return [p[0]+a,p[1]+b*dz/f,p[2]-b*dy/f,1.02+.146*ridge-.18*(t<.37?1:0),t,u]
   }
   panel(count(32),path.length-1,36,col,'head',bun,true,true,true)
   if(lod<2)for(let j=0;j<(lod?4:13);j++){
    const a=(j+.29+.13*sin(21*j))/(lod?4:13)
    panel(1,path.length-1,36,grey?j%3?0x615851:0x786e61:j%3?0x503c30:0x5c4738,'head',(u,t)=>{
     const q=a+.034*(u-.5)*(.1+.9*sin(PI*t))+.023*t*sin(11*j)
     const p=bun(q,t,.96*sin(PI*t))
     p[3]*=.74+.38*sin(PI*t)
     p[5]=sat(q)
     return p
    })
   }
   // Wrap a braided cord twice, in the plane perpendicular to the neck
   // of the knot. The short tied ends descend along the outside.
   for(let j=0;j<2;j++){
    const p=path[3+j],y=grey?.84:1,k=grey?.6:.14
    const loop=Array.from({length:21},(_,i)=>{
     const a=tau*i/20
     return [p[0]+(p[3]+1.8)*cos(a),p[1]+(p[3]*.67+1.7)*sin(a)*y,p[2]+k*p[3]*sin(a)+.97*sin(3*a)]
    })
    cord(30,j?0x6b4734:0xa37d4e,'head',loop,2.6,6)
   }
   if(!lod)for(let j=0;j<2;j++){
    const [x,y,z,r]=path[3+j]
    cord(30,dark,'head',[[x+r,y,z,2.7],[x+r+5,y-3,z+1,2.8],
     [x+r+7,y-12,z-5,1.91],[x+r+3+6*j,y-18,z-14-5*j,.86]],2,5)
   }
  },{hideHair:true})
 }
 piece('head','zukin','白布头巾',({ring})=>{
  ring(30,linen,'head',[[1430,125,132],[1510,117,125],[1580,102,116],[1634,103,120],[1672,88,97],[1701,60,75],[1710,2,2]],32,
   ([x,y,z],a,t)=>[x,y-8,z+202*max(0,cos(a))**.55*(1-t)**2,.88+.13*t+.06*sin(a*11+3*t)])
 },{hideHair:true})
 piece('head','kabuto','筋兜 · 三垂',({ring,panel,rod,count,lod})=>{
  ring(35,ink,'head',[[1595,119,135],[1633,119,137],[1681,101,108],[1714,61,69],[1730,29,31],[1734,1]],32,([x,y,z],a,t)=>[x,y-8,z+23*cos(a)*(1-t),.85+.24*cos(a*12)])
  ring(34,brass,'head',[[1727,32],[1739,24],[1740,1]],20)
  for(let j=0;j<3;j++){
   const z=1530+j*33,r=150-j*13
   panel(count(28),2,35,iron,'head',(u,t)=>{let a=.72+u*(tau-1.44);return [sin(a)*(r-13*t),cos(a)*(r+12-12*t)-11,z+37*t+26*cos(a),.72+t*.35]})
   if(!lod)for(let s of [-1,1])for(let a of [1,1.43,2.33])rod(30,red,'head',[s*sin(a)*r,cos(a)*(r+12)-11,z+26*cos(a)+2],[s*sin(a)*(r-10),cos(a)*(r+2)-11,z+26*cos(a)+33],3)
  }
  panel(count(18),2,35,ink,'head',(u,t)=>{let a=(u-.5)*2.44;return [sin(a)*(122+9*t),cos(a)*(122+51*t),1629-18*t-5*cos(a)]})
  for(const s of [-1,1])panel(3,3,34,brass,'head',(u,t)=>[s*(13+36*u+117*t-35*t*t),132-14*u-20*t,1645+11*u+157*t*t])
 },{hideHair:true})
 piece('face','menpo','颊当',({panel,count,rod})=>{
  panel(count(20),4,35,0x472a27,'head',(u,t)=>{let a=(u-.5)*2.8;return [84*sin(a),88*cos(a)+19,1459+68*t+(1-cos(a))*58, .8+t*.25]})
  for(let j of [0,1,2])rod(34,iron,'head',[-18,108,1483+j*7],[18,108,1483+j*7],2)
 },{hideBeard:true})
 for(const [id,label,col,style] of [['hige','八字髭',0x362823,0],['grey','霜髭',0x827265,1]]){
  piece('beard',id,label,({panel,lod})=>{
   // Follow the upper lip under the nostrils. Pull the roots back at
   // the two corners of the mouth, then comb the tips down and out.
   for(const s of [-1,1]){
    const at=(u,t)=>{
     const x=1.6+33*u+(2.9+2.8*u)*t+.6*sin(4*t+u+s)
     const nose=1.15*Math.exp(-44*(u-.16)**2)
     const hollow=2.14*Math.exp(-35*(u-.72)**2)
     const spread=.82+.68*sin(PI*u)
     const y=94.63-20.7*u**1.8-hollow-.38*cos(u*22)
       +(3.92+.68*style)*sin(PI*t*.79)-(1.8+2.78*u)*t
     const z=1518.7-11*u-5.8*u*u+1.3*cos(5*u)+nose
       -(7.1+style*1.8)*t*spread+.37*sin(31*u+2*s+t)
     return [s*x,y,z,1.1+.23*sin(u*49+t)+.11*cos(7*u),t/2,u]
    }
    panel(lod?9:17,4,36,col,'head',(u,t)=>{
     const p=at(s>0?u:1-u,t)
     if(t===1||u===0||u===1)p[6]=1
     return p
    })
    const n=[27,10,0][lod]
    for(let j=0;j<n;j++){
     const f=(j+.5+.21*cos(13*j))/n
     const streak=style?[0xc3ac9c,0x847567,0x645449,0xa08c7e]:[0x443029,0x5c4638,0x382c25,0x614833]
     panel(1,lod?3:5,36,streak[j%4],'head',(u,t)=>{
      const span=(.047*(1-t)+.004)*s*(u-.5)
      const h=t*(1.09+.27*sin(j*11+s))
      const a=f+span+.022*h*(.4+cos(j*17))
      const p=at(max(.001,a),h)
      p[1]+=1.58*sin(PI*t*.72)+.41*cos(j)
      p[2]-=t*t*(.8+f*2.9+2*cos(j*5.29))
      p[5]=.32+.004*u
      p[6]=t===1?1:0
      return p
     })
    }
   }
   if(style){
    // A short salt-and-pepper tuft below the lip. The jaw and throat
    // have to keep moving freely while speaking and bowing.
    const chin=(u,t)=>{
     const a=u*2-1,x=a*(17-6*t)+1.05*sin(5*t+4*a)
     return [x,77.5-5.2*a*a+9*sin(PI*t*.84)+t*2.3,
       1483-24*t+4*a*a*t-3.4*a*a,1+.19*sin(18*a+t),sat(.84*t),.36+.13*u]
    }
    panel(lod?9:17,5,36,0x796759,'head',chin)
    if(!lod)for(let j=0;j<16;j++){
     panel(1,5,36,j%3?0xa19282:0x564438,'head',(u,t)=>{
      const a=(j+.5+(u-.5)*(.84-.79*t))/16
      const p=chin(a,t*(.95+.17*sin(j*18)))
      p[1]+=2.1*sin(t*PI*.75)
      p[2]-=t*t*(2+4.2*sin(j*9))
      p[6]=t===1?1:0
      return p
     })
    }
   }
  })
 }
 piece('neck','scarf','麻布围领',({panel,count,lod})=>{
  // Lower the entire throat opening below the jaw. The far and near
  // edges turn back inwards against the existing N collar, independently
  // of the folds that run diagonally from the right shoulder.
  // Front radius/height, side radius/height, back radius/height.
  const rows=[
   [126,1363,146,1420,98,1394],[148,1351,159,1422,117,1388],
   [154,1352,161,1424,120,1390],[157,1358,160,1426,121,1396],
   [149,1368,148,1428,118,1404],[140,1370,138,1429,112,1405],
   [144,1371,142,1431,116,1407],[147,1376,144,1435,120,1413],
   [136,1387,134,1441,114,1424],[121,1394,119,1443,103,1426],
   [119,1398,115,1444,101,1428],[127,1399,121,1448,112,1431],
   [127,1406,121,1451,114,1436],[113,1418,110,1457,106,1449],
   [99,1422,96,1458,91,1452],[106,1425,101,1461,98,1457],
   [104,1433,100,1467,99,1467],[89,1437,87,1473,88,1476],
   [83,1434,82,1472,79,1477],[65,1426,58,1459,55,1463]
  ]
  const b='spine_03',n=count(62)
  function fold(a,k,layer=0){
   const [fy,fz,sx,sz,by,bz]=rows[k],c=cos(a),s=sin(a)
   const t=k/(rows.length-1),f=max(c,0),r=sat((k-2)/12)
   const lean=sin(2*a-.41+3*t),ruffle=sin(13*a+t*3)+.44*cos(19*a-5*t)
   const tension=sin(PI*t),turn=cos(8*a+2*t)
   const crease=(sin(2.26*k+.43*lean)+.5*lean)*tension
   // Clear both the shoulder seam and the raised V of the under-robe.
   // Turn the two concealed edges back under those same surfaces.
   const shoulder=16*Math.exp(-23*(s+.86)**2-7*(c-.45)**2)*sat((9-k)/3)
   const overlap=(k<17?12:9)*Math.exp(-5*(s-.06)**2)*f
   const stand=k===0||k===19?0:shoulder+overlap
   const depth=1.48*ruffle+1.2*crease+stand+layer
   const x=-(sx+depth+5*f)*s
   const y=((c<0?by:fy)+depth)*c
   const z=sz+((c<0?bz:fz)-sz)*c*c+(.7+f)*(4*lean+1.4*turn)
     +f*(13*sat(1-r)*s+8*sin(a*2+.4-5*t)*tension-5*r)
   const light=.86+.077*turn+.051*ruffle+.137*crease+.12*lean
   return [x,y,z,light,t]
  }
  const cut=lod===2?[0,2,3,5,7,9,12,14,16,17,19]:rows.map((_,k)=>k)
  panel(n,cut.length-1,30,0xb8a37b,b,(u,t)=>fold(u*tau,cut[round(t*(cut.length-1))]),true)
  if(lod===2)return
  // Contrast stitch follows the two exposed selvedges under the chin.
  for(const k of [2,16]){
   panel(n,1,30,k===2?0x635644:0xdcc693,b,(u,t)=>
    mix(fold(u*tau,k,1.3),fold(u*tau,k+1,1.3),.19+.29*t),true)
  }
 })
 if(distinct){
  // The inner lapels return through the kosode at the ends and stay
  // between the load straps. Right under left, with a rolled selvedge.
  piece('neck','eri','晒布 · 重领',({panel,lod})=>{
   const left=[[57,72,1430,12],[54,100,1410,16],[44,129,1380,18],[29,151,1346,19],[12,164,1312,19],[-7,171,1282,20],[-26,171,1252,20],[-49,160,1216,19],[-61,142,1196,16]]
   const right=[[-57,72,1430,12],[-54,99,1410,16],[-43,130,1380,18],[-30,149,1346,19],[-15,161,1314,18],[-3,166,1295,16],[6,150,1280,13]]
   for(const rows of [right,left]){
    function lapel(u,t,offset=0){
     const [x,y,z,r]=rows[round(t*(rows.length-1))],q=u*2-1
     const X=x+q*r
     return [X,y+(x*x-X*X)*.003+5*(1-q*q)+offset,z,.89+.12*cos(PI*q)-.12*t]
    }
    panel([6,4,2][lod],rows.length-1,30,rows===left?0xc7bc9d:0x988b6c,spine,lapel)
    if(lod<2)panel(1,rows.length-1,30,indigo,spine,(u,t)=>lapel(rows===left?.11+.12*u:.77+.12*u,t,1.8))
   }
  })
  // A short two-panel work apron. The inside hem parts on a stride.
  // No belt around the back where a knotted pack rests.
  piece('torso','mae','柿渋 · 双片前挂',({panel,lod})=>{
   const m=[10,7,4][lod],n=[9,6,4][lod]
   const tie=p=>{
    const bind=skirt(p)
    if(p[2]<975)bind[2]*=.81
    return bind
   }
   for(const side of [-1,1]){
    function hem(u,t,offset=0){
     const w=side<0?1-u:u,a=w*1.068
     const x=side*((227-22*t)*sin(a)+(1-w)*(11-12*t))
     const z=690+339*t+(1-t)*(8*sin(a*6)+12*w+7*side)
     const crease=sin(a*15+side*.74+t*1.8)
     const y=(162+15*t*t+8*(1-t)**3)*cos(a*.89)+crease*(6-4*t)+offset
     return [x,y,z,.94+.098*crease-.15*t**4-.13*(1-w)**14]
    }
    panel(m,n,30,0x935733,tie,hem)
    if(lod<2)for(const k of [.059,.107]){
     panel(m,1,30,k<.06?linen:indigo,tie,(u,t)=>hem(u,k+t*.022,2.5))
    }
   }
   panel(m*2,2,30,0x423730,spine,(u,t)=>{
    const a=2.24*(u-.5)
    return [206*sin(a),(160+28*sin(PI*t))*cos(a),998+49*t,.75+.23*sin(PI*t)]
   })
  })
  // Tapered linen gaiters over the shins. They occupy neither the toes
  // nor belt and can be combined with a traveller's purse.
  piece('legs','kyahan','生成麻 · 脚绊',({ring,lod})=>{
   for(const s of [-1,1]){
    const side=s<0?'_l':'_r',leg=([,,z])=>['calf'+side,'foot'+side,sat((160-z)/90)]
    const profile=[[139,47,51,104,-3],[146,55,58,104,-3],[197,64,68,106,-8],[248,73,81,107,-12],[290,80,87,109,-15],[325,77,84,110,-14],[337,75,82,111,-13],[343,65,72,111,-13]]
    const row=([z,w,d,x,y])=>[z,w+2*lod,d+2*lod,s*x,y]
    ring(30,0xacab8c,leg,profile.map(row),20,([x,y,z],a,t)=>[x,y,z,.84+.083*sin(PI*8*t+2*a)+.056*cos(7*a)])
    if(lod<2)for(const [z,w,d,x,y] of [[168,65,68,105,-6],[310,84,92,110,-14]]){
     ring(30,indigo,leg,[row([z,w,d,x,y]),row([z+13,w,d,x,y])],20,
      ([x,y,z],a)=>[x,y,z+8*sin(a*s),.85+.13*cos(2*a)])
    }
   }
  })
 }
 piece('neck','beads','念珠',({ring,cord,lod})=>{
  const path=Array.from({length:37},(_,i)=>{const q=tau*i/36,f=max(0,cos(q));return [106*sin(q),cos(q)*(131+91*f)+38*(1-f),1461-224*f**3]})
  cord(33,dark,spine,path,lod?6:3)
  if(!lod)for(const [x,y,z] of path.slice(0,-1))ring(33,wood,spine,[[z-9,1,1,x,y],[z,10,10,x,y],[z+9,1,1,x,y]],7)
 })
 for(const [id,label,col] of [['apron','绀布前挂',0x303744],['tanner','革围裙',0x76432c],['kesha','赭黄袈裟',0x9e692d]]){
  piece('torso',id,label,({panel,count,ring,lod})=>{
   const robe=id==='kesha',leather=id==='tanner'
   function panelPos(u,t){
    const s=u*2-1,a=s*(robe?1.34:1.08)
    const z=(robe?755:664)+(robe?556:leather?565:413)*t+10*sin(u*8)*(1-t)-(robe?107*s*t:0)
    const r=(1-t)*(robe?270:231)+t*207
    return [sin(a)*r,cos(a)*(201-13*t)+sin(7*a+5*t)*5+max(0,865-z)*.173,z,.84+.13*sin(a*14+sin(5*t))+.05*cos(12*t)]
   }
   panel(count(22),lod===2?5:12,leather?32:30,col,skirt,panelPos)
   for(let start of [.05,.097,.972])panel(count(22),1,30,robe?brass:linen,skirt,(u,t)=>{const p=panelPos(u,start+t*.014);p[1]+=2;return p})
   if(robe)for(let start of [.24,.5,.76])panel(1,9,30,0x805327,skirt,(u,t)=>{const p=panelPos(start+u*.013,t);p[1]+=3;return p})
   // The tie disappears *under* the front panel. Its old front radius was
   // larger than the cloth and interrupted the braid on the rice apron.
   ring(30,robe?0x9e692d:dark,spine,[[1039,199,162],[1044,201,165],[1071,201,167],[1078,198,164]],36)
  })
 }
 // Unlined working jacket and longer faced coat. Two back and two front
 // panels share a side seam below the arms. Split it around the armhole,
 // then close it over the shoulder. Gaps above the belt reveal the kosode.
 for(const [id,title,ground,facing] of [['haori','藍鉄 · 开襟长羽织',0x334259,0x93724c],['hifu','栗皮 · 无袖短褂',0x83533c,0x413137]]){
  piece('torso',id,title,({panel,cord,lod})=>{
   const long=id==='haori',width=[12,8,5][lod]
   // z, x radius, front/back depth, front opening and sleeve cut in radians
   const rows=[
    ...long?[[578,252,218,208,.54,0],[586,258,224,214,.53,0],[619,255,222,217,.50,0],[724,253,218,213,.46,0]]:
     [[773,248,192,211,.34,0],[782,251,198,218,.33,0],[814,249,196,215,.31,0]],
    [858,242,188,216,.28,0],[934,228,181,203,.23,0],[1001,214,168,168,.18,0],
    [1069,211,169,164,.18,0],[1114,212,180,163,.19,.58],[1188,211,185,155,.23,.83],
    [1256,220,191,152,.27,.86],[1328,233,182,143,.35,.83],[1377,228,152,124,.42,.72],
    [1405,203,137,114,.52,.57],[1428,150,125,107,.62,0],[1449,108,107,97,.78,0],[1466,80,85,75,1.16,0]]
   if(lod===2)rows.splice(2,1)
   const n=rows.length-1
   // The two back panels meet directly between the thighs. Stop following
   // a single leg there so a stride cannot split the centre seam.
   const coat=p=>{
    const [x,,z]=p
    if(z>=995||abs(x)>=115)return skirt(p)
    const [a,b,w]=skirt(p)
    return [a,b,w*sat(abs(x)/115)]
   }
   for(const sign of [-1,1])for(const front of [false,true]){
    function cut(u,j,depth=0){
     const [z,r,f,b,gap,arm]=rows[j]
     const a=front?gap+u*(PI/2-arm-gap):PI-u*(PI/2-arm)
     const t=sat((1440-z)/850),edge=sat((z-1370)/90)
     const bias=sign*sin(a)
     const roll=sin(6*a+bias*t*3)+.56*cos(12*a-4*t)
     const strain=(7+4*sin(a*6+bias))*cos(35*t+2*sin(a*4))*Math.exp(-((t-.365)**2)*68)
     const wave=(3+t*8)*roll+strain+depth+(front?3*cos(18*u)*sat(1-4*u):0)
     const sag=sin(5*a+bias)*t*7+cos(a*2)*t*t*14
     const relief=.94+.068*roll+.04*cos(7*a-15*t)-.19*(j===0)-.11*(front&&u===0)
     return [sign*sin(a)*(r+wave),cos(a)*((front?f:b)+wave),z+sag-12*edge*cos(a),
      relief,(z-rows[0][0])/(rows[n][0]-rows[0][0]),u]
    }
    panel(width,n,long?30:39,long?ground:0xaa754d,coat,(u,t)=>cut(u,round(t*n)))
    if(front){
     // Facings use the cut's own edge rather than an unrelated trim radius.
     panel(lod?2:4,n,30,facing,coat,(u,t)=>{
      const p=cut(u*.178,round(t*n),7+3*sin(PI*u))
      p[3]*=.77+.29*sin(PI*u)
      return p
     })
     if(!lod)panel(1,n,30,linen,coat,(u,t)=>cut(.036+u*.014,round(t*n),11.3))
    }else if(!lod){
     panel(1,n,30,long?0x202d41:0x563327,coat,(u,t)=>cut(.013*u,round(t*n),2))
    }
    if(!lod||long&&lod===1)panel(width,1,30,facing,coat,(u,t)=>mix(cut(u,1,3),cut(u,2,3),.12+t*.39))
    if(long&&!front&&sign===1&&lod!==2){
     // Back mark in the seam's own coordinates. Keep the stitch depth
     // continuous across measurements at different heights.
     function stitch(x,z){
      const j=rows.findIndex(p=>p[0]>=z)
      const layer=i=>{
       const a=PI/2-rows[i][5]
       return cut(Math.asin(abs(x)/rows[i][1])/a,i,4.6)[1]
      }
      const f=(z-rows[j-1][0])/(rows[j][0]-rows[j-1][0])
      return [x,(1-f)*layer(j-1)+f*layer(j),z]
     }
     panel(lod?16:28,1,30,0xc0ae84,spine,(u,t)=>{
      const r=37+5*t
      return stitch(r*sin(tau*u),1302+r*cos(tau*u))
     },true)
     for(const s of [-1,1])for(const h of [-1,1]){
      panel(3,1,30,linen,spine,(u,t)=>stitch(s*(3+u*26),1302+h*(3+(1-u)*26)*(1-.67*t)))
     }
    }
   }
   if(lod<2){
    for(const s of [-1,1])cord(30,long?rope:linen,spine,[[s*51,184,1195],[s*32,196,1182],[0,202,1176],[s*16,203,1149],[s*22,198,1125+s*10]],4)
   }
  })
 }
 // A single bias-cut wrap dips at the back, bunches at the side of the
 // neck and opens into two ends. Blend a little shoulder lift at its tips.
 piece('neck','katakake','鼠茶 · 披巾',({panel,lod})=>{
  const lift=([x,,z])=>['spine_03',x<0?'upperarm_l':'upperarm_r',sat((abs(x)-125)/170)*sat((1435-z)/94)*.87]
  const m=[42,28,16][lod],n=[10,7,5][lod]
  function wrap(u,t,extra=0){
   const q=u*2-1,a=q*(PI-.16-.31*t),d=1-t,f=sat(-cos(a)),s=sin(a)
   const gather=sin(16*t+1.8*s+cos(a*3))+.58*sin(27*t+3*s)
   // Keep the shoulder arc clear, then turn down and inward at the
   // unsupported edge. The long end folds a little deeper over the chest.
   const hang=d**4,back=sat(cos(a)),tip=sat((abs(q)-.72)/.28)
   const ripple=(5*sin(9*a+4*d)+3*cos(13*a+2*d))*hang
   const r=extra+6*gather+4*cos(11*a+7*t)+ripple
   const x=s*(93+244*d**.68+r-12*hang)+14*tip*hang
   const y=-cos(a)*(94+(116+23*f)*d**.6+r-(26*back**3+36*f**3)*hang)+9*d
   const z=1465-d*(201-97*s*s+57*f*f+11*s)-21*f+6*gather*d+9*sin(3*a+t)*d
          -(24+33*back**3+tip*(37-21*q))*hang+ripple
   return [x,y,z,.95+.079*gather+.06*sin(9*a+4*t),t,u]
  }
  panel(m,n,30,0x998768,lift,wrap)
  for(const t of lod===2?[.077]:[.045,.11,.87])panel(m,1,30,t===.11?linen:0x514145,lift,(u,v)=>{
   const row=(t+v*.031)*n,j=Math.floor(row)
   return mix(wrap(u,j/n,2.7),wrap(u,(j+1)/n,2.7),row-j)
  })
 })
 // Curved breast, rivets, laced lamellae and eight independently draping
 // kusazuri panels. Tassets follow the upper leg on their respective side.
 for(const [id,label,col] of [['do','黑漆桶侧胴',0x34353a],['aka','朱涂胴',0x853526]]){
  piece('torso',id,label,({ring,cord,rod,panel,count,lod})=>{
   const lacing=id==='do'?0x774337:0x373747
   const tone=id==='do'?0x594a3c:0x67372b
   const section=(z,r=0)=>{
    const pinch=23*Math.exp(-(((z-1043)/106)**2))
    const top=sat((z-1295)/82)
    return [z,212-.44*pinch-40*top+r,183-.75*pinch-33*top+r]
   }
   const plate=([x,y,z],a,t)=>[x,y,z+11*cos(a)-9*sin(a)**2,.72+.28*t+.047*cos(22*a)]
   ring(35,tone,spine,[969,1026,1110,1210,1298,1343,1370].map(z=>section(z)),32,plate)
   for(let j=0;j<7;j++){
    const z=976+51*j
    ring(35,j===6?tone:col,spine,[section(z,7),section(z+9,10),section(z+38,6),section(z+57,3)],32,plate)
    if(lod<2)ring(34,iron,spine,[section(z,10),section(z+5,12)],32,plate)
   }
   ring(32,dark,spine,[section(1284,14),section(1310,12),section(1347,9),section(1360,8)],32,plate)
   ring(34,brass,spine,[section(1350,11),section(1355,11)],32,plate)
   ring(30,lacing,spine,[section(969,9),section(982,18),section(1012,18),section(1033,12)],32,plate)
   for(const z of [982,1005])ring(30,id==='do'?rope:indigo,spine,[section(z,21),section(z+6,21)],32,plate)
   function at(a,z,r){
    const [,w,d]=section(z,r)
    return [w*sin(a),d*cos(a),z+11*cos(a)-9*sin(a)**2]
   }
   for(const s of [-1,1]){
    cord(32,dark,spine,[[122*s,-134,1311],[120*s,-87,1419],[114*s,0,1448],[111*s,106,1410],[109*s,158,1329]],14,10)
    cord(35,col,spine,[[121*s,-134,1312],[121*s,-105,1427],[114*s,0,1452],[111*s,113,1415],[109*s,163,1324]],9,8)
    rod(34,brass,spine,[s*109,137,1327],[s*109,174,1327],14,12,12)
    for(const a of [.17,.61,1.12,2.72]){
     if(lod===2&&a!==.61)continue
     const angle=a*s
     for(let k=0;k<5;k++){
      const z=1034+k*50
      if(lod<2)rod(34,brass,spine,at(angle,z+12,7),at(angle,z+12,16),5,4,6)
      if(lod===2)continue
      const strand=lod?[-1]:[-1,1]
      for(const t of strand){
       cord(30,lacing,spine,[at(angle+t*.028,z+9,9),at(angle,z+26,15),at(angle-t*.029,z+43,11)],4.3,4)
      }
     }
    }
    // Decorative bow fixed to the waist wrap.
    cord(30,rope,spine,[[0,191,1003,10],[s*37,205,1022,7],[s*61,203,1013,7],[s*33,206,1005,7],[s*12,211,1000,7],[s*34,219,951,6],[s*47,220,895+s*11,4]],6)
   }
   for(let j=0;j<8;j++){
    const center=tau*(j+.5)/8
    const side=sin(center)<0?'_l':'_r'
    const flex=([,,z])=>['pelvis','thigh'+side,sat((990-z)/200)*.88]
    const loc=(u,t,r=0)=>{
     const a=center+(u-.5)*.724,flare=1-t
     const w=218+49*flare+r,d=183+55*flare+r
     return [sin(a)*w,cos(a)*d,716+253*t+8*cos(a)+10*(2*u-1)**2]
    }
    const stripes=lod===2?1:5
    for(let k=0;k<stripes;k++){
     const strip=(u,t)=>{
      const q=(k+t*1.085)/stripes
      return [...loc(u,q,(1-t)*8),.75+.24*t+.065*cos(u*40)]
     }
     panel(lod===2?3:5,lod===2?1:2,35,col,flex,strip)
     if(!lod)panel(5,1,34,k?iron:brass,flex,(u,t)=>loc(u,(k+.10*t)/5,9))
    }
    if(lod<2)for(const x of [.24,.76]){
     const path=Array.from({length:11},(_,k)=>loc(x+.022*(k%2),.025+k*.096,9+(k%2)*1.5))
     cord(30,lacing,flex,path,3.4,4)
    }
   }
  })
 }
 piece('shoulder','sode','绀糸威肩甲',({panel,count,cord,rod,lod})=>{
  for(const s of [-1,1]){
   const joint='upperarm_'+(s<0?'l':'r')
   const loc=(u,z,p=0)=>{
    const q=2*u-1
    return [s*(350-(z-1131)*.317-66*q*q+p),139*q,z+16*q*q]
   }
   for(let j=0;j<5;j++){
    const z=1132+j*48
    panel(count(10),2,35,j%2?0x333341:ink,joint,(u,t)=>[...loc(u,z+54*t,8-8*t),.77+.32*t])
    if(lod<2)panel(8,1,34,j?iron:brass,joint,(u,t)=>loc(u,z+5*t,10))
    if(lod!==2)for(let u of [.13,.3,.5,.7,.87]){
     rod(30,red,joint,loc(u,z+3,9),loc(u+.017,z+47,5),4.5)
    }
   }
   cord(32,dark,joint,[loc(.075,1375),[s*213,-64,1410],[s*156,-4,1427],[s*206,68,1410],loc(.925,1375)],16)
  }
 })
 piece('arms','kote','筒笼手',({ring})=>{
  for(const s of [-1,1]){
   const bone='lowerarm_'+(s<0?'l':'r'),x=s*275
   ring(34,iron,bone,[[782,33,46,x,50],[840,43,48,x,50],[956,57,54,x,28],[981,56,53,x,21]],16,([x,y,z],a,t)=>[x,y,z,.82+.13*cos(8*a)])
   for(const [z,r,y] of [[823,46,52],[936,61,26]])ring(32,red,bone,[[z,r,55,x,y],[z+14,r,55,x,y]],16)
  }
 })
 piece('legs','sune','七本胫当',({ring})=>{
  for(const s of [-1,1]){
   const bone='calf_'+(s<0?'l':'r'),x=s*109
   ring(34,iron,bone,[[120,55,56,x],[220,73,69,x,-10],[317,83,88,x,-9],[351,79,92,x,-7]],18,([x,y,z],a)=>[x,y,z,.75+.21*cos(9*a)])
   for(const [z,r] of [[159,68],[302,90]])ring(32,red,bone,[[z,r,r,x,-8],[z+19,r,r,x,-8]],16)
  }
 })
 // Wide sleeves, ankle gaiters and wrapped hems replace whole N islands.
 // The centre panels blend between both legs so a stride doesn't open a gap.
 function dressSleeve({ring,panel,count,lod},tied=false){
  for(const s of [-1,1]){
   const side=s<0?'_l':'_r',upper='upperarm'+side,lower='lowerarm'+side
   const sleeve=([,,z])=>z>=1240?['spine_03',upper,sat((1375-z)/115)]:[upper,lower,sat((1135-z)/150)]
   const cuff=tied?[[987,47,58,271,14],[961,60,68,273,10],[966,66,70,273,9],
    [982,65,72,273,8],[996,63,68,273,8],[1002,65,69,273,7],[1016,80,89,272,5]]:
    [[934,73,108,277,8],[888,86,127,278,2],[896,89,129,277,2],
    [918,90,128,277,3],[935,91,127,278,3],[968,92,124,277,4],[1002,90,121,274,5],
   ]
   const profile=[...cuff,[1052,93,117,272,3],[1107,90,112,263,0],[1177,88,108,241,0],[1252,85,103,220,0],
    [1312,79,98,200,0],[1355,69,83,180,0],[1380,51,61,158,0],[1395,28,32,140,0],[1396,1,1,131,0]]
   const shape=([x,y,z],a,t,i)=>{
    const back=max(0,-cos(a)),k=sat((1137-z)/240)
    const h=sat((z-887)/510)
    const wave=sin(6*a+s+2*cos(a+5*h))+.66*cos(9*a+6*h*s)
    const gather=8*cos(h*24+s+2*sin(a))*Math.exp(-((h-.46)**2)*23)
    const r=(4.6-2.4*h)*wave+gather
    return [s*(x-r*sin(a)),y+r*cos(a)-back*k*(tied?7:31),z-(tied?8:87)*k*back+4.8*sin(4*a+t),
     i===0?.56:.92+.065*wave+.043*cos(h*19+3*a),h]
   }
   const sides=lod?24:42
   ring(39,0x746958,sleeve,profile,sides,shape)
   // Sew both ribbons to the same row interpolants as the sleeve. Offsetting
   // an independent cylinder used to expose gaps under the trailing edge.
   for(const [i,c] of [[2,0xccb58c],[3,0xbca38b]])panel(count(sides),1,30,c,sleeve,(u,t)=>{
    const a=tau*u
    const row=j=>{
     const [z,w,d,x,y]=profile[j]
     return shape([x-w*sin(a),y+d*cos(a),z],a,j/(profile.length-1),j)
    }
    const p=mix(row(i),row(i+1),.09+.32*t)
    return [p[0]-s*sin(a)*1.9,p[1]+cos(a)*1.9,p[2],p[3]]
   },true)
  }
 }
 piece('sleeves','furisode','垂袖 · 缘饰',dressSleeve)
 if(parasols)piece('sleeves','ameSode','绾袖 · 双道缘',g=>dressSleeve(g,true))
 for(const [id,label,low,base,fold] of [['suso','小袖 · 长裾',191,0x746758,11],['hakama','行袴 · 细褶',262,0x4b4948,18],['kasane','重裾 · 斜衽',127,0x716151,8]]){
  piece('skirt',id,label,({ring,panel,lod})=>{
   const layered=id==='kasane'
   const leg=([x,,z])=>{
    const side=x<0?'_l':'_r'
    // Tuck into the sash and share its skinning before following the hips.
    // Otherwise a step pushes the upper rows through the back of the N obi.
    if(z>=940)return spine([0,0,z])
    if(z>=842)return ['pelvis','thigh'+side,sat((940-z)/110)]
    if(abs(x)<108){
     const k=z>=444?'thigh':'calf'
     return [k+'_l',k+'_r',sat(.5+x/216)]
    }
    return ['thigh'+side,'calf'+side,sat((559-z)/193)]
   }
   for(const s of [-1,1]){
    const side=s<0?'_l':'_r',x=s*105
    const gaiter=([,,z])=>['calf'+side,'foot'+side,sat((160-z)/70)]
    ring(30,indigo,gaiter,[[100,41,43,x],[119,48,51,x],[160,48,53,x],[245,57,64,x,-8],[352,60,72,x,-12],[431,64,72,x,-12]],14)
    const lining=([,,z])=>['thigh'+side,'calf'+side,sat((535-z)/115)]
    ring(30,indigo,lining,[[374,57,59,x],[434,63,63,x],[476,66,69,x],[563,68,72,x],[790,78,84,x],[853,83,89,x]],14)
    if(lod<2)for(let z of [142,165])ring(30,0x786d61,gaiter,[[z,51,56,x],[z+10,52,56,x]],14)
   }
   const profile=[[low+8,239,178],[low,244,184],[low+13,245,186],[low+45,246,189],[low+64,244,188],
     [353,242,179],[399,240,181],[449,238,183],[494,240,182],[541,236,179],[604,233,177],[677,235,173],
     [738,235,174],[792,234,173],[832,229,171],[869,227,168],[911,216,163],[930,203,154],[950,193,144],[969,179,132],[985,169,124],[1010,164,119],[1053,164,119]]
   const shape=([x,y,z],a)=>{
    const k=sat((1010-z)/760),drape=id!=='hakama'
    const wave=a*fold+(drape?1.32:.32)*sin(3*a+k*3)+.34*sin(a*5+z*.003)
    const v=cos(wave)
    const gather=Math.exp(-(((z-806)/110)**2))
    const bend=6.7*Math.exp(-(((z-491)/139)**2))*cos(4*a+z*.026)
    const h=(2+4*k+3.7*gather)*v+3.2*sin(a*7+z*.009)+bend+(drape?3.4*cos(a*5+z*.004):0)+(layered?k*k*(15+7*v):0)
    const wrap=12*Math.exp(-((a-.53-k*.19)**2)*240)
    const ease=sat((989-z)/68)
    return [x-h*sin(a)*ease,y+(h*cos(a)+wrap)*ease,z+k*ease*(5*sin(a*6)+9*cos(a*2)), .97+.047*v+.037*sin(a*10+z*.002)+.03*cos(a*13+z*.008),
     sat((z-low)/(1053-low))]
   }
   const sides=[64,44,36][lod]
   const cut=lod===2?profile.filter((_,j)=>![0,2,4,6,10,12,15,19].includes(j)):profile
   ring(39,base,leg,cut,sides,shape)
   if(layered){
    // The elongated left overlap starts below the sash and travels across
    // the front. A turned double edge shows the deeper lining underneath.
    const rows=cut.filter(row=>row[0]<=950),n=rows.length-1
    function face(u,t,depth=0){
     const [z,w,d]=rows[round(t*n)]
     const pull=sat((957-z)/812)
     const edge=sat((u-.69)/.31)
     const corner=pull**5*edge**2
     const a=-1.48+u*(1.8+.67*pull-.12*pull*pull)+.024*sin(10*pull)*edge
     const lift=sin(PI*u)*pull**2*22+17*u*pull+6*pull+36*corner
     // A broad diagonal strain fold ends in a turned hem. The edge
     // catches light before curling back over the darker second layer.
     const bias=sin(14*u+6*pull)*Math.sin(PI*pull)
     const r=(14+depth+4.8*sin(9*u+3*t)+6*bias+6*edge**2+6*corner)*sat((963-z)/57)
     const p=shape([-(w+r)*sin(a),(d+r)*cos(a),z],a)
     p[2]+=lift
     p[3]*=.92+.074*cos(20*u+8*pull)+.056*bias
     return p
    }
    panel([23,14,8][lod],n,39,0x817162,leg,face)
    panel(lod?2:4,n,30,0x8e633d,leg,(u,t)=>face(.958+.042*u,t,3+4*sin(PI*u)))
    if(lod<2){
     panel(1,n,30,0x54353c,leg,(u,t)=>face(1+.011*u,t,3-14*u))
     panel(1,n,30,0xe1c99a,leg,(u,t)=>face(.969+.008*u,t,8.1))
     // A separate lining under the lifted curved corner. Join at the exact
     // lower row and pull towards the inner skirt, preserving the gait.
     panel(lod?14:23,2,30,0x754543,leg,(u,t)=>{
      const p=face(u,1/n,-9*(1-t))
      p[2]-=(1-t)*(10+21*sat((u-.73)/.27)**2)
      p[3]*=.78+t*.21
      return p
     })
    }
   }
   for(const [z,c] of lod===2?[[low+23,0xa68356]]:[[low+18,0xa68356],[low+35,linen]])ring(30,c,leg,[[z,249,191],[z+7,250,192]],sides,shape)
  })
 }
 function tiedObi({ring,box,cord,panel,count},side=false){
  const cloth=([x,y,z],a,t)=>[x,y,z+3*sin(a*4+t),.86+.11*cos(24*a+13*t)+.08*cos(37*a-11*t)]
  ring(30,0x90603e,spine,[[940,202,164],[960,202,164],[974,203,159],[990,202,158],[1052,196,156],[1112,198,155],[1137,207,166]],40,cloth)
  for(const [z,w,d] of [[969,204,162],[993,204,161],[1045,200,160],[1114,203,161]])ring(30,rope,spine,[[z,w,d],[z+5,w,d]],40,cloth)
  for(const s of [-1,1]){
   panel(count(14),4,30,0xa55538,spine,(u,t)=>{
    const x=side?-60+s*(9+78*sin(u*PI)):s*(12+114*sin(u*PI))
    const y=side?-160-24*sin(t*PI)-14*cos(u*PI)+x*x*.0019:-181-39*sin(t*PI)-18*cos(u*PI)
    return [x,y,1025+99*t+14*sin(u*PI),.81+.13*sin(u*5+1.5*t)]
   })
   cord(30,red,spine,[[0,160,1042,6],[s*23,167,1031,5],[s*34,167,984,4],[s*63,177,947+s*27,2]],4)
  }
  if(side)box(30,0x8e3f2d,spine,[-61,-163,1060],[62,45,108],-.081)
  else box(30,0x8e3f2d,spine,[0,-185,1060],[83,62,108],-.081)
 }
 piece('waist','obi','宽锦带',tiedObi)
 if(parasols)piece('waist','ameObi','锦带 · 侧结',g=>tiedObi(g,true))
 // A tied, open-sided hook sits beside the knot, level with the grip
 // binding. Its two braided straps are anchored to the wearer's sash.
 if(parasols)piece('back','tsuri','伞绦 · 腰挂',({cord,lod})=>{
  const b='spine_02'
  for(const s of [-1,1]){
   const x=63+29*s
   cord(31,0x73442d,b,[[x,-111,1047],[x,-157,1044],[x+6,-178,1022],
    [101+10*s,-207,967],[108,-217,959]],5,8)
  }
  cord(35,0x4a3121,b,[[112,-207,964],[104,-215,962],[98,-227,959],
   [98,-239,959],[105,-248,961],[119,-252,965],[123,-253,970]],4.4,9)
  if(!lod)for(const dx of [0,6])cord(31,rope,b,[[103+dx,-209,965],[108+dx,-213,969],
   [111+dx,-214,964],[107+dx,-212,958],[102+dx,-209,962]],1.8,5)
 })
 // Boot and tabi soles bend at ball_l/r. The rest sole is flat at z=0
 // except the rolled toe, matching the contact datum of the N sandals.
 for(const [id,title,upper,col] of [['kutsu','缝革沓',32,0x584038],['tabi','白足袋 · 草履',30,0xc5b79a]]){
  piece('feet',id,title,({ring,cord,panel,count,lod})=>{
   const boot=id==='kutsu'
   for(const s of [-1,1]){
    const side=s<0?'_l':'_r',foot='foot'+side,ball='ball'+side
    const bind=([,y])=>[foot,ball,sat((y-101)/60)]
    const ankle=([,,z])=>['calf'+side,foot,sat((186-z)/78)]
    const sole=(u,t)=>{
     const a=tau*u,k=cos(a),r=sin(a)
     const x=s*103-(54+7*k)*Math.sign(r)*abs(r)**.56
     const y=56+137*Math.sign(k)*abs(k)**.64
     const z=(t===0?0:22)+16*sat((y-127)/64)**2
     return [x,y,z]
    }
    panel(count(30),1,boot?32:31,boot?dark:bamboo,bind,sole,true)
    for(let k of [0,1])panel(count(30),1,boot?32:31,boot?dark:rope,bind,(u,t)=>{
     const [x,y,z]=sole(u,k)
     const f=t?.003:1
     return [s*103+(x-s*103)*f,56+(y-56)*f,22*k+(z-22*k)*f]
    },true,true)
    const rim=[[15,50,129,s*103,56],[36,53,133,s*103,56],[57,51,122,s*103,52],[76,47,96,s*103,30],[99,45,66,s*103,5],[123,49,60,s*103,-1],[145,54,60,s*103,-4]]
    ring(upper,col,bind,rim,24,([x,y,z],a,t)=>[x,y,z+sat((y-129)/54)*8+2*sin(9*a*t),.83+.17*sin(t*PI)+.035*sin(17*a)])
    if(boot){
     ring(32,col,ankle,[[118,52,58,s*103,-1],[163,59,64,s*105,-6],[205,70,78,s*107,-11],[259,77,84,s*110,-13],[305,82,92,s*110,-13]],20)
     for(const [z,w,d] of [[145,59,67],[228,77,87],[293,87,97]])ring(32,dark,ankle,[[z,w,d,s*106,-11],[z+14,w,d,s*106,-11]],20)
     if(lod===0)for(const k of [-1,1])cord(30,rope,ankle,[[s*105+25*k,52,148],[s*105-21*k,63,185],[s*105+26*k,73,223],[s*105-29*k,75,264],[s*105+28*k,82,291]],3)
    }else{
     for(let k of [-1,1])cord(30,red,bind,[[s*96,145,42],[s*96,127,72],[s*103+k*31,95,87],[s*103+k*49,47,63],[s*103+k*55,27,19]],6,7)
    }
   }
  })
 }
 piece('waist','pouch','编绳钱袋',({ring,cord})=>{
  const b=['pelvis','spine_01',.18]
  ring(32,0x6d4634,b,[[867,2],[883,58],[924,73],[973,60],[992,29],[1002,32],[1013,45],[1010,2]].map(([z,r])=>[z,r,r*.59,122,155]),24,
   ([x,y,z],a,t)=>[x,y+4*cos(9*a),z+8*sin(3*a+t),.88+.13*cos(9*a+t)])
  for(const s of [-1,1])cord(30,rope,b,[[114,76,1088],[126,122,1076],[122+19*s,155,1051],[122+27*s,167,1007],[122+17*s,176,997],[122,178,994],[122+45*s,211,947]],4)
 })
 function straps({panel,lod},width,basket=false){
  // Use the waist sash as a belt. Two short tabs on the back and a long
  // pair of shoulder straps leave both armholes free during the exchange.
  const strap=([,y,z])=>y< (basket?-170:-219)?'spine_02':spine([0,0,z])
  for(let s of [-1,1]){
   const path=[[107,-264,1060],[92,-168,1063],[92,-116,1066],[91,116,1086],[92,141,1118],[102,150,1167],[111,149,1241],[96,147,1307],[91,130,1363],[96,109,1398],[101,74,1431],[104,-2,1448],[106,-59,1432],[109,-112,1391],[111,-147,1353],[110,-229,1281],[108,-260,1268]]
   const edge=(u,i)=>{
    const [x,y,z]=path[i],q=u*2-1
    const X=s*(x+q*width*(i>=2&&i<=3?.72:1)),Z=z
    if(basket&&(i===0||i>=15)){
     // End on the curved outer wall. A flat end buried farther back
     // reappears inside the opening when the porter turns past the eye.
     const h=(Z-888)/478,r=133+48*h,d=94+42*h
     const front=-305+10*h+d*Math.sqrt(max(0,1-(X/r)**2))
     return [X,front+(i===15?6:-2),Z,.75+.33*(1-q*q)]
    }
    return [X,y+q*(i===2?6:i===3||i===4?-6:0),Z,.75+.33*(1-q*q)]
   }
   for(const [start,n] of [[0,2],[3,13]]){
    panel(lod?2:5,n,32,0x72432b,strap,(u,t)=>edge(u,start+round(n*t)))
    if(!lod)for(let j of [0,.85])panel(1,n,30,rope,strap,(u,t)=>{
     const p=edge(j+.15*u,start+round(n*t))
     p[0]+=s*1.4
     p[1]+=Math.sign(p[1])*1.2
     p[2]+=1.5
     return p
    })
   }
  }
 }
 piece('back','pack','唐草包袱',g=>{
  straps(g,16)
  g.ring(30,teal,'spine_02',[[979,12,10,0,-225],[1011,167,119,0,-241],[1135,193,128,0,-248],[1274,160,107,0,-228],[1310,74,48,0,-245],[1326,2,2,0,-251]],24,([x,y,z],a,t)=>[x,y-54-21*max(0,cos(a)),z+9*sin(5*a),.9+.1*sin(11*a+4*t)])
  for(let s of [-1,1])g.cord(30,teal,'spine_02',[[0,-310,1260,29],[s*52,-352,1300,23],[s*82,-361,1281,17],[s*101,-369,1243,6]],24,8)
 })
 piece('back','kago','竹背篓',g=>{
  straps(g,16,true)
  const {ring,rod,lod,panel,count,box}=g,b='spine_02'
  const centre=t=>-305+10*t
  const section=(t,r=0)=>[888+478*t,133+48*t+r,94+42*t+r,0,centre(t)]
  const weave=([x,y,z],a,t)=>[x,y,z,.85+.075*cos(18*a)+.064*sin(5*a+t)]
  // Basket has a closed bottom and dark inner wall. Separate narrow staves
  // and a triple bound rim remain visible on the backlit silhouette.
  ring(31,0x926936,b,[[883,1,1,0,centre(0)],section(0),section(1),section(1,-9),section(.034,-9),[904,2,2,0,centre(.034)]],36,weave)
  // Two split-bamboo rails and padded cross pieces distribute the load
  // over the wearer's back. Keep the hard vessel off the moving spine.
  for(const s of [-1,1]){
   box(33,0x785231,b,[s*76,-207,1150],[26,29,368],-.084)
   box(33,0x644126,b,[s*76,-226,981],[26,32,41])
  }
  for(const [z,y,fill] of [[1056,-178,29],[1284,-165,41]]){
   box(33,bamboo,b,[0,y-16,z],[222,27,45])
   ring(30,0x534031,b,[[-31,2],[-26,60],[-14,89],[0,91],[14,89],[26,60],[31,2]]
    .map(([h,w])=>[z+h,w,fill*(w/91)**.8,0,y]),18)
  }
  for(let t of [0,.22,.67,.98])ring(31,0x62452c,b,[section(t,6),section(t+.026,6)],36)
  if(lod<2){
   for(let t of [.955,.971,.994])ring(31,rope,b,[section(t,7),section(t+.009,7)],36)
   for(let j=0;j<18;j++){
    const a=tau*j/18
    rod(31,bamboo,b,[136*sin(a),97*cos(a)+centre(0),891],[184*sin(a),139*cos(a)+centre(1),1366],3,3,5)
   }
   if(!lod)for(let j=1;j<22;j++){
    const f=j/22
    panel(count(54),1,31,j%2?bamboo:0x997048,b,(u,t)=>{
     const a=tau*u,[z,w,d,,y]=section(f+(t-.5)*.037,3+3.5*cos(9*a+PI*j))
     return [w*sin(a),y+d*cos(a),z,.85+.15*t+.085*cos(9*a+PI*j)]
    },true)
   }
  }
 })
 piece('back','mino','蓑衣',({panel,cord,lod})=>{
  // Short collar and open chest. The shoulder fan ends above the elbow
  // instead of dropping straight over the hands.
  function poncho(u,t,depth=0){
   const a=.42+(tau-.84)*u
   const side=sin(a),front=max(0,cos(a)),rear=max(0,-cos(a)),end=sat((t-.16)/.84)
   const fall=132*(1-front)+421*rear**1.5
   const z=1456-45*(1-Math.exp(-t*9))-t*133-fall*end
   const spread=1-Math.exp(-t*8)
   const w=144+244*spread+63*t, d=126+91*spread+85*t
   const gather=6*cos(83*a)+4*sin(35*a+2*t)
   const x=side*(w+depth+gather),y=cos(a)*(d+depth+gather)-59*t
   return [x,y,z+12*t*cos(19*a),.86+.12*cos(23*a)+.13*sin(a*61)]
  }
  const tone=[0x826039,0x90733e,0x99744a,0xa78050]
  for(let j=0;j<(lod===2?2:4);j++){
   const f=1-j*(lod===2?.42:.217)
   const layer=(u,t,w)=>poncho(u,f*t,12*j+w)
   panel([80,54,26][lod],lod===2?4:8,31,tone[j],spine,(u,t)=>layer(u,t,0))
   if(lod<2){
    const n=lod?32:98
    for(let k=0;k<n;k++){
     const h=.37+.04*cos(k*65+j)
     panel(2,lod?2:4,31,[0xb08652,0x8b693b,0xbe965b,0x886539][(k+j)%4],spine,(u,t)=>{
      const x=(k+.5+(u-.5)*(.44+.67*t)+.21*sin(4*t+j))/n
      const q=h+(1.05+.05*sin(8*k-j)-h)*t
      const p=layer(x,q,5+5*sin(PI*u))
      p[3]*=.78+.27*sin(PI*u)
      return p
     })
    }
   }
  }
  for(let s of [-1,1])cord(31,rope,spine,[[s*65,139,1447],[s*12,145,1401],[s*11,150,1382],[s*33,171,1305]],5)
 })
 piece('weapon','katana','打刀 · 黑鞘',({cord,rod,box,lod})=>{
  const b='pelvis'
  cord(35,ink,b,[[-224,-625,798],[-223,-480,825],[-222,-228,897],[-219,15,989],[-212,112,1029]],18,10)
  rod(34,brass,b,[-212,100,1025],[-212,112,1030],43,43,14)
  rod(30,indigo,b,[-212,112,1030],[-210,336,1128],15,15,10)
  rod(34,brass,b,[-210,333,1126],[-210,345,1131],16)
  if(!lod)for(let j=0;j<11;j++)box(30,linen,b,[-225,128+j*19,1038+j*8.2],[4,6,13],.8)
 })
 piece('weapon','yari','素枪 · 负架',({rod,panel})=>{
  const b='spine_02'
  rod(33,wood,b,[-268,-205,377],[271,-180,1961],12,10)
  rod(34,iron,b,[262,-180,1936],[282,-179,1996],16)
  panel(2,1,34,0xa7a3a0,b,(u,t)=>[282+63*t+(u-.5)*(37-36*t),-179-7*sin(u*PI),1994+176*t])
 })
 piece('weapon','yumi','和弓 · 负架',({cord,rod})=>{
  const b='spine_02'
  cord(33,wood,b,[[-213,-190,398,5],[-185,-255,595,11],[-112,-290,815,14],[0,-298,1121,14],[134,-277,1490,11],[236,-200,1840,7],[283,-180,2005,4]],12)
  rod(30,linen,b,[-213,-190,398],[283,-180,2005],1.6)
 })
 // Held objects share bind-space grips with livingRig. A prop can be
 // selected independently of its associated garment or occupation.
 // Fixtures use the floor root, not the moving pelvis. Only the sleeping
 // mat is also used by a resting resident with a reserved, fixed floor spot.
 piece('fixture','stool','榉木矮凳',({box,rod,lod})=>{
  const at=(x,y,z)=>[x,y-290,z]
  for(let s of [-1,1]){
   box(33,wood,'root',at(0,86.5*s,364),[450,172,50])
   box(33,0x603b27,'root',at(0,s*120,308),[350,32,65])
   box(33,wood,'root',at(s*171,0,306),[34,220,60])
   box(33,wood,'root',at(s*171,0,115),[29,224,36])
   for(let i of [-1,1]){
    box(33,0x75482e,'root',at(s*171,i*119,169.5),[51,53,339])
    if(!lod)rod(33,dark,'root',at(s*171,i*115,388),at(s*171,i*115,389.6),6)
   }
  }
  box(33,wood,'root',at(0,0,126),[383,29,35])
 })
 piece('fixture','anvil','锻台 · 方砧',({ring,box,rod,lod})=>{
  const profile=(z,r)=>[z,r,r*.94,55,626]
  ring(33,0x765038,'root',[[0,246],[48,236],[228,191],[632,184],[817,199],[820,2]].map(pair=>profile(...pair)),24,([x,y,z],a,t)=>[x,y,z,.87+.08*cos(a*11)+.09*t])
  for(const [z,r] of [[106,230],[739,202]])ring(34,0x413634,'root',[profile(z,r),profile(z+32,r-2)],24)
  box(34,0x433b37,'root',[55,626,833],[309,327,40])
  box(34,iron,'root',[55,626,898],[264,279,103])
  box(34,0x777575,'root',[55,626,954],[280,295,18])
  if(!lod)for(let s of [-1,1])for(let i of [-1,1])rod(34,dark,'root',[55+140*s,626+i*142,851],[55+140*s,626+i*142,859],9)
 })
 // Local +Y points toward the head. A rush mat with folded cloth binding,
 // a stitched bolster and a shallow depression in the pillow stuffing.
 // The low levels keep the folded sides, sewn outline and contact height.
 piece('fixture','bedding','蔺草薄席 · 细麻布枕',({panel,cord,lod})=>{
  const b='root',border=0x344249,thread=0xc2a976,warp=0xa28b54
  const nx=[4,3,2][lod],ny=[28,14,8][lod],bands=4
  // Keep the same four strips on each level. Independent 0..1 UVs fit
  // the quantized vertex stream and preserve the pitch of the weave.
  for(let j=0;j<bands;j++){
   panel(nx,ny,31,warp,b,(u,t)=>{
    const h=(j+t)/bands,y=1840*h-900,x=910*(u-.5)
    const ripple=cos(PI*h*bands*ny)
    const stripe=sin(y*.37+.34*cos(9*u))+cos(y*.067+.14*sin(15*u))
    const light=.95+.047*stripe+.034*ripple+.018*sin(x*.043+h*11)
    return [x,y,12+.21*stripe+.34*ripple,light,t,u]
   })
  }
  panel(1,ny*bands,31,0x71623d,b,(u,t)=>[455-910*u,1840*t-900,1])
  // Fold the selvage around the edge, with a flax stripe and a line of
  // staggered running stitches cut into the two darker longitudinal bands.
  for(const side of [-1,1])for(const along of [false,true]){
   const half=along?455:920,d=along?920:455,w=along?39:17,n=along?ny*bands:[11,5,3][lod]
   const at=(l,t,z)=>along?[side*l,20+side*(2*t-1)*d,z]:[-side*(2*t-1)*d,20+side*l,z]
   const profile=[[half-w,11.2],[half-w+2,13.8],[half-2,14.2],[half+2,11],[half+2,4],[half,1],[half-2,1]]
   const H=(along?0:.63)
   panel(profile.length-1,n,30,border,b,(u,t)=>{
    const [l,z]=profile[round((profile.length-1)*u)],flex=.34*sin(19*t+side)
    return [...at(l,t,z+(z>5?H+flex:0)),.91+.06*sin(61*t)+.074*cos(13*u)]
   })
   if(lod===2)continue
   panel(1,n,31,thread,b,(u,t)=>at(half-w+5+u*3.7,t,14.65+H+.24*sin(t*19+side)))
   if(along&&!lod)for(let j=0;j<40;j++){
    panel(1,1,30,thread,b,(u,t)=>at(half-9+u*1.9-.8*t,(j+.12+.36*t)/40,14.9))
   }
  }
  // The top and bottom are separate pieces of linen. Their common cut
  // pulls inward near each corner. The raised piping covers that seam.
  const m=[16,10,6][lod],n=[12,8,4][lod]
  const medium=[0,1,2,4,6,8,10,12,14,15,16]
  const pillow=(u,t,top=true)=>{
   // Keep the two printed bands fixed across the L0/L1 boundary.
   if(lod===1)u=medium[round(m*u)]/16
   const x=2*u-1,y=2*t-1
   const tense=max(0,(1-x*x)*(1-y*y)),stuff=tense**.37
   const pinch=Math.exp(-10*(x*x+y*y)),fold=sin(17*x+2*y)+.64*sin(31*y-3*x)
   const stress=stuff*(1-stuff)*4
   const z=top?53+52*stuff-7*pinch+1.56*fold*stress:53-40*stuff
   const X=195*x*(1-.064*y**6),Y=662+155*y*(1-.087*x**6)
   return [X,Y,z,(.78+.22*stuff+.057*fold*stress)*(top?1:.71)]
  }
  panel(m,n,44,0xddc59e,b,pillow)
  panel(m,n,44,0xbb9c73,b,(u,t)=>pillow(1-u,t,false))
  if(lod===2)return
  const seam=[]
  for(let i=0;i<m;i++)seam.push(pillow(i/m,0))
  for(let i=0;i<n;i++)seam.push(pillow(1,i/n))
  for(let i=0;i<m;i++)seam.push(pillow(1-i/m,1))
  for(let i=0;i<n;i++)seam.push(pillow(0,1-i/n))
  cord(44,0x8f633a,b,[...seam,seam[0]].map(p=>p.slice(0,3)),2.2,5)
  // Follow the actual tessellated linen, not the continuous analytic
  // surface, so a fine fold does not swallow the printed side bands.
  for(const s of [-1,1]){
   const k=s===1?m-2:1
   panel(1,n,44,0x465861,b,(u,t)=>{
    const a=pillow(k/m,t),c=pillow((k+1)/m,t)
    const p=mix(a,c,.16+.68*u)
    p[2]+=1.2
    return p
   })
  }
 })
 piece('tool','crate','绑绳木箱',({box,rod,lod})=>{
  const b='ik_hand_gun'
  box(33,wood,b,[0,370,1020],[422,288,283])
  for(let s of [-1,1]){
   for(let k of [-1,1])box(33,bamboo,b,[0,370+149*s,1020+k*119],[430,10,33])
   box(31,rope,b,[113*s,370,1165],[13,302,10])
   for(let k of [-1,1])box(31,rope,b,[113*s,370+k*155,1020],[13,9,292])
   if(!lod)for(let j=0;j<3;j++)rod(33,0x51392b,b,[-210,370+144*s,950+j*70],[210,370+144*s,950+j*70],2)
  }
 })
 // A lidded travelling basket. The long flats at +/-211 mm also receive
 // the wrists in the deep (-130 mm) direct pass, beyond the counter grip.
 piece('tool','hamper','篾编竹笼 · 双缚',({panel,cord,rod,lod})=>{
  const b='ik_hand_gun',rows=[18,10,4][lod],edge=[],rounds=[3,2,1][lod]
  for(let s=0;s<4;s++){
   const dx=s===0||s===3?1:-1,dy=s<2?1:-1
   const side=s%2?[12,6,2][lod]:[18,9,4][lod]
   for(let j=0;j<rounds;j++){
    const a=(s+j/rounds)*PI/2
    edge.push([dx*195,dy*130,cos(a),sin(a)])
   }
   for(let j=0;j<side;j++){
    const t=1-2*j/side
    edge.push(s%2?[dx*195,dy*t*130,dx,0]:[dx*t*195,dy*130,0,dy])
   }
  }
  function wall(u,r,z,g=1){
   const [x,y,n,m]=edge[round(u*edge.length)%edge.length]
   return [x+n*r,370+y+m*r,z,g]
  }
  // A tight inner skin with crossed canes proud of the surface. Keep
  // the same rounded footprint, flat base and upper knots at every LOD.
  panel(edge.length,rows,31,bamboo,b,(u,t)=>{
   const j=round(t*rows),i=round(u*edge.length),over=(i+j)%2
   return wall(u,15+1.1*over-3*max(0,1-4*t),874+272*t,.84+.21*over+.045*cos(17*t+8*PI*u))
  },true,true,true)
  if(lod<2)for(let i=0;i<edge.length;i+=2){
   panel(1,rows,31,i%6?0xbc965e:0xac7f43,b,(u,t)=>{
    const over=round(rows*t)%2
    return wall((i+u)/edge.length,14.7+3.2*over-3*max(0,1-4*t),881+t*238,.82+.19*over)
   })
  }
  for(const [z,r,h] of [[875,16,13],[1092,19,10],[1121,20,29],[1150,18,10]]){
   panel(edge.length,3,31,h===29?0xbb9156:0x735335,b,(u,t)=>{
    const j=round(t*3)
    return wall(u,r+[ -5,1,1,-5 ][j],z+[0,2,h-2,h][j],[.64,.98,1.12,.89][j])
   },true,false,z===1121)
  }
  panel(edge.length,1,31,0xc09b63,b,(u,t)=>wall(u,13-3*t,1160+3*t,.84+.16*t),true,true)
  if(!lod){
   // Broad, flat top spokes tucked underneath the two ties.
   for(let j=-9;j<=9;j++)panel(1,12,31,0xa37843,b,(u,t)=>{
    const f=(j+round(12*t)+10)%2
    return [j*20+(u-.5)*14,231+278*t,1163.5+1.4*f,.86+.2*f]
   })
   for(let s of [-1,1])for(let j=-4;j<=4;j++)rod(31,rope,b,[j*41-3,370+s*149,1120],[j*41+3,370+s*152,1157],2.1)
  }
  for(const s of [-1,1]){
   const x=113*s
   // Return the tied ends to the outer face so the centre of the lid
   // stays low enough for the proprietor's inspection stroke.
   const path=[[216,1090],[216,896],[221,882],[236,879],[504,879],[519,882],
    [524,896],[524,1090],[526,1154],[514,1165],[226,1165],[214,1154],[216,1090]]
   for(const side of lod===2?[0]:[-1,1]){
    cord(31,side<0?0x54412c:0x806039,b,path.map(([y,z])=>[x+side*4.1,y,z]),5,8)
   }
   if(lod<2){
    cord(31,rope,b,[[x-12,217,1074],[x-9,208,1084],[x+11,208,1087],[x+11,217,1092]],3.8)
    cord(31,0x785331,b,[[x+6,214,1093],[x+14,209,1084],[x+31,213,1063],[x+34,218,1042]],3)
    rod(31,rope,b,[x-11,210,1090],[x+10,207,1094],3)
   }
  }
 })
 piece('tool','sack','草绳米俵',({ring,cord,lod})=>{
  const b='ik_hand_gun'
  ring(31,0xb09664,b,[[871,1],[882,109],[918,166],[1005,211],[1073,199],[1124,154],[1153,61],[1163,1]].map(([z,r])=>[z,r,.71*r,0,370]),28,([x,y,z],a,t)=>[x,y,z+2*cos(13*a),.93+.06*sin(17*a+3*t)])
  for(const [z,w] of [[936,186],[1028,214],[1107,177]])ring(31,0x6b4c30,b,[[z,w,w*.71,0,370],[z+13,w+1,w*.71+1,0,370]],28)
  if(lod<2)for(const s of [-1,1]){
   const x=s*68
   cord(31,0x967348,b,[[x,446,880],[x,484,916],[x,524,1004],[x,511,1077],[x,478,1126],
    [x,398,1159],[x,370,1161],[x,342,1159],[x,262,1126],[x,229,1077],[x,216,1004],[x,256,916],[x,294,880],[x,446,880]],6.4)
  }
  if(!lod){
   cord(31,rope,b,[[-101,370,1152],[-68,370,1168],[0,370,1170],[68,370,1168],[101,370,1152]],6)
   for(const s of [-1,1])cord(31,bamboo,b,[[0,370,1168],[s*21,346,1179],[s*38,356,1175],[0,371,1174],[-s*24,398,1161]],5)
  }
 })
 piece('tool','bolt','绢卷',({rod})=>{
  const b='ik_hand_gun'
  for(const [y,z,col] of [[307,980,teal],[422,980,red],[360,1076,linen]]){
   rod(30,col,b,[-207,y,z],[207,y,z],58,58,20)
   for(const s of [-1,1]){
    rod(37,linen,b,[s*207,y,z],[s*211,y,z],58,3,20)
    rod(33,bamboo,b,[s*207,y,z],[s*221,y,z],12,12,10)
    rod(30,rope,b,[s*90,y,z],[s*112,y,z],60,60,20)
   }
  }
 })
 // Lash the three existing rolls at their original 101 mm binding bands.
 // The outline is the tangent envelope of all three cores. Its two rear
 // loops span the goods socket and the sash's own blended weights.
 if(carrySilk)piece('sling','tazuna','双股绢绳 · 带钩',({cord,rod,panel,lod,count})=>{
  const cargo='ik_hand_gun',belt=spine
  const wrap=(x,r)=>{
   const points=[],n=[6,4,2][lod]
   for(const [y,z,from,to] of [[422,980,-PI/2,.574],[360,1076,.574,2.637],[307,980,2.637,1.5*PI]]){
    for(let k=0;k<=n;k++){
     const angle=from+(to-from)*k/n
     points.push([x,y+r*cos(angle),z+r*sin(angle)])
    }
   }
   points.push(points[0])
   return points
  }
  for(const side of [-1,1]){
   const x=101*side
   if(lod===2)cord(31,0x6d3828,cargo,wrap(x,63),6.3,8)
   else for(const k of [-1,1])cord(31,k<0?0x673b31:0x99552e,cargo,wrap(x+4*k,64),4.2,7)
   // A short leather loop under the upper lip of the sash and a bamboo pin.
   cord(32,0x4b3329,belt,[[x,126,1086],[x,149,1087],[x,160,1105],[x,149,1112],[x,135,1109]],6.2,8)
   rod(33,0xa7804f,belt,[x-19,159,1106],[x+19,159,1106],6,6,8)
   // Author the ends in their respective reference frames. A single span
   // interpolates between the pin and the lashing even during release.
   panel(count(8),1,31,0x783e26,p=>p[6]?cargo:belt(p),(u,t)=>{
    const q=tau*u,d=5*sin(q)
    return [x+7*cos(q),t?337+d*.5:159,t?1136+d*.8660254:1107+d,
     .89+.11*cos(2*q),t,u,t]
   })
   // Folded knot and loose ends on the outward roll. Gravity runs down
   // the rear-tilted local frame once the bundle reaches the belt.
   const front=(dx,y,z)=>[x+side*dx,y,z]
   cord(31,0x93482c,cargo,[front(-13,465,1007),front(-9,483,1014),
    front(9,484,1011),front(14,475,1003)],6.2,8)
   cord(31,0x6e3329,cargo,[front(-9,481,1014),front(-5,484,983),
    front(-2,490,944),front(-15,472,904),front(-11,450,878)],4,7)
   if(lod!==2){
    cord(31,0xa96232,cargo,[front(8,477,1010),front(11,490,972),
     front(22,483,948),front(29,467,918)],3.3,6)
    rod(35,brass,cargo,front(-12,458,887),front(-11,452,880),5.1,5,8)
   }
  }
 })
 const grip=[264,69,739],hand='hand_r',R=(x=0,y=0,z=0)=>[x+grip[0],y+grip[1],z+grip[2]]
 piece('tool','bucket','木桶',({ring,cord,rod})=>{
  const hand='ik_hand_gun'
  const bind=([x,y,z])=>R(x,z,-y)
  ring(33,bamboo,hand,[[-410,2],[-404,115],[-155,133],[-155,121],[-391,102],[-390,1]],16,([x,y,z],a,t)=>[...bind([x,y,z]),t>.51?.68:.87+.09*cos(7*a)])
  for(const [h,r] of [[-373,120],[-201,133]])ring(34,iron,hand,[[h,r],[h+17,r+1]],16,bind)
  for(const s of [-1,1])cord(31,rope,hand,[R(s*132,-175),R(s*119,-65),R(s*74,-9),R(s*38,0)],6)
  rod(33,wood,hand,R(-51),R(51),12)
 })
 // A paper hand lantern, rigid in the same socket as the pail. +Y up and
 // -Z forwards in this frame. Keep one shared centre for geometry and light.
 const lamp=R(0,-285),socket=names.ik_hand_gun
 // In the socket frame +Y points up the shaft. The unfolded umbrella is
 // the bind pose. Vertex UVs encode hinge group, azimuth and fold depth.
 if(parasols)piece('tool','parasol','竹骨 · 蛇目油纸伞',({ring,panel,lod})=>{
  const bone='ik_hand_root',lacquer=0x37201b
  const turned=(metal,color,profile,n=18,slide=false)=>{
   ring(slide?49:metal,color,bone,profile,n,([x,y,z],a,t)=>[
    ...R(x,z,-y),.92+.08*sin(8*a+3*t),t,slide?3.05+.90*a/tau:a/tau])
  }
  turned(33,0x886139,[[-90,2],[-87,9],[-54,10],[58,10],[65,8],[739,7],[746,1]])
  turned(35,lacquer,[[-89,3],[-87,10],[-81,11],[51,11],[55,9]])
  turned(33,0xa98250,[[432,10],[434,15],[484,15],[489,18],[495,11],[509,11],[514,17],[519,10]],18,true)
  turned(35,0x5a3325,[[724,9],[732,17],[744,19],[752,24],[758,21],[765,13],[778,10],[780,1]],24)
  if(lod!==2){
   for(const h of [69,226,391,587,716])turned(33,0x583820,[[h,8],[h+2,9],[h+5,8]],12)
   for(const h of [-77,-70,42,49,759])turned(34,brass,[[h,h===759?21:11.4],[h+3,h===759?18:11.4]])
   for(const h of [436,442,478,485])turned(34,h<445?red:lacquer,[[h,15.5],[h+3,16]],14,true)
  }
  const count=[36,24,12][lod],slices=[4,2,2][lod],n=count*slices
  const axial=(u,r,y,x=0)=>{
   const c=cos(tau*u),s=sin(tau*u)
   return R(r*c-x*s,y,r*s+x*c)
  }
  const rise=541/573.3942797063814,fall=190/573.3942797063814
  const knot=292.2161018426851
  // Split bamboo ribs and their stays meet on a pin. Keep one azimuth
  // across each member so its cross section does not shear when folding.
  for(let j=0;j<count;j++){
   const a=j/count
   for(let kind=1;kind<=2;kind++){
    const rib=kind===1
    const r=rib?541:rise*knot,y=rib?-190:228-fall*knot
    const norm=hypot(r,y),start=rib?743:515
    panel([5,4,3][lod],1,49,rib?0xbc8c55:0xa6794c,bone,(u,t)=>{
     const b=tau*u,d=(rib?3.55-.95*t:2.55)*cos(b)
     return [...axial(a,14+t*r-d*y/norm,start+t*y+d*r/norm,3.14*sin(b)),
      .91+.12*sin(3*a*tau)+.05*cos(b),t,kind+.05+.9*a]
    },true)
    if(rib&&!lod)panel(6,3,49,lacquer,bone,(u,t)=>{
     const d=3.55*cos(tau*u),l=.978+.022*t
     return [...axial(a,14+r*l+d*fall,start+y*l+d*rise,3.58*sin(tau*u)),1,t,1.05+.9*a]
    },true,true,true)
   }
  }
  // The undyed ring and narrow indigo border share the same sampled edge
  // as the coloured sheets. Both sides of the paper are visible from below.
  const paper=(kind,color,rows)=>panel(n,rows.length-1,49,color,bone,(u,v)=>{
   const t=rows[round(v*(rows.length-1))],a=tau*u
   const trough=(1-cos(count*a))*.5
   const bow=3.8+3.1*sin(PI*t)-trough*(.9+1.8*t)+.35*sin(3*a)*t
   const r=14+541*t+fall*bow,y=743-190*t+rise*bow
   const stain=.96+.041*cos(12*a)+.038*sin(17*a)+.061*trough+.024*sin(9*a+t*8)
   const crease=t*trough
   return [...axial(u,r,y),stain,crease,kind+.05+.90*u]
  },true)
  paper(0,0xbc4832,lod?[.002,.39,.686]:[.002,.073,.195,.38,.536,.686])
  paper(4,0xe6c794,lod?[.686,.793]:[.686,.741,.793])
  paper(0,0xbc4832,[.793,.958])
  paper(4,indigo,[.958,.993])
 })
 piece('tool','lantern','巡夜 · 竹骨提灯',({panel,ring,cord,rod,lod})=>{
  const b='ik_hand_gun',lacquer=0x38201a,bind=([x,y,z])=>[lamp[0]+x,lamp[1]+z,lamp[2]-y]
  const radius=t=>84+24*(1-(2*t-1)**4)
  const at=(a,t,r)=>bind([-r*sin(a),r*cos(a),224*t-112])
  const sides=[28,16,10][lod],rows=[32,12,6][lod]
  panel(sides,rows,42,0xffcb85,b,(u,t)=>{
   const a=tau*u,j=round(rows*t),fold=!lod&&j%2===0?1.6:0
   const falloff=.64+.36*sin(PI*t)-.05*fold+.024*sin(13*a+3*t)
   return [...at(a,t,radius(t)-fold),falloff]
  },true)
  for(const s of [-1,1]){
   const end=s<0?[[ -133,1],[-133,76],[-129,88],[-118,91],[-109,89]]:
                        [[109,89],[118,91],[128,88],[132,76],[132,1]]
   ring(35,lacquer,b,end,28,bind)
   if(lod!==2)ring(34,brass,b,[[s*119-2,92],[s*119+2,92]],28,bind)
   const x=s*79
   cord(34,iron,b,[R(s*47),R(s*71,-7),R(x,-36),R(x,-164)],4,6)
   if(lod!==2){
    rod(34,brass,b,R(x,-166,-16),R(x,-166,16),7)
    rod(34,brass,b,R(43*s),R(52*s),11,11,8)
   }
  }
  rod(33,wood,b,R(-55),R(55),10,10,10)
  // Thin split bamboo uprights follow the actual paper ribs.
  const count=[8,6,4][lod]
  for(let i=0;i<count;i++){
   const a=tau*(i+.5)/count
   panel(1,[10,6,4][lod],33,0x5e3821,b,(u,t)=>at(a+(u-.5)*.044,t,radius(t)+2.1))
  }
  if(lod!==2){
   for(const j of lod?[1,5]:[2,4,6,8,10,12,14])panel(sides,1,31,j===2||j===14?red:0xaa6739,b,(u,v)=>{
    const t=j/(lod?6:16)+(v-.5)*(j===2||j===14?.022:.0075)
    return at(tau*u,t,radius(t)+.55)
   },true)
   // A dark diamond inside an open lozenge on each broad face.
   for(const a of [0,PI]){
    for(const s of [-1,1])for(const h of [-1,1]){
     panel(1,4,35,lacquer,b,(u,t)=>{
      const z=.5+h*(.181-.033*u)*(1-t)
      return at(a+s*t*(.36-.064*u),z,radius(z)+3.5)
     })
    }
    panel(3,4,35,lacquer,b,(u,t)=>at(a+(2*u-1)*(.135-.128*abs(2*t-1)),.425+.15*t,112))
   }
  }
  rod(33,linen,b,bind([0,0,-124]),bind([0,0,-19]),16,13)
  rod(34,dark,b,bind([0,0,-19]),lamp,2)
  ring(43,0xffeda7,b,[[-7,2],[2,8],[19,1]],7,bind)
 })
 function lanternLight(a,skin,offset=0){
  if(a.suit?.prop!=='lantern')return null
  const k=offset+16*socket
  const d=j=>skin[k+j]*lamp[0]*.001+skin[k+4+j]*lamp[1]*.001+skin[k+8+j]*lamp[2]*.001+skin[k+12+j]
  const x=d(0),y=d(1),c=cos(a.angle),s=sin(a.angle)
  return [a.x+a.width*(s*x+c*y),a.y+a.width*(-c*x+s*y),a.z+a.height*d(2)]
 }
 for(const [id,label] of [['broom','竹帚'],['hoe','锄']])piece('tool',id,label,({rod,box,lod})=>{
  rod(33,bamboo,hand,R(0,-918),R(0,457),13,12)
  if(id==='hoe'){
   box(34,iron,hand,R(0,-870,-68),[128,15,163],.2)
   box(34,dark,hand,R(0,-870),[61,73,44])
  }else{
   const count=[17,9,5][lod]
   for(let j=0;j<count;j++){
    const s=j/(count-1)-.5
    rod(31,j%2?bamboo:rope,hand,R(52*s,-752),R(248*s,-1000+15*cos(j*22),14*sin(11*j)),11,11+lod*6,5)
   }
   for(let h of [-760,-811])rod(31,dark,hand,R(-47,h),R(47,h),10)
  }
 })
 piece('tool','hammer','小槌',({rod,box})=>{
  rod(33,wood,hand,R(0,-95),R(0,44,-225),15)
  box(34,iron,hand,R(0,41,-211),[77,92,122])
 })
 piece('tool','pestle','药杵与药钵',({rod,ring})=>{
  rod(33,bamboo,hand,R(0,-124),R(0,124),22,16,12)
  ring(38,0x8c7666,'hand_l',[[-80,1],[-75,56],[9,112],[10,106],[-47,66],[-64,1]],22,([x,y,z])=>[x-157,z+80,717-y])
 })
 // Original single-stroke diagrams in mm. Columns advance right to left.
 // +Z is down the writer's page, +Y is its normal. Trace sampling and
 // ink geometry share the same centreline, including the turn of a hook.
 const brushLines={
  一:[[-8,1,1,0,8,-1]],
  二:[[-6,-4,6,-5],[-9,6,0,5,9,5]],
  三:[[-7,-6,6,-7],[-5,0,5,-1],[-9,7,-2,6,8,6]],
  十:[[-9,-1,8,-2],[0,-9,.4,-1,0,9]],
  米:[[-6,-7,-4,-4],[7,-8,4,-4],[-8,-1,8,-2],[0,-9,.3,0,0,9],[-1,-1,-4,4,-9,7],[1,-1,5,4,9,6]],
  斗:[[-6,-8,-3,-6],[-8,-3,-4,-1],[-9,4,1,2,9,1],[3,-9,3.4,3,3,9]],
  文:[[-1,-9,1,-7],[-9,-4,8,-5],[4,-4,2,1,-2,5,-8,8],[-5,-3,-1,2,4,6,9,8]],
  出:[[-6,-7,-6,-1,6,-2],[6,-7,6,-1],[0,-9,0,7],[-8,2,-8,8,8,7],[8,2,8,9]],
  入:[[-1,-4,-3,2,-8,8],[-5,-8,-1,-9,2,-1,5,5,9,8]],
  日:[[-6,-8,-6,9],[-6,-8,6,-9,6,9],[-6,0,5,-1],[-6,8,6,7]],
  月:[[-5,-8,-5,2,-6,6,-8,9],[-5,-8,6,-9,6,8,3,7],[-5,-3,5,-4],[-5,2,5,1]],
  五:[[-7,-7,7,-8],[0,-7,-3,7],[-6,-1,5,-2,4,7],[-9,8,9,7]]
 }
 function strokes(char,x,z,k=1){
  return brushLines[char].map(line=>{
   const points=[]
   for(let i=0;i<line.length;i+=2)points.push([x+k*line[i],z+abs(k)*line[i+1]])
   return points
  })
 }
 // A generic sample entry, independent of inventory and sale amounts.
 const writing=[...strokes('入',-62,686),...strokes('三',-62,717),...strokes('十',-62,748),
  ...strokes('二',-91,698),...strokes('文',-91,738)]
 let span=0
 for(let i=0;i<writing.length;i++){
  const path=writing[i],prev=writing[i-1]?.at(-1)
  const gap=prev?hypot(...sub(prev,path[0])):0
  const length=path.slice(1).reduce((n,p,j)=>n+hypot(...sub(p,path[j])),0)
  path.lengthMM=length
  path.start=span+(prev?.037+.0036*gap:.021)
  span=path.end=path.start+.063+.004*length
 }
 for(const line of writing){
  line.start/=span;line.end/=span
  let length=0
  line.u=line.map((p,k)=>(length+=k?hypot(...sub(p,line[k-1])):0)/line.lengthMM)
 }
 function atLine(line,t){
  let k=1
  while(k<line.length-1&&t>line.u[k])k++
  return mix(line[k-1],line[k],sat((t-line.u[k-1])/(line.u[k]-line.u[k-1])))
 }
 function trace(seconds){
  const progress=sat(seconds*.25)
  let pair=writing.at(-1).at(-1),lift=0
  for(let i=0;i<writing.length;i++){
   const line=writing[i]
   if(progress>line.end)continue
   if(progress<line.start){
    const prev=writing[i-1],gap=line.start-(prev?.end||0)
    const u=1-(line.start-progress)/gap
    pair=mix(prev?.at(-1)||line[0],line[0],u*u*(3-2*u))
    lift=prev?min(.010,.002+.19*gap)*sin(PI*u)**2:0
   }else pair=atLine(line,(progress-line.start)/(line.end-line.start))
   break
  }
  return {x:pair[0]*.001,y:.078,z:pair[1]*.001,lift,progress}
 }
 const ledger={trace,starts:writing.map(line=>line.start)}
 piece('tool','ledger','线装出入簿与竹笔',({panel,box,rod,cord,lod})=>{
  const pen='ik_hand_r',book='ik_hand_l',paper=0xe2d3ac,soot=0x342f2b,seal=0x9a432b
  const spineX=-165
  function patch(mat,col,x,y,z,w,h,reverse=false){
   panel(1,1,mat,col,book,(u,t)=>[x+w*(reverse?u-.5:.5-u),y,z+h*(t-.5)])
  }
  // Vary stroke pressure along the line. Every pair of vertices either
  // has a fixed level or the exact phase of the tip on this cross-section.
  function letter(line,mat,y,w,col,reverse=false){
   const animated=mat===45,points=[],times=[]
   for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],length=hypot(...sub(a,b))
    const steps=animated?[max(2,round(length/2.05)),2,1][lod]:!lod&&length>5?3:1
    for(let k=i===1?0:1;k<=steps;k++){
     const t=k/steps
     const p=mix(a,b,t)
     if(!animated&&k&&k<steps){
      const curve=sin(PI*t)*(.024+.01*sin(a[0]+.3*a[1]))
      p[0]+=curve*(b[1]-a[1]);p[1]-=curve*(b[0]-a[0])
     }
     points.push(p)
     if(animated)times.push(line.start+(line.end-line.start)*(line.u[i-1]*(1-t)+line.u[i]*t))
    }
   }
   const n=points.length-1
   panel(1,n,mat,col,book,(u,t)=>{
    const k=round(n*t),p=points[k]
    const [dx,dz]=unit(sub(points[min(n,k+1)],points[max(0,k-1)]))
    const fade=animated?.42:.6+.13*cos(line[0][0]*2.31)
    const r=(u-.5)*w*(.98-fade*t+.41*sin(PI*t))*(reverse?-1:1)
    return [p[0]-dz*r,y,p[1]+dx*r,.86+.16*t+(animated?0:.075*sin(.4*p[0]+.8*p[1])),t,animated?times[k]:u]
   })
  }
  for(const s of [-1,1]){
   const mat=s>0?46:37,cover=s>0?47:30
   // Threaded cover boards. Leave a narrow valley where the gatherings
   // pull the loose sheets in along the binding. The ruling is flat.
   box(cover,0x304359,book,[spineX+62*s,51,728],[124,4,160])
   const fold=[[0,74.5],[5,76.9],[11,78],[110,78],[117,78],[121,77.35]]
   panel(fold.length-1,2,mat,paper,book,(u,t)=>{
    const j=round((fold.length-1)*(s>0?1-u:u)),[d,y]=fold[j]
    return [spineX+d*s,y,651+154*t,[.7,.91,.97,1,.98,.88][j]]
   })
   const rim=[[0,-77],[5,-77],[11,-77],[110,-77],[117,-77],[121,-77],[121,77],
    [117,77],[110,77],[11,77],[5,77],[0,77]]
   const layers=[26,10,2][lod]
   panel(rim.length,layers,mat,0xcbbb94,book,(u,t)=>{
    const j=round((s>0?1-u:u)*rim.length),[d,z]=rim[j%rim.length]
    const k=round(t*layers),r=k%2
    const h=d===0?74.5:d===5?76.9:d===121?77.35:78
    const lip=r*(.23+.24*sin(k*19+3*j))
    return [spineX+s*(d+(d===121?lip:0)),53+(h-53)*t,728+z+Math.sign(z)*lip,.78+.18*r+.03*cos(k+j)]
   },true)
   for(const z of [668,788])patch(mat,seal,spineX+64*s,78.18,z,103,.64)
   for(const x of s<0?[13,44,74,115]:[13,59,89,115])patch(mat,0xab6e49,spineX+x*s,78.15,728,.54,121)
   if(!lod){
    for(const z of [670,786])patch(mat,seal,spineX+64*s,78.16,z,103,.28)
    for(const z of [651,805])rod(cover,0x6e775e,book,[spineX,51,z],[spineX+123*s,51,z],1.65)
   }
   // Thread passes through the four binding stations and returns under
   // the cover. Both halves fold about the same line over the spine.
   for(const z of [662,704,752,794]){
    cord(mat,0xb89c63,book,[[spineX,75.5,z],[spineX+4*s,77.65,z],[spineX+8*s,78.7,z],
     [spineX+8*s,50,z],[spineX+6*s,48.95,z],[spineX,48.95,z]],.9,6)
   }
   if(lod<2)for(const y of [49,78.4]){
    rod(mat,0x907447,book,[spineX+7*s,y,662],[spineX+7*s,y,794],.7,.7,6)
   }
  }
  // The outside title is written on the reverse so it reads upright
  // after the cover has rotated onto the left block.
  patch(46,0x9e7750,-72,48.72,710,30,90,true)
  patch(46,paper,-72,48.59,710,27,87,true)
  for(const [j,char] of ['出','入'].entries())for(const line of strokes(char,-72,686+25*j,-1.02))letter(line,46,48.31,2.45,soot,true)
  patch(46,seal,-72,48.26,737,12,13,true)
  for(const x of [-74,-70])patch(46,paper,x,48.12,737,1.1,9,true)
  if(lod<2){
   // Both dates are illustrative entries in the prop, unrelated to the
   // live clock. The earlier day's ink has dried to a lighter warm grey.
   for(const [j,col] of ['五月十日','米二斗','三十文'].entries()){
    const x=[-193,-224,-257][j]
    for(let k=0;k<col.length;k++){
     const drift=sin(2.3*k+4.2*j),tilt=cos(3.7*k-2*j)
     for(const line of strokes(col[k],x+1.43*drift,685+[23,28,26][j]*k+1.5*tilt,[.67,.81,.76][j]+.048*drift)){
      letter(line,37,78.38,[1.51,1.89,1.74][j]+.084*tilt,j===1?0x423634:0x514641)
     }
    }
   }
   patch(37,seal,-255,78.35,768,15,14)
   for(const line of strokes('入',-255,768,.56))letter(line,37,78.62,1.31,paper)
   for(const [k,char] of [...'五月十一日'].entries()){
    const x=-127+.96*sin(3.7*k),z=[684,704,724,741,759][k]
    for(const line of strokes(char,x,z,.615+.041*cos(1.3*k)))letter(line,46,78.31,1.44,0x463a33)
   }
  }
  for(const line of writing)letter(line,45,78.42,lod===2?2.8:2.23,0x29252a)
  // Keep the same bamboo grip and nib axis in the IK frame. Bone collar,
  // fine binding and a lacquered tip distinguish the butt from the brush.
  rod(33,0xb48749,pen,R(0,-42,-58),R(0,134,201),6.5,5.9,12)
  rod(35,ink,pen,R(0,124,186),R(0,135,203),6.8,6.9,12)
  rod(35,ink,pen,R(0,135,203),R(0,135.6,203.9),6.9,.3,12)
  rod(37,0xd4c28d,pen,R(0,-33,-44.7),R(0,-42,-58),6.7,6.65,12)
  for(const [y,z] of [[-32,-43.1],[120,180]])rod(35,red,pen,R(0,y,z),R(0,y+2.3,z+3.4),6.65,6.65,10)
  if(!lod)for(let k=0;k<4;k++){
   const y=-41+k*1.73,z=-56.4+k*2.55
   rod(35,k%2?ink:0xab8855,pen,R(0,y,z),R(0,y+.94,z+1.36),6.86,6.86,10)
  }
  const brush=[[-42,-58,5.42],[-45,-61.75,5.2],[-49,-66.75,3.36],[-52,-70.5,1.47],[-54,-73,.23]]
  panel([14,9,5][lod],brush.length-1,35,0x483832,pen,(u,t)=>{
   const [y,z,r]=brush[round(t*(brush.length-1))],a=tau*u
   return [...R(r*cos(a),y-.78087*r*sin(a),z+.62470*r*sin(a)),(.49+.75*(1-t)**2)*(.92+.08*cos(8*a))]
  },true,true)
 },ledger)
 piece('tool','masu','桧木米斗',({box,rod,lod})=>{
  box(33,bamboo,hand,R(0,16),[136,10,136])
  for(const s of [-1,1]){
   box(33,0xbd915f,hand,R(s*63,61),[10,80,116])
   box(33,0xcb9f69,hand,R(0,61,s*63),[136,80,10])
   if(!lod)for(let j=0;j<4;j++)for(const q of [-1,1])box(33,wood,hand,R(s*63,25+j*20,q*64),[10,8,10])
   rod(34,0x7c6541,hand,R(-67,87,s*68),R(67,87,s*68),1.3)
  }
  box(37,0xe3c895,hand,R(0,74),[116,13,116])
  if(!lod)for(let j=0;j<38;j++){
   const x=51*sin(j*71),z=51*sin(j*33)
   rod(37,j%2?0xd4b584:0xe4d2b0,hand,R(x-2,81,z+1),R(x+3,81,z-2),1.7,1.4,4)
  }
 })
 piece('tool','fan','折扇 · 秋草',({panel,rod,lod})=>{
  const n=[24,16,12][lod]
  const at=(u,t)=>{
   const a=(u-.5)*1.42,r=113+t*142
   return R(sin(a)*r,cos(a)*r,(3+3*t)*cos(n*PI*u))
  }
  panel(n,2,37,0xd7ba88,hand,(u,t)=>[...at(u,t),.92+.06*cos(PI*n*u)])
  for(const h of [.018,.887,.956])panel(n,1,30,h>.92?red:teal,hand,(u,t)=>{
   const p=at(u,h+t*.021);p[2]-=1;return p
  })
  for(let j=0;j<=n;j+=2){
   const edge=!j||j===n
   rod(33,edge?wood:bamboo,hand,R(0,-31,0),at(j/n,edge?1:.12),edge?4:2,edge?3:1.5,5)
  }
  rod(34,brass,hand,R(0,-31,-4),R(0,-31,4),4)
 })
 // Workshop grips are shared. The selected mesh remains independently
 // addressable, while its hand pose reuses an already sampled IK target.
 const shopGrip={hamper:'crate',parcel:'crate',quilt:'bolt',greens:'crate',coins:'masu',herbal:'masu',herbs:'masu',turnip:'masu',rag:'masu',rein:'fan',ribs:'fan',folded:'fan',swatch:'fan',slips:'masu'}
 for(const [id,name,col] of [['parcel','系绳包裹',0xa37c59],['quilt','二折寝具',0x577474]]){
  piece('tool',id,name,({ring,rod,lod,cord})=>{
   const b='ik_hand_gun',quilt=id==='quilt'
   for(let j=0;j<(quilt?2:1);j++){
    const z=quilt?964+108*j:1020,h=quilt?58:104
    const rows=[[z-h,2],[z-h+5,171],[z-h+18,208],[z,212],[z+h-20,208],[z+h-6,185],[z+h,2]]
     .map(([z,r])=>[z,r,.67*r,0,370])
    const cloth=([x,y,z],a,t)=>{
      const curve=q=>Math.sign(q)*abs(q)**.42
      const ox=sin(a),oy=cos(a)
      return [abs(ox)>.001?x*curve(ox)/ox:x,370+(abs(oy)>.001?(y-370)*curve(oy)/oy:y-370),z+3*sin(a*6+2*t),.86+.07*sin(11*a+t)]
    }
    ring(30,j?linen:col,b,rows.slice(0,-1),30,cloth)
    // Project the cover across its face. Radial UVs used to collapse every
    // fabric thread into the centre of a conspicuous star-shaped highlight.
    ring(30,j?linen:col,b,rows.slice(-2),30,([x,y,z],a,t)=>{
     const p=cloth([x,y,z],a,1)
     return [p[0],p[1],t?z:p[2],.94,.5+(p[1]-370)/285,.5+p[0]/398]
    })
   }
   for(const s of [-1,1]){
    const x=quilt?81*s:68*s
    cord(30,quilt?0x7f4136:rope,b,[[x,226,974],[x,226,1081],[x,229,1106],[x,244,1124],[x,295,1127],[x,448,1127],[x,496,1124],[x,511,1106],[x,514,1081],[x,514,961],[x,511,929],[x,486,918],[x,254,918],[x,229,929],[x,226,974]],quilt?9:5)
    if(!quilt&&!lod)rod(30,red,b,[x-7,516,1068],[x+8,516,1049],9)
   }
  })
 }
 piece('tool','greens','青菜竹筐',({ring,rod,lod,panel})=>{
  const b='ik_hand_gun'
  ring(31,0x986733,b,[[900,1],[904,163],[965,195],[1058,213],[1066,209],[1060,198],[997,176],[984,1]].map(([z,w])=>[z,w,.66*w,0,370]),32)
  for(const z of [926,994,1051])ring(31,rope,b,[0,10].map(d=>[z+d,220-(1050-z)*.31,145-(1050-z)*.2,0,370]),32)
  for(let j=0;j<[15,10,7][lod];j++){
   const a=j*2.4,x=138*sin(a),y=370+85*cos(a),r=106+22*sin(j*18)
   rod(30,0x97a559,b,[x*.89,370+(y-370)*.8,987],[x,y,1097],11,8,5)
   for(const s of [-1,1])panel(4,lod?2:5,30,j%3?0x648344:0x889649,b,(u,t)=>{
    const w=(u-.5)*64*(.22+sin(t*PI)**.6),d=s*(11*t+38*t*t)
    return [x+w*cos(a)+d*sin(a),y-w*sin(a)+d*cos(a),1044+r*t-19*t*t-abs(w)*.35,.84+.14*t+.14*cos(t*6+u)]
   })
  }
 })
 for(const [id,name] of [['coins','铜钱与木盘'],['herbs','干草药盘'],['turnip','芜菁小笼']]){
  piece('tool',id,name,({ring,rod,lod,panel})=>{
   const b=hand,orient=([x,y,z])=>R(x,z,-y)
   ring(33,id==='turnip'?bamboo:0x845035,b,[[9,1],[11,52],[46,89],[58,91],[57,84],[28,63],[27,1]],20,orient)
   ring(31,rope,b,[[47,91],[54,92]],20,orient)
   for(let j=0;j<5;j++){
    const a=j*2.4,x=47*sin(a),z=47*cos(a)
    if(id==='coins'){
     const h=57+(j%3)*12
     rod(34,brass,b,R(x,25,z),R(x,h,z),17,17,10)
     rod(34,brass,b,R(x,h,z),R(x,h+1,z),17,1,12)
     if(!lod)for(let t=44;t<h;t+=6)rod(34,0x775432,b,R(x,t,z),R(x,t+2,z),17.7,17.7,10)
    }else if(id==='herbs'){
     for(let k=0;k<(lod?2:5);k++)rod(31,k%2?0x987344:0x887439,b,R(x*.6,53+k*3,z*.6),R(x*1.57,80+7*k,z*1.57),5,2,4)
    }else{
     ring(37,0xd8cda8,b,[[31,2],[66,29],[96,18],[101,1]],11,([u,v,h])=>R(u+x,h,z-v))
     for(let s of [-1,1])panel(3,4,30,0x55763b,b,(u,t)=>R(x+s*(t*51-6*t*t),93+82*t,z+(u-.5)*(9+36*sin(PI*t))))
    }
   }
  })
 }
 piece('tool','herbal','和纸药包',({box,cord,rod})=>{
  box(37,0xdfc896,hand,R(0,64),[148,99,135])
  for(let s of [-1,1]){
   cord(30,red,hand,[R(0,134),R(s*51,112),R(s*74,101),R(s*77,59),R(s*71,12),R(0,11)],4)
   cord(37,linen,hand,[R(0,91,62),R(0,133,28*s),R(s*29,162,35*s)].map((p,i)=>[...p,[25,13,25][i]]),15,8)
  }
  rod(30,red,hand,R(0,126,-18),R(0,126,18),17)
 })
 for(const [id,name] of [['slips','木札与封纸'],['rag','白麻拭布']]){
  piece('tool',id,name,({panel,box})=>{
   if(id==='slips'){
    for(let j=0;j<4;j++){
     for(let t=0;t<3;t++)box(33,(j+t)%2?bamboo:linen,hand,R((j-1.5)*37,35+20*t+4*j),[35,19,179+4*t])
     for(let k=0;k<4;k++)box(35,ink,hand,R((j-1.5)*37,85+4*j,51-k*22),[10,2,4])
    }
    for(const d of [-27,22])box(30,red,hand,R(0,95,d),[153,7,8])
   }else for(let j=0;j<3;j++)panel(13,8,30,j===2?0xd2c9ac:linen,hand,(u,t)=>{
    const q=2*t-1
    return [...R(176*(u-.5),35+6*j-108*abs(q)**2+6*sin(23*u+t),98*q+7*sin(10*u)),.91+.09*sin(23*u+t)]
   })
  })
 }
 for(const [id,name] of [['ribs','竹扇骨'],['folded','收拢折扇'],['rein','鞍具革缰'],['swatch','对色绢样']]){
  piece('tool',id,name,({cord,rod,panel,lod})=>{
   if(id==='rein'){
    for(const s of [-1,1]){
     cord(32,0x73412b,hand,[R(0,24),R(60*s,36),R(87*s,-11),R(77*s,-78),R(21*s,-198),R(0,-234)],9)
     rod(34,brass,hand,R(21*s,-198),R(8*s,-219),12)
    }
    rod(32,dark,hand,R(0,-33),R(0,64),13)
   }else if(id==='swatch'){
    rod(33,bamboo,hand,R(0,-32),R(0,135),10)
    for(let j=0;j<3;j++)panel(lod?5:10,6,30,[teal,red,linen][j],hand,(u,t)=>R(92*(u-.5)+66*(j-1)*t,51+159*t-4*j,17*j+4*sin(u*13)))
   }else{
    const spread=id==='folded'?.195:.939
    for(let j=-5;j<=5;j++){
     const a=j*.1*spread
     rod(33,abs(j)===5?wood:bamboo,hand,R(0,-37,j*.8),R(245*sin(a),245*cos(a),3*sin(j)),4,4,5)
    }
    if(id==='folded')for(const s of [-1,1])panel(10,1,37,linen,hand,(u,t)=>R((u-.5)*(31+12*t),87+t*146,s*(8+2*cos(PI*10*u))))
    rod(34,brass,hand,R(0,-30,-9),R(0,-30,9),6)
   }
  })
 }
 for(const rack of yoke?[false,true]:[false])piece(rack?'yoke':'tool',rack?'poleRack':'pole',
  rack?'扁担 · 竹编托架':'扁担 · 双箩',({ring,cord,rod,box,lod})=>{
  const mid=rack?'ik_hand_root':'ik_hand_gun'
  cord(33,bamboo,mid,Array.from({length:13},(_,j)=>{
   const t=(j-6)/6
   return [193,798*t,1374-82*t*t,16-5*t*t]
  }),13,10)
  for(const s of [-1,1]){
   const b=s<0?'ik_hand_l':'ik_hand_r',y=s*760
   const at=(r,z,a)=>[193+r*sin(a),y+r*.89*cos(a),z]
   if(rack&&s>0){
    // Open on the porter's side. The rear uprights turn over the load
    // above its swept envelope. No cloth stands in for the consignment.
    // All six packages use the same 735 mm support and 436 mm floor.
    const P=(x,f,z)=>[193+x,y+f,z]
    const tie=(x,f,z,axis=0)=>{
     if(lod===2)return
     for(let i=-1;i<=1;i+=lod?2:1){
      const q=Array.from({length:9},(_,j)=>{
       const a=tau*j/8
       return P(x+15*sin(a),f+(axis?4*i:15*cos(a)),z+(axis?15*cos(a):4*i))
      })
      cord(31,rope,b,q,2.6,4)
     }
    }
    rod(31,dark,mid,[193,y-21,1310],[193,y+21,1302],15)
    // Woven bamboo under the tray is open to daylight between slats.
    // The two runners remain at the floor level of the rear basket.
    for(const side of [-1,1]){
     box(33,wood,b,P(0,152*side,445),[454,34,18])
     box(33,0x765037,b,P(0,side<0?-143:168,703),[493,29,31])
     for(const j of [-1,1]){
      const X=224*side,F=j<0?-139:154
      rod(33,bamboo,b,P(X*.93,F,450),P(X,F,710),11,13,9)
      if(!lod)tie(X*.94,F,466)
     }
     const x=244*side
     box(33,wood,b,P(x*.87,0,466),[26,348,24])
     box(33,0xb08952,b,P(x,19,721.5),[22,352,27])
     rod(33,0x957042,b,P(212*side,-140,465),P(224*side,150,704),8,8,7)
     // Brace the far side in its own plane. The overhead hooks are
     // central, leaving room for a case to slide left before it rises.
     cord(33,bamboo,b,[P(221*side,148,473),P(x,181,656),P(x,188,735),
      P(x,188,1088),P(x,188,1170),P(x-10*side,188,1196),
      P(x-34*side,188,1208),P(0,188,1208)],10.5,9)
     rod(33,0x754634,b,P(x,188,1074),P(85*side,188,1208),7,7,7)
     const u=44*side
     cord(33,0x976d40,b,[P(u,188,1094),P(u,188,1190),P(u,175,1214),P(u,150,1224),P(u,0,1224)],10.5,8)
     rod(33,0x805435,b,P(u,188,1152),P(u,93,1224),6,6,7)
     cord(31,rope,b,[P(u,0,1224),P(u,0,1234),P(0,0,1300)],5,7)
     for(const z of [700,757,1058])tie(x,184,z)
     tie(u,14,1224,1)
    }
    for(const z of [778,1094])rod(33,bamboo,b,P(-245,184,z),P(245,184,z),9,9,8)
    for(const z of [536,614])for(const j of [-1,1]){
     const f=j<0?-139:154
     rod(31,0x896137,b,P(-218,f,z),P(218,f,z),6)
     rod(31,0x896137,b,P(j*218,-139,z),P(j*218,154,z),6)
    }
    const n=lod===2?5:9
    for(let j=0;j<n;j++)box(31,j%2?0xae8654:0xb48e55,b,
     P(0,17+348*((j+.5)/n-.5),726.5),[466,348/n-1.6,17])
    if(!lod)for(let j=-8;j<=8;j++){
     const x=j*24
     for(const f of [-1,1])cord(31,j%3?0x987341:0xb7915c,b,
      [P(x,152*f,446),P(x,f<0?-149:164,536),P(x,f<0?-130:145,614),P(x,f<0?-143:168,696)],4,5)
    }
    continue
   }
   for(let j=0;j<4;j++){
    const a=(j+.5)*PI/2
    cord(31,rope,b,[[193,y,1300],at(201,761,a),at(171,468,a)],4.6)
   }
   rod(31,dark,mid,[193,y-21,1306+s*4],[193,y+21,1306-s*4],15)
   const wall=rack?[[436,2],[436,117],[442,153],[755,202],[764,190],[455,140],[455,2]]:
    [[436,2],[442,153],[755,202],[764,190],[660,159],[653,2]]
   ring(31,bamboo,b,wall.map(([z,r])=>[z,r,.89*r,193,y]),24,
    ([x,h,z],a,t)=>[x,h,z,(t>.6?.6:.93)+.09*cos(11*a)])
   for(const [z,r] of [[448,161],[515,170],[682,198],[746,209]])ring(31,0x66482f,b,[[z,r,.89*r,193,y],[z+12,r,.89*r,193,y]],24)
   if(!lod)for(let j=0;j<20;j++){
    const a=tau*j/20
    rod(31,rope,b,at(156,446,a),at(204,761,a),3)
   }
   if(rack){
    // Empty return basket. Keep the exposed inner floor and lashings.
    if(lod<2)for(let j=-4;j<=4;j++){
     const x=24*j,f=.89*Math.sqrt(140*140-x*x)
     rod(31,0x88623d,b,[193+x,y-f,457],[193+x,y+f,457],3.5,3.5,5)
    }
   }else ring(30,s<0?indigo:teal,b,[[662,150],[723,176],[779,133],[805,58],[818,2]].map(([z,r])=>[z,r,.89*r,193,y]),18,
    ([x,h,z],a,t)=>[x,h,z+6*cos(a*7),.91+.1*sin(a*17+t)])
  }
 })
 if(rites){
  // Independent of the neck beads. The top bead is picked up by the
  // left hand. Three intervals clockwise is the right-hand pinch.
  const centers=Array.from({length:24},(_,j)=>{
   const a=j*tau/24
   return [44*sin(a),370,965+55*cos(a)]
  })
  const pinch={hold:mul(centers[0],.001),roll:mul(centers[3],.001),radius:.00672}
  piece('tool','juzu','小念珠 · 双绦',({panel,cord,ring,lod})=>{
   const b='ik_hand_gun'
   const n=[8,6,4][lod],m=[6,4,2][lod]
   cord(30,0x783729,b,[...centers,centers[0]],lod===2?1.85:1.38,6)
   for(const [j,[x,y,z]] of centers.entries()){
    const a=tau*j/24,len=hypot(44*cos(a),55*sin(a))
    const X=44*cos(a)/len,Z=-55*sin(a)/len
    const contact=j===0||j===3
    const r=contact?1000*pinch.radius:j===12?8.1:j%6===0?6.95:6.12+.19*cos(j*5)
    const d=min(r,len*.126)
    const c=j===12?0x924835:j===6||j===18?0xc29d6a:[0x643928,0x77472f,0x54302b,0x825137][j%4]
    // Turn each bead on the local thread tangent. The flattened ends
    // separate neighbours on the tight curve above the finger.
    // Retain the two contact surfaces across LOD changes. Only the
    // free beads lose rings when the actor leaves the close range.
    panel(contact?12:n,contact?6:m,33,c,b,(u,t)=>{
     const h=(t-.5)*2.78,v=sin(h)*d,q=cos(h)*r,w=q*sin(tau*u)
     return [x+X*v-Z*w,y+q*cos(tau*u),z+Z*v+X*w,
      .75+.24*cos(h)+.058*cos(19*t+.7*sin(2*tau*u)+j)]
    },true,true,true)
   }
   // Two vermilion tassels below the mother bead. Vary the lengths and
   // flare the silk towards the ends. The crossing stitch binds both.
   ring(34,brass,b,[[895,2],[899,4.5],[902,5],[904,3]].map(([z,r])=>[z,r,r,0,370]),10)
   for(const s of [-1,1]){
    const bend=370+2.5*s,tip=853+2*s
    cord(30,red,b,[[0,370,899],[1.9*s,370,894],[7*s,bend,889],[8*s,bend,883]],2.05,7)
    const profile=[[tip,6.1],[tip+5,6.1],[877,4.4],[882,3.8],[885,5],[888,3.5],[889,1]]
    ring(30,s<0?0x8b3229:0xa3402c,b,profile.map(([z,r])=>[z,r,r,(8+(889-z)*.111)*s,bend]),11,
     ([x,y,z],q,t)=>[x,y,z+1.15*(1-t)*sin(q*3),.87+.15*cos(5*q+.44*t)])
    if(lod<2)ring(30,rope,b,[[880,4.65,4.65,9*s,bend],[882.3,4.7,4.7,9*s,bend]],10)
    if(!lod)for(let j=0;j<7;j++){
     const a=tau*j/7,c=cos(a),f=sin(a)
     cord(30,j%2?0xc55a35:0x6d2724,b,[[9*s+3.7*f,bend+3.7*c,881],[10*s+5.55*f,bend+5.55*c,862],[12*s+6.5*f,bend+6.5*c,tip-1.6+2.1*cos(j*7.1)]],.56,4)
    }
   }
  },{pinch})
 }
 const wares=makeWares?makeWares(piece):[]
 workV=workI=null
 const presets=[]
 function suit(group,id,label,color,items){
  const selected={}
  for(const item of items){
   const p=byId.get(item)
   if(!p||selected[p.slot])throw Error('Wardrobe preset '+id+' / '+item)
   selected[p.slot]=item
  }
  presets.push({id,group,name:group+' · '+label,color:rgb(color),items,selected})
 }
 suit('町人','town','藍鼠',0x394862,['short'])
 suit('町人','travel','旅装',0x675145,['sandogasa','pack','pouch'])
 suit('町人','porter','脚夫',0x4f5941,['tenugui','kago'])
 suit('商人','rice','米铺',0x39494c,['apron'])
 suit('商人','drape','绢商',0x5c3947,['scarf','obi','tabi'])
 suit('商人','peddler','行商',0x844732,['suge','pack'])
 suit('农民','ricefield','早苗',0x847450,['suge','kago'])
 suit('农民','harvest','秋收',0x5f4335,['tenugui','apron'])
 suit('农民','rain','蓑衣',0x3e4e4a,['suge','mino'])
 suit('工匠','potter','陶工',0x69493d,['tenugui','tanner'])
 suit('工匠','dyer','染匠',0x395266,['zukin','apron'])
 suit('工匠','smith','铁匠',0x413b36,['tanner','kote'])
 suit('僧侣','novice','行脚',0x594c38,['sandogasa','beads','kesha'])
 suit('僧侣','priest','寺僧',0x40374a,['zukin','beads'])
 suit('僧侣','monk','云游',0x656156,['short','beads','pack','kesha','hakama'])
 suit('足轻','guard','门卫',0x424b53,['jingasa','do','katana'])
 suit('足轻','spear','枪足轻',0x523842,['jingasa','aka','sune','yari'])
 suit('足轻','bow','弓足轻',0x414939,['tenugui','do','kote','yumi'])
 suit('武士','ronin','浪人',0x443a35,['sandogasa','katana','hige','kutsu'])
 suit('武士','mounted','赤备',0x633f32,['kabuto','menpo','aka','sode','kote','sune','katana'])
 suit('武士','retainer','近习',0x2b364d,['kabuto','do','sode','sune','katana'])
 suit('女性町人','ume','梅染',0x904e54,['maru','obi','suso','furisode','tabi'])
 suit('女性町人','asagi','浅葱',0x3a737a,['yui','apron','hakama'])
 suit('女性町人','wisteria','藤色',0x655274,['kushi','scarf','obi','suso','furisode','tabi'])
 // Append, don't renumber the original workshop and saved street presets.
 suit('商人','nando','纳户 · 羽织',0x87623f,['queue','haori','tabi'])
 suit('商人','kuri','栗皮 · 短褂',0x40555a,['short','hifu'])
 suit('商人','susuki','薄原 · 披巾',0x49485b,['katakake','pouch'])
 suit('女性町人','ai','藍染 · 重裾',0x344965,['kushi','obi','kasane','tabi'])
 suit('女性町人','koke','苔色 · 披巾',0x5e6744,['maru','katakake','obi','suso'])
 suit('女性町人','akane','茜染 · 短褂',0x713c49,['yui','hifu','hakama'])
 const seed=a=>Math.abs(Math.imul((a.id||0)^0x35923,2654435761))>>>0
 // Art direction for the eight actual shopkeepers. Keep these independent
 // from the portable outfits so changing a workshop preset is authoritative.
 const merchant={
  '米铺':[0x384f51,{}],
  '座':[0x45546b,{head:'short',neck:null,torso:'hifu',waist:null}],
  '大商家':[0x693b44,{head:'queue',beard:'grey',neck:null,torso:'haori',waist:null}],
  '绢铺':[0x934c5c,{skirt:'kasane'}],
  '纸扇铺':[0x8b6037,{head:'short',neck:null,waist:'pouch'}],
  '药铺':[0x42574e,{head:'zukin',neck:'katakake'}],
  '旅宿':[0x386d79,{skirt:'suso'}],
  '青物':[0x666937,{head:'kushi',feet:'tabi'}]
 }
 function choose(a){
  const role=a.role||'',k=seed(a)%3,r=(seed(a)>>>8)%12,senior=a.age>=49
  const i=a.sex==='女'?7:/足轻/.test(role)?5:/武士/.test(role)?6:/僧/.test(role)?4:/农民/.test(role)?2:/工匠|学徒/.test(role)?3:/经营者|行商/.test(role)?1:0
  const featured=a.rank===0&&a.biz?.special>=0
  if(i===7){
   if(featured&&/绢铺/.test(role))return presets[21]
   if(featured&&/旅宿|青物/.test(role))return presets[22]
   if(/工匠|送货|脚夫|学徒/.test(role))return presets[21+k]
   if(/农民|米铺|青物|荒物|濑户物/.test(role))return presets[[22,29,22,29,28,22][r%6]]
   if(senior)return presets[[27,28,23,28][r%4]]
   return presets[[21,22,27,23,29,21,27,28,21,29,23,27][r]]
  }
  if(i===0&&/脚夫|送货|车夫/.test(role))return presets[2]
  if(i===0&&/伙计|采购客/.test(role))return presets[r<3?25:r<5&&senior?26:0]
  if(i===0&&/旅人|参拜客/.test(role))return presets[r<4?26:1]
  if(i===1&&role==='行商')return presets[5]
  if(i===1&&role==='马店经营者')return presets[9]
  if(i===1&&!featured&&a.biz){
   if(/米铺|青物|荒物|濑户物/.test(role))return presets[[3,3,25,25,26,0][r%6]]
   if(/铁匠/.test(role))return presets[11]
   if(/染布/.test(role))return presets[[10,10,25,24,4,0][r%6]]
   if(senior)return presets[[24,24,4,26][r%4]]
   return presets[[4,24,4,25,26,0][r%6]]
  }
  if(i===1&&/经营者/.test(role))return presets[/米铺|药铺|青物|旅宿/.test(role)?3:4]
  return presets[i*3+k]
 }
 const jobs={
  '米铺':{'核斗':'masu','点米袋':'sack','记账':'ledger'},
  '座':{'验货':'slips','翻检账册':'ledger','点数':'coins'},
  '大商家':{'称量':'coins','核账':'ledger','检查包裹':'parcel'},
  '绢铺':{'展开绢布':'bolt','理布':'bolt','验色':'swatch'},
  '纸扇铺':{'检扇骨':'ribs','理纸':'fan','收扇':'folded'},
  '药铺':{'研药':'pestle','分拣':'herbs','包药':'herbal'},
  '旅宿':{'拭台':'rag','整被':'quilt','登记':'ledger'},
  '青物':{'分拣':'turnip','理菜':'greens','称量':'turnip'},
  '马店':{'理鞍':'rein','备料':'sack','查缰绳':'rein'}
 }
 const sale={竹笼:'hamper',白米:'sack',粳米:'sack',糙米:'sack',草料:'sack',素绢:'bolt',绢带:'bolt',细绢:'bolt',细麻布:'bolt',木札:'slips',香囊:'herbal',折扇:'folded',青菜:'greens',芜菁:'turnip',萝卜:'turnip'}
 // The carried model is also the one put down on the counter. The anchor
 // in exchange is its support, not the centre of the actor's hand grip.
 // Bounds measured against all three mesh levels at [0,.37,1.02].
 const loads={}
 for(const [prop,base] of Object.entries({crate:.146,hamper:.146,sack:.151,bolt:.100,parcel:.107,greens:.120})){
  loads[prop]=Object.freeze({prop,tool:shopGrip[prop]||prop,base})
 }
 const bundles=new Map()
 for(const [prop,items] of [
  ['sack','白米 粳米 糙米 草料'],
  ['bolt','素绢 绢带 细绢 细麻布 靛布 茜染布 蓝染布'],
  ['greens','青菜 芜菁 萝卜'],
  ['hamper','竹笼'],
  ['parcel','布包 木札 货签 香囊 折扇 草鞋 草履 绘马 和纸 茶叶 山茶 麻绳 木勺']
 ])for(const item of items.split(' '))bundles.set(item,loads[prop])
 for(const {item,prop,tool,base} of wares){
  shopGrip[prop]=tool
  bundles.set(item,Object.freeze({prop,tool,base}))
 }
 function exchange(item){return bundles.get(item)||loads.crate}
 function submits(e){
  // Keep the same draw owner while the prop rests on the counter.
  // The receiving actor only takes the draw when the stock changes hands.
  const receiving=e.holder==='receive'||(!e.holder&&e.committed)
  return !!e.giver!==!!receiving
 }
 function handTool(a){
  if(a.exchange)return submits(a.exchange)?exchange(a.exchange.item).prop:''
  if(a.inspection)return ''
  if(a.station){
   // The shop owns both measuring cups, the cloth rolls and vegetable
   // baskets. Hands touch the fixture. Only free implements travel.
   return a.station.kind==='anvil'?'hammer':a.station.kind==='herbs'?'pestle':''
  }
  const act=a.motion||a.activity||''
  if(!a.motion&&a.cart)return ''
  if(a.motion==='交接')return 'crate'
  if(!a.motion&&a.rank===0&&act==='交接'){
   // Transaction direction is relative to the customer. A delivery already
   // has a carrier. The merchant lets go as soon as inventory is committed.
   return a.transferType==='取货'||a.transferType==='采购'?sale[a.transferItem]||'parcel':''
  }
  // A tied basket is itself the consignment. Never turn it into the two
  // suspended, open cloth panniers when the porter crosses a threshold.
  if(!a.motion&&a.carry&&a.cargo==='竹笼')return 'hamper'
  if(a.motion==='挑担'||(!a.motion&&!(yoke&&a.yoke)&&!a.inside&&!a.transaction&&act!=='交接'&&
    (act==='挑担'||a.carry&&a.role==='脚夫'&&a.id%3===0)))return 'pole'
  if(!a.motion&&a.carry&&a.cargo)return exchange(a.cargo).prop
  if((!a.motion&&a.carry)||/搬箱|搬运米袋/.test(act))return /米袋/.test(act)||(!a.motion&&a.id%2)?'sack':'crate'
  if(/取水|救火|提桶|泼水/.test(act))return 'bucket'
  // Purchased items have no delivery obligation. Keep their mesh visible
  // briefly without changing a.carry, which drives the courier schedule.
  if(!a.motion&&a.purchaseItem&&!a.transaction&&!a.rescue)return exchange(a.purchaseItem).prop
  if(rites&&(a.motion==='诵念'||!a.motion&&a.rite?.kind==='chant')&&
    !a.carry&&!a.cart&&!a.lantern&&!a.transaction&&!a.rescue&&!a.bedding&&!(a.restWeight>.03))return 'juzu'
  if(!a.motion&&(a.greet>.1||!(a.work>.4)))return ''
  if(!a.motion&&a.rank===0){
   const prop=jobs[a.biz?.type]?.[act]
   if(prop)return prop
  }
  if(/核斗|称量|称米/.test(act))return 'masu'
  if(/检扇骨|理纸|收扇|展扇/.test(act))return 'fan'
  if(/扫地|清扫/.test(act))return 'broom'
  if(/锻打|锻造/.test(act))return 'hammer'
  if(/研药|磨药/.test(act))return 'pestle'
  if(/锄地|耕作/.test(act))return 'hoe'
  if(/记账|点账|登记|核账|账册/.test(act))return 'ledger'
  if(/绢布|理布|翻面|验色|裁剪/.test(act))return 'bolt'
  return ''
 }
 function dress(a,overrides={}){
  const forced=Number.isInteger(a.outfit)?presets[a.outfit]:presets.find(p=>p.id===a.outfit)
  const p=forced||choose(a),k=seed(a)
  const selected={...p.selected}
  const shop=!forced&&a.rank===0&&a.biz?.special>=0?merchant[a.biz.type]:null
  if(!forced){
   if(a.hat&&!selected.head)selected.head='suge'
   else if(!selected.head&&k%7<2)selected.head=k%2?'short':'queue'
   if(a.role==='参拜客'){
    if(k%3===0)selected.head='suge'
    if(k%3===1)selected.neck='beads'
    if(k%3===2){selected.head='zukin';delete selected.back}
   }
   if(a.role==='采购客'&&k%3===0)selected.waist='pouch'
   if(a.role==='采购客'&&k%3===1)selected.head='tenugui'
   if(a.role==='行商'&&k%2===0)selected.back='kago'
   // Stable second choice within a cut. Keep knots, caps and work wraps
   // independent of sleeve length and age. Keep cargo carriers lightweight.
   const variant=(k>>>19)%6
   if(a.sex==='男'&&!shop&&/脚夫|采购客|町人|经营者|送货人/.test(a.role)){
    if(variant===1)selected.head='tenugui'
    if(variant===2)selected.head='queue'
    if(variant===3&&!selected.torso)selected.head='zukin'
    if(variant===4&&p.id==='town')selected.torso='hifu'
    if(variant===5&&p.id==='town')selected.waist='pouch'
    if(selected.torso==='hifu'){
     if(variant===4)delete selected.head
     if(variant===3)selected.head=a.age>=50?'queue':'zukin'
    }
   }
   if(a.sex==='女'&&!shop){
    if(variant<2)selected.head=variant?'kushi':'yui'
    if(a.age>=49||variant===2)delete selected.sleeves
    if(variant===4&&p.id==='ume')selected.skirt='kasane'
    if(variant===5&&p.id==='asagi')selected.skirt='suso'
    if(selected.skirt==='hakama'){
     if(/农民/.test(a.role))selected.head='suge'
     else if(variant===3||variant===5)selected.head=a.age>41?'maru':'kushi'
    }
   }
   if(a.sex==='男'&&!selected.face&&a.age>44&&k%5===0)selected.beard=a.age>58?'grey':'hige'
   if(a.sex==='女'&&/送货|脚夫|工匠|学徒/.test(a.role)){
    selected.torso=/工匠/.test(a.role)?'tanner':'apron'
    selected.skirt='hakama'
    delete selected.waist;delete selected.sleeves;delete selected.neck
   }
   if(shop)for(const [slot,id] of Object.entries(shop[1])){
    if(id)selected[slot]=id
    else delete selected[slot]
   }
   // Stable occupation layers. All inputs come from the identity record.
   // A trade, rain shower, unloaded basket or parked cart must not redraw
   // a resident. Any explicit workshop choice keeps the previous ensemble.
   if(distinct&&!a.motion&&a.rank>0&&a.sex==='男'&&!Object.keys(overrides).length&&
      !selected.torso&&!selected.skirt&&!selected.legs&&selected.back!=='mino'&&
      /^(送货人|脚夫|车夫|伙计|行商|旅人|参拜客|采购客|町人|农民)$/.test(a.role)){
    let v=Math.imul(k^(k>>>16),0x85ebca6b)
    v=Math.imul(v^(v>>>13),0xc2b2ae35)
    v=(v^(v>>>16))>>>0
    const cut=v%10,trade=/送货人|脚夫|伙计|行商|农民/.test(a.role)
    if(!selected.waist&&cut>=2&&cut<=4&&trade)selected.torso='mae'
    else if(!selected.waist&&cut>=5&&cut<=6)selected.skirt='hakama'
    else if(!selected.waist&&!selected.back&&cut>=2&&cut<=4)selected.torso='hifu'
    else if(cut>=7||selected.waist&&cut>=5||!trade&&selected.back&&cut>=2&&!selected.waist)selected.legs='kyahan'
    if(!selected.neck&&selected.torso!=='hifu'&&(v>>>8)%10<4)selected.neck='eri'
   }
  }
  if(locks&&!selected.head&&!Object.hasOwn(overrides,'head')){
   const woman=a.sex==='女'||(a.sex==null&&p.group==='女性町人')
   selected.head=woman?'maru':a.profile===3||a.age>=56?'shiro':'motodori'
  }
  // The same goods mesh follows the loaded rack and then the hands.
  // A parked rack has its own world instance, with no goods attached.
  const porter=yoke&&!a.motion&&a.yoke
  const rack=porter&&porter.phase!=='parked'&&!(a.restWeight>.03)&&
   !a.exchange&&!a.inspection&&!a.station&&!a.bedding&&!a.cart&&!a.rescue
  const load=rack&&a.carry?exchange(a.cargo||a.yoke.item):null
  const pack=carrySilk&&!a.motion&&a.pack?.item==='细绢'&&
   (['fasten','worn','unfasten'].includes(a.pack.phase)||a.pack.phase==='store'&&a.purchaseItem===a.pack.item)&&
   !a.carry&&!a.yoke&&!a.cart&&
   !a.exchange&&!a.inspection&&!a.station&&!a.rescue&&!a.lantern&&!a.bedding&&
   !a.transaction&&a.rite?.kind!=='chant'&&!Object.hasOwn(overrides,'tool')&&a.pack
  const worn=pack&&pack.phase==='worn'
  const tool=pack?worn?'':'bolt':rack?load?.prop||'':handTool(a)||(!a.motion&&a.lantern&&!a.exchange&&!a.inspection&&!a.station&&!a.transaction&&!a.cart&&!a.rescue?'lantern':'')
  if(tool)selected.tool=tool
  if(parasols&&!tool&&(a.motion==='撑伞'||!a.motion&&a.parasol&&!a.parasol.stowed)&&
    !a.exchange&&!a.cart&&!a.carry&&!a.station&&!a.inspection&&!a.rescue&&!a.lantern&&!a.transaction&&
    !a.bedding&&!(a.restWeight>.03)&&!a.rite&&!a.yoke&&(!a.purchaseItem||worn))selected.tool='parasol'
  if(a.motion==='坐下'||a.motion==='起身')selected.fixture='stool'
  if(a.motion==='锻打')selected.fixture='anvil'
  for(const [slot,id] of Object.entries(overrides)){
   if(slot==='yoke'||slot==='sling')continue
   if(!Object.hasOwn(slots,slot))continue
   if(slot==='fixture'&&!a.motion)continue
   if(slot==='tool'&&id==='juzu'&&!rites)continue
   if(slot==='tool'&&id==='parasol'&&!parasols)continue
   if(slot==='sleeves'&&id==='ameSode'&&!parasols)continue
   if(!parasols&&(id==='ameObi'||id==='tsuri'))continue
   if(slot==='head'&&!locks&&(id==='motodori'||id==='shiro'))continue
   if(!id)delete selected[slot]
   else if(byId.get(id)?.slot===slot)selected[slot]=id
   else throw Error('Invalid wardrobe combination '+slot+' / '+id)
  }
  const suppressed=[]
  function hide(slot){if(selected[slot]){suppressed.push(selected[slot]);delete selected[slot]}}
  // Fitting-room overrides survive a change of action. A mat requested
  // while stationary must not replace a later stool, anvil or work tool.
  const preview=selected.fixture==='bedding'&&['静立','观察','正坐','盘坐','打盹'].includes(a.motion)
  const bedding=a.motion==='侧卧'||preview||!a.motion&&!!a.bedding&&!a.exchange&&!a.inspection&&!a.station
  if(!bedding&&selected.fixture==='bedding'){
   hide('fixture')
   if(a.motion==='坐下'||a.motion==='起身')selected.fixture='stool'
   if(a.motion==='锻打')selected.fixture='anvil'
  }
  if(bedding){
   // Reserve the same fixed floor root for the whole transition. Keep
   // costume selections intact in the actor for dressing again on rising.
   if(selected.fixture!=='bedding'){hide('fixture');selected.fixture='bedding'}
   for(const slot of ['tool','weapon','back','face','neck','torso','shoulder','arms','legs','feet','sleeves'])hide(slot)
   if(!['obi','ameObi'].includes(selected.waist))hide('waist')
   if(!['maru','yui','kushi','short','queue'].includes(selected.head)){
    hide('head')
    selected.head=a.sex==='女'||p.group==='女性町人'?'maru':'short'
   }
  }
  if(['yari','yumi'].includes(selected.weapon)&&selected.back)hide(Object.hasOwn(overrides,'back')&&!overrides.weapon?'weapon':'back')
  if(selected.torso&&selected.waist)hide(Object.hasOwn(overrides,'waist')&&!overrides.torso?'torso':'waist')
  if(selected.back==='mino'){hide('shoulder');hide('neck')}
  if(['haori','hifu'].includes(selected.torso)&&selected.shoulder)hide(overrides.shoulder?'torso':'shoulder')
  if(selected.neck==='katakake'&&selected.shoulder)hide(overrides.shoulder?'neck':'shoulder')
  if(selected.skirt&&selected.legs)hide(overrides.legs?'skirt':'legs')
  if(selected.legs&&selected.feet==='kutsu')hide(overrides.feet?'legs':'feet')
  if(selected.face&&selected.beard)hide(overrides.beard&&!overrides.face?'face':'beard')
  if(selected.sleeves&&selected.arms)hide(overrides.arms?'sleeves':'arms')
  const bundle=a.exchange&&exchange(a.exchange.item)
  const handled=porter&&porter.phase==='parked'&&!bedding&&!(a.restWeight>.03)&&
   (a.carry||selected.tool==='pole')
  if(rack||handled||bundle||a.inspection||a.station||tool==='hamper'&&!a.motion&&!bedding&&!(a.restWeight>.03)){
   // Real contacts take precedence over an outfit override, including
   // choosing the empty tool slot. Keep all other clothing unchanged.
   if(selected.tool!==tool){
    hide('tool')
    if(tool)selected.tool=tool
   }
  }else if(!a.motion&&a.restWeight>.03&&!pack)hide('tool')
  if(!bundle&&!a.motion&&a.rank===0&&a.biz?.exchangeDesk&&selected.tool){
   // The independent counter draw persists after the customer's departure.
   // Do not summon a second delivery when ordinary shop tasks resume.
   const item=a.biz.showItem?.()
   if(item){
    const shown=exchange(item).prop
    if(selected.tool===shown||selected.tool===sale[item]||shown==='greens'&&selected.tool==='turnip')hide('tool')
   }
  }
  // The travel load is worn through the entire route. A commission,
  // purchase, lantern or temporary handover changes hands only. Derive
  // the dedicated yoke and cart positions from stable district identity,
  // including after unloading, parking, changing clothes or restoring.
  const carrier=!a.motion&&(a.vehicle||a.role==='车夫'||a.role==='脚夫'&&a.id%3===0)
  if((carrier||selected.tool==='pole'||overrides.tool==='pole')&&
     (selected.back==='pack'||selected.back==='kago'))hide('back')
  const blocked=['suge','sandogasa','jingasa','kabuto'].includes(selected.head)||
     ['yari','yumi'].includes(selected.weapon)||(selected.back&&selected.back!=='tsuri')||a.yoke
  if(selected.tool==='parasol'&&blocked)hide('tool')
  const carried=parasols&&!a.motion&&!!a.parasol&&!blocked&&!bedding
  const stowed=carried&&a.parasol.stowed&&a.parasol.back===1&&selected.tool!=='parasol'
  if((carried||selected.tool==='parasol')&&selected.sleeves==='furisode'&&!overrides.sleeves)selected.sleeves='ameSode'
  if(carried){
   if(selected.waist==='obi'&&!overrides.waist)selected.waist='ameObi'
   if(!Object.hasOwn(overrides,'back'))selected.back='tsuri'
  }
  if(rack)selected.yoke='poleRack'
  if(worn||pack&&(pack.phase==='fasten'&&pack.elapsed>=pack.duration*.5||
     pack.phase==='unfasten'&&pack.elapsed<=pack.duration*.5))selected.sling='tazuna'
  const items=Object.values(selected)
  if(worn)items.push('bolt')
  if(stowed)items.push('parasol')
  const dye=(k>>>13)%6
  const contrast=!shop&&/脚夫|旅人|采购客|经营者|町人|送货人/.test(a.role)?rgb([0x935438,0x435374,0x9b794c,0x395955,0x584755,0x5c5b40][dye]):p.color
  const color=forced?p.color.slice():(shop?rgb(shop[0]):p.color).map((c,i)=>{
   const tint=shop?c:.54*c+.46*contrast[i]
   return sat(tint*(.82+((k>>>(i*8))&255)/740)*.8+(a.color?.[i]??c)*.2)
  })
  const hideHair=!!byId.get(selected.head)?.hideHair
  const hideBeard=!!selected.beard||Object.hasOwn(overrides,'beard')||!!byId.get(selected.face)?.hideBeard||p.group==='女性町人'||a.sex==='女'||a.age<27||k%4===0
  // Keep the base layer under open panels. Only closed replacements can
  // suppress a complete UV island. Both laces and pouch are independent.
  let mask=selected.waist==='pouch'?1:(selected.torso||selected.waist)?3:0
  if((selected.waist==='obi'||selected.waist==='ameObi')&&selected.skirt)mask|=4
  if(selected.skirt)mask|=8|256
  if(selected.sleeves)mask|=128
  if(selected.feet)mask|=16|32
  if(bedding)mask|=512|1|2|16
  const prop=selected.tool||''
  const result={items,selected,preset:p.id,hideHair,hideKnot:hideHair,hideBeard,color,tool:shopGrip[prop]||prop,prop,suppressed,mask,bedding}
  if(pack)result.packed='bolt'
  if(stowed||prop==='parasol')result.parasol=stowed?'back':'hand'
  if(rack){
   result.tool='pole'
   result.yokeProp=prop
   result.yokeBase=load?.base||0
  }else if(bundle){
   result.exchangeTool=bundle.tool
   result.exchangeProp=bundle.prop
   result.exchangeBase=bundle.base
  }else if(a.inspection){
   const item=exchange(a.inspection.item)
   result.inspectionProp=item.prop
   result.inspectionBase=item.base
  }
  return result
 }
 return {parts,presets,dress,slots,exchange,lanternLight,ledger}
}

// Additional tailoring on a fresh N body stream. Keep every UV, vertex ID,
// panel boundary, bone and blend weight. Fold ridges are in source-pixel
// space so the shadows follow the painted overlap all the way to the belt.
export function wardrobeTailor(v,pieces,quality=2){
 if(!quality)return v
 const {abs,exp,sin,cos,PI,max,min,hypot}=Math
 const sat=x=>min(1,max(0,x))
 const hill=(d,r)=>exp(-(d*d)/(r*r))
 const grids={Kosode:57,Obi:57,Sleeve:33,Collar:65,Skirt:57}
 for(const {name,base,count,triangles} of pieces){
  const w=grids[name]
  if(!w)continue
  const h=count/w
  if(!Number.isInteger(h)||triangles!==2*(w-1)*(h-1)||v.length<(base+count)*12)throw Error('N panel grid '+name)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=12*(base+j*w+i),u=i/(w-1),t=j/(h-1)
   const x=v[k],z=v[k+2],px=v[k+6]*1536,py=v[k+7]*1024
   const front=px<768?1:-1,side=x<0?-1:1
   const a=PI*(u-.5),q=sin(a),edge=cos(a)
   if(name==='Kosode'){
    // Left overlap sits proud of the underlap. The fold softens before
    // reaching the obi. At the top contour the collar roll is left intact.
    const under=px-(392+.405*py),over=px-(444-.503*py)
    const lapel=front<0?0:sat(t*14)*sat((1-t)*12)*(
     .008*hill(over,12)-.003*hill(over-18,5)
     +sat((110-py)/34)*(.006*hill(under,9)-.003*hill(under+13,5)))
    const gather=(.007*cos(20*q+8*t+front)+.0035*sin(30*q-4*t))*hill(t-.73,.13)
    const pinch=hill(t-.79+.042*cos(9*q+front),.044)*.006-hill(t-.88+.027*sin(7*q),.032)*.004
    const chest=quality<2?0:sat(abs(q)*1.9)*(gather+pinch)+.004*hill(t-.42,.19)*sin(8*q+8*t)
    v[k+1]+=front*edge*(lapel+chest*sat(t*12))
    v[k]+=.006*q*hill(t-.76+.043*side,.085)*sin(22*t+side)
   }else if(name==='Sleeve'){
    // Roll and bag the underside of the sleeve. Front and back share
    // identical endpoints; both panels receive the same silhouette warp.
    const cuff=sat((t-.53)/.32),hang=sat((t-.16)/.6)
    const dart=.006*sin(26*t+side+2*q)*hill(t-.44,.21)
    const pull=.006*hill(t-.39+.09*q,.057)-.005*hill(t-.48+.097*q,.046)
    const bend=.007*cos(21*t+side+3*q)*hill(t-.68,.15)
    const shoulder=.004*hill(t-.125,.125)
    v[k]+=side*q*(dart+pull+bend+.006*cuff+shoulder)
    v[k+1]+=front*edge*(pull+bend-.004*cuff+dart+shoulder)-.013*hang
    v[k+2]+=cuff*(-.021-.013*q+.006*cos(a*5+side)-.028*sat(-front*edge))
    if(quality>=2)v[k+1]+=front*edge*.0044*sin(17*q+t*8+side)*sat(t*3)
   }else if(name==='Collar'){
    const r=.0027*sin(t*PI)+.0014*sin(6*PI*u)
    v[k]+=sin(2*PI*u)*r
    v[k+1]+=cos(2*PI*u)*r
    v[k+2]+=.0023*sin(4*PI*u+t)*sin(t*PI)
   }else{
    const obi=name==='Obi'
    const crease=obi?.003*sin(25*t+2*q)+.0025*hill(t-.57+.13*q,.061):
     (.004*cos(17*q+4*t)+.003*sin(29*q-t*6))*t
    v[k+1]+=front*edge*crease
    v[k+2]+=obi?.0042*sin(3*t+q):.0045*t*sin(9*q+side*.1)
   }
  }
  // Rebuild smooth normals from each folded panel's finite differences.
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=12*(base+j*w+i),l=i?k-12:k,r=i<w-1?k+12:k,d=j?k-12*w:k,b=j<h-1?k+12*w:k
   const x=v[r]-v[l],y=v[r+1]-v[l+1],z=v[r+2]-v[l+2],p=v[b]-v[d],q=v[b+1]-v[d+1],s=v[b+2]-v[d+2]
   const nx=y*s-z*q,ny=z*p-x*s,nz=x*q-y*p,len=hypot(nx,ny,nz)
   if(len>1e-11){v[k+3]=nx/len;v[k+4]=ny/len;v[k+5]=nz/len}
  }
 }
 return v
}

// region = 1 + panel index from actor-01/n/inputs.json. Indices never
// cross panel boundaries. A discarded island has no mixed-visibility edges.
export function wardrobeHideGLSL(human=humanoid()){
 return `
  // The N body has no colour attribute. Reuse its otherwise idle varying
  // for a weave in sleeve bind space, stable while the shoulder rotates.
  if(part==0){
   bool sleeve=region==16.||region==18.||region==30.||region==32.;
   dyed=sleeve?vec3(abs(pos.x)+pos.y*.62,pos.z+pos.y*.26,pos.z):vec3(0.);
  }
  if(region>0.5 && size.w>0.5){
   int r=int(region);
   int bit=(r>=8 && r<=11)?1:(r>=12 && r<=14)?2:
           (r==3||r==4)?4:(r==15||r==17||r==29||r==31)?8:
           (r==21||r==22||r==35||r==36)?16:
           (r==19||r==20||r==33||r==34)?32:
           (r==1||r==2)?64:(r==16||r==18||r==30||r==32)?128:
           (r==5||r==6)?256:0;
   if((int(size.w)&bit)!=0){gl_Position=vec4(0.,0.,2.,1.);return;}
  }
  if((int(size.w)&512)!=0&&part>=33&&part<=35&&int(joint.y)==${human.index.head}){
   gl_Position=vec4(0.,0.,2.,1.);return;
  }`
}

// The forearm extends inside the wide sleeve. The exposed wrist is rigid
// to the forearm, but the proximal skin must turn with the elbow crease.
// Ease out the sleeves' upper/lower arm blend above the cuff. Do not
// edit the finger chains, palm or distal forearm, even on a loaded hand.
export function wardrobeElbows(v,pieces,human){
 for(const {name,base,count,material} of pieces){
  if(name!=='Wrist')continue
  const side=v[12*base]<0?'_l':'_r'
  const upper=human.index['upperarm'+side],lower=human.index['lowerarm'+side]
  if(material!==3||count!==1089||v[12*base+9]!==lower)throw Error('Unexpected N forearm '+base)
  for(let i=base;i<base+count;i++){
   const k=12*i,z=v[k+2]
   if(z<=.985)continue
   if(v[k+9]!==lower||v[k+11]!==0)throw Error('Unexpected N elbow weights '+base)
   const t=Math.max(0,(1.135-z)/.15)
   v[k+9]=upper;v[k+10]=lower;v[k+11]=t*(2-t)
  }
 }
}

// Close only the final UV row of the ten N fingertip tubes. The cylinder
// duplicates its first point at the UV seam. Each reduced mesh has its
// own perimeter, so a full-resolution lid cannot be shared across levels.
// Reuse its vertices, region, skin material and rigid distal weights.
export function wardrobeFingers(v,levels,pieces,human){
 const high=levels[0],ends=[],digits=new Set()
 const length=Math.hypot
 for(const {name,material,count,first,base,triangles} of pieces){
  if(name!=='Thumb'&&name!=='Finger')continue
  const cols=high[first+2]-base-1,stop=base+count,start=stop-cols
  const thumb=name==='Thumb',k=start*12,bone=human.names[v[k+10]]
  if(material!==3||cols!==(thumb?13:11)||count!==(thumb?221:231)||
     triangles!==2*(cols-1)*(count/cols-1)||!(thumb?/^thumb_03_[lr]$/:/^(index|middle|ring|pinky)_03_[lr]$/).test(bone)||
     digits.has(bone))throw Error('Unrecognised N fingertip '+name+' '+base)
  digits.add(bone)
  let x=0,y=0,z=0
  for(let i=start;i<stop-1;i++){
   const j=i*12
   x+=v[j];y+=v[j+1];z+=v[j+2]
  }
  x/=cols-1;y/=cols-1;z/=cols-1
  let a=0,b=0,c=0
  for(let i=start;i<stop;i++){
   const j=i*12,d=v[j]-x,e=v[j+1]-y,f=v[j+2]-z
   if(v[j+8]!==3||v[j+9]!==v[k+9]||v[j+10]!==v[k+10]||v[j+11]!==1||
      v[j+7]!==1||Math.abs(length(d,e,f)-(thumb?.002:.001))>.000015)
    throw Error('Unexpected terminal weight or radius '+bone)
   if(i===stop-1){
    if(length(v[j]-v[k],v[j+1]-v[k+1],v[j+2]-v[k+2])>1e-7)throw Error('Open N tip seam '+bone)
    break
   }
   const g=v[j+12]-x,h=v[j+13]-y,l=v[j+14]-z
   a+=e*l-f*h;b+=f*g-d*l;c+=d*h-e*g
  }
  const n=length(a,b,c)
  if(!(n>1e-6))throw Error('Degenerate N fingertip '+bone)
  ends.push({start,stop,bone,normal:[a/n,b/n,c/n]})
 }
 if(!ends.length)return
 if(ends.length!==10)throw Error('Incomplete N hand panels')
 const additions=levels.map(index=>{
  const used=new Uint8Array(v.length/12),cap=[]
  for(let k=0;k<index.length;k++)used[index[k]]=1
  for(const {start,stop,bone} of ends){
   const row=[]
   for(let i=start;i<stop-1;i++)if(used[i])row.push(i)
   if(row.length<3||row[0]!==start||!used[stop-1])throw Error('Incomplete N tip perimeter '+bone)
   // The last row of the tube runs high to low. Traverse it in the
   // opposite direction on the cap to match the native two-sided winding.
   for(let i=1;i+1<row.length;i++)cap.push(start,row[i],row[i+1])
  }
  const joined=new Uint32Array(index.length+cap.length)
  joined.set(index);joined.set(cap,index.length)
  return joined
 })
 for(const {start,stop,normal:[a,b,c]} of ends){
  for(let i=start;i<stop-1;i++){
   const k=i*12+3,x=a+.32*v[k],y=b+.32*v[k+1],z=c+.32*v[k+2],n=length(x,y,z)
   v[k]=x/n;v[k+1]=y/n;v[k+2]=z/n
  }
  v.copyWithin((stop-1)*12+3,start*12+3,start*12+6)
 }
 for(let i=0;i<levels.length;i++)levels[i]=additions[i]
}

// The runner moves 368 mm. The sides of the triangle are a rigid stay
// (305.320 mm), the first 292.216 mm of a rib, and the runner-to-crown
// distance. Rotate the bind frame, including its normals, at each hinge.
export function wardrobeParasolGLSL(){
 return `
  if(part==49){
   float lift=floor(fract(size.w)*4096.+.5)/4095.;
   float travel=.368*(1.-lift);
   int section=int(texcoord.x);
   bool paper=section==0||section==4;
   float azimuth=(fract(texcoord.x)-.05)/.90;
   uv=vec2(azimuth,length(pos.xz-vec2(.264,.739))/.555);
   if(section==3){
    moved.y-=travel;
   }else{
    float d=.228+travel,h=.2922161018,l=.3053200515;
    float cR=(d*d+h*h-l*l)/(2.*d*h),sR=sqrt(max(0.,1.-cR*cR));
    vec2 rot=vec2(sR*.943504355+cR*.331360125,
                  sR*.331360125-cR*.943504355);
    bool stay=section==2;
    if(stay){
     vec2 arm=vec2(h*sR,d-h*cR)/l;
     rot=vec2(dot(arm,vec2(.903010344,.429618806)),
              dot(arm,vec2(-.429618806,.903010344)));
    }
    vec3 r=vec3(cos(azimuth*6.283185307),0.,sin(azimuth*6.283185307));
    vec3 up=vec3(0.,1.,0.);
    mat3 hinge=mat3(1.)+(rot.x-1.)*(outerProduct(r,r)+outerProduct(up,up))
                       +rot.y*(outerProduct(up,r)-outerProduct(r,up));
    vec3 pivot=vec3(.264,stay?.584:.812,.739)+.014*r;
    vec3 shift=pivot-hinge*pivot;
    if(stay)shift.y-=travel;
    if(paper){
     shift-=.020*texcoord.y*(1.-lift)*(r*cR+up*sR);
     if(section==0){
      float tone=fract((lookData.z-.91)*3.84);
      if(tone>.65)dyed*=vec3(.285,1.30,1.97);
      else if(tone>.36)dyed*=vec3(.91,1.74,1.03);
     }
    }
    skin=skin*mat4(vec4(hinge[0],0.),vec4(hinge[1],0.),vec4(hinge[2],0.),vec4(shift,1.));
   }
   part=paper?30:37;
  }`
}

// Vertex main, before skinning. The renderer uses the same per-pose values
// for shadow, reflection and colour. The hinge also rotates the normals.
export function wardrobeInkGLSL(){
 return `
  if(part>=45&&part<=47){
   int leafBits=int(floor(fract(size.w)*32768.+.5));
   float turn=3.14159265*(1.-float(leafBits>>9)/63.);
   float ls=sin(turn),lc=cos(turn);
   vec2 pivot=vec2(-.165,.079);
   vec2 offset=pivot-mat2(lc,ls,-ls,lc)*pivot;
   skin=skin*mat4(lc,ls,0.,0.,-ls,lc,0.,0.,0.,0.,1.,0.,offset,0.,1.);
   if(part==45){
    float phase=float(leafBits&511)/511.;
    // Interpolating signed depth linearly makes the intersection with
    // the sheet track the tip, even along the coarse distant triangles.
    float rise=phase<=0.?-1.:phase>=1.?1.:clamp(24.*(phase-texcoord.x),-1.,1.);
    moved.y+=.00042*(rise-1.);
   }
   part=part==47?30:37;
  }`
}

// Evaluate after skinning in the actor's local ground frame, before world
// scale and heading. Resolve contact from the submitted palette itself.
// This also covers partial rest, getting up and reused distant palettes.
export function wardrobeDrapeGLSL(lap=false,affine=false,human=humanoid()){
 const id=human.index,column=j=>7+(affine?3:4)*j
 const pivot=column(id.pelvis),height=-human.bind[id.pelvis*16+14]
 const leg=side=>{
  const list=['thigh','calf','foot','ball'].map(name=>id[name+'_'+side])
  if(list.every((j,i)=>j===list[0]+i))return '(legJoint>='+list[0]+'&&legJoint<='+list[3]+')'
  return '('+list.map(j=>'legJoint=='+j).join('||')+')'
 }
 return `
  float matLift=(int(size.w)&512)!=0?.013:0.;${lap?`
  // A single front panel spans both knees. Its bind pose has two influences
  // per vertex, so a deep bend otherwise jumps from shin to thigh in one row.
  if((int(size.w)&520)==8&&(part==39||part==30)&&pos.z<.842&&pos.y>-.108&&
     (joint.y==${id.thigh_l}.||joint.y==${id.calf_l}.||joint.y==${id.thigh_r}.||joint.y==${id.calf_r}.)){
   // Use the named calf axes and the height of the N bind pivot.
   float height=${height.toFixed(7)}*readRow(${pivot+2}).z+readRow(${affine?pivot+2:pivot+3}).${affine?'w':'z'};
   if(height<.516){
    float shin=readRow(${column(id.calf_r)+2}).x,leftShin=readRow(${column(id.calf_l)+2}).x;
    float x=pos.x,y=pos.y,z=pos.z;
    float ox=p.x,oy=p.y,oz=p.z;
    // lap profile begin
    float radius=sqrt(.566*x*x+y*y);
    float gather=smoothstep(.142,.161,radius);
    float across=smoothstep(.50,1.05,shin-leftShin);
    float lead=2.*smoothstep(-.112,.112,shin+leftShin)-1.;
    float toe=smoothstep(-.031,.230,x*lead)*(1.-smoothstep(.173,.410,z));
    float turnup=.905+.095*smoothstep(.187,.285,z);
    float wrap=smoothstep(-.024,.104,y)*(1.-toe)*turnup;
    float bias=radius-.18;
    float pleat=.0051*sin(49.*x+13.*z)+.0024*sin(103.*x-25.*z);
    float crease=pleat+(.004+.003*cos(27.*z))*cos(31.*x-17.*z);
    float bend=smoothstep(.11,.59,z);
    float fold=smoothstep(.137,.383,z);
    float deep=(1.-smoothstep(.177,.46,height))*(1.-smoothstep(.429,.739,z))*wrap;
    float overlap=smoothstep(.014,.215,-x*lead)*(1.-bend);
    float xSeat=x*(.18+1.04*bend)+lead*(.016-.064*overlap)+.18*crease;
    float ySeat=.503-.87*(z-.20)-.13*x*lead-.28*x*x+.51*bias+.6*crease;
    float instep=.080*smoothstep(.174,.238,height)*(1.-smoothstep(.27,.363,height))*(1.-smoothstep(.269,.440,z));
    float zSeat=.110+instep+.150*fold+.70*bias+.38*x*x+crease-.057*overlap;
    float knee=(1.-smoothstep(.348,.516,height))*smoothstep(-.03,.331,z)*
     (1.-smoothstep(.509,.642,z))*smoothstep(.0,.124,y);
    float roll=(z-.467);
    float xKnee=x*(1.18-.118*smoothstep(.33,.61,z));
    float yKnee=.401-.949*sqrt(roll*roll+.0016)-.87*x*x+.65*bias+crease;
    float zKnee=.006+.294*smoothstep(.319,.585,z)+.20*bias+.44*crease;
    float lapWeight=gather*mix(knee,deep,across);
    float px=mix(xKnee,xSeat,across);
    float py=mix(yKnee,ySeat,across);
    float pz=mix(zKnee,zSeat,across);
    float sx=mix(ox,px,lapWeight),sy=mix(oy,py,lapWeight),sz=mix(oz,pz,lapWeight);
    float ax=abs(sx);
    float span=smoothstep(-.016,.052,sy)*(1.-smoothstep(.214,.304,sy));
    float lapN=smoothstep(.018,.079,ax)*(1.-smoothstep(.204,.284,ax));
    float lapW=smoothstep(.137,.210,ax)*(1.-smoothstep(.31,.37,ax));
    float pressure=mix(lapN,lapW,across)*span*smoothstep(.028,.10,y)*gather*
     (1.-smoothstep(.808,.842,z))*smoothstep(.167,.246,sz)*
     (1.-smoothstep(mix(.346,.173,across),mix(.452,.322,across),height));
    float crossed=.371-.437*sy-.009*lead*(2.*smoothstep(-.077,.077,sx)-1.);
    float contact=mix(.442-.688*sy+.016*sx,crossed,across)+.22*crease;
    float support=mix(sz,mix(min(contact,sz),contact,across),pressure*.91);
    // lap profile end
    p=vec3(sx,sy,support);
    // The normal is evaluated after this hook. Retain surface grain from
    // the skinned frame but turn the central fold towards the knee.
    if(lapWeight+pressure>.001){
     vec3 target=normalize(vec3(2.25*x-.19*cos(49.*x+13.*z),
      mix(1.,.21+2.24*fold*(1.-fold),across),
      mix(roll/sqrt(roll*roll+.0016),.91,across)));
     vec3 plain=mat3(skin)*normal;
     vec3 lit=mix(plain,target,lapWeight*.82);
     vec3 palm=normalize(vec3(.108*sin(66.*x),mix(.682,.437,across),1.));
     vec3 delta=mix(lit,palm,pressure*.73)-plain;
     skin[0].xyz+=normal.x*delta;
     skin[1].xyz+=normal.y*delta;
     skin[2].xyz+=normal.z*delta;
    }
   }
  }`:''}
  if(part>=30&&p.z<.02+matLift&&pos.z<.95){
   int legJoint=int(joint.y);
   if(${leg('l')}||${leg('r')}||legJoint==${id.pelvis}){
    bool hem=part==39||(part==30&&(legJoint==${id.pelvis}||(pos.z>.12&&(int(size.w)&8)!=0)));
    if(hem){
     float excess=.02+matLift-p.z;
     float settle=smoothstep(0.,.048,excess);
     float ridge=.007+.004*cos(36.*pos.x+20.*pos.z+excess*54.);
     vec2 unfold=vec2(pos.x*3.1,.36-pos.y)*excess*settle;
     // Rolling across the knees can compress 30 cm of the long overlap.
     // Limit lateral travel smoothly, keeping those folds near the calves.
     if(matLift>0.)unfold/=1.+9.*length(unfold);
     p.xy+=unfold;
     p.z=matLift+mix(.02/(1.+50.*excess),ridge,settle);
    }else p.z=max(matLift,p.z);
   }
  }
  if(matLift>0.&&joint.y!=${id.root}.){
   p.z=max(matLift,p.z);
   // Let the side of a wide knot flatten against the filled centre of
   // the cushion. Retain a soft indent and taper off before the seam.
   if(part==36&&p.z<.097){
    vec2 bedUV=(p.xy-vec2(0.,.662))/vec2(.195,.155);
    float r2=dot(bedUV,bedUV);
    float push=max(0.,.097-.013*r2-p.z);
    p.z+=push*push/(push+.002)*(1.-smoothstep(.56,.90,r2));
   }
  }`
}
