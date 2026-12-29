// Additional bays use the host's metre coordinates, original bevelled wood,
// joint and turned-vessel builders. Keep the PC source buffer byte-for-byte.
function furnish(original,workshop,placements,groups,models){
 const [nv,ni]=new Uint32Array(original,0,2)
 const kit=workshop(4823,true)
 const {rail,post,beam,round,turn,vert,face}=kit
 const {PI,sin,cos}=Math
 const records=[]
 function define(key,create){
   const start=kit.indices()
   create()
   records.push([key,start,kit.indices()-start])
 }
 function roll(x,y,z,r,length,dye){
   // Bolts on dyed wooden spindles. End grain is visible between the layers.
   const lo=y-length/2,hi=y+length/2
   round([x,lo-.015,z],[x,hi+.015,z],.021,2,12)
   const M=7168+28*32+dye
   for(let i=0;i<=20;i++){
     const a=i*PI/10,c=cos(a),s=sin(a)
     for(const [j,t] of [[0,lo],[1,hi]]){
       const k=vert([x+c*r,t,z+s*r],[c,0,s],i/20,j,M)
       if(j&&i)face(k-3,k-2,k,k-1)
     }
     for(const [j,t] of [[0,lo],[1,hi]]){
       const normal=[0,2*j-1,0]
       const k=vert([x+c*r,t,z+s*r],normal,c*.5+.5,s*.5+.5,M+32)
       vert([x+c*.021,t,z+s*.021],normal,c*.021/r*.5+.5,s*.021/r*.5+.5,M+32)
       if(i)face(k-6,k-5,k+1,k)
     }
   }
 }
 function shelf(silk){
   const width=3.16,b=.50
   for(const x of [-width/2,0,width/2])for(const y of [-.24,.24]){
     post(x,y,0,2.18,.071,.072,0)
     for(const z of [.12,.64,1.13,1.62,2.10]){
       beam([x,-.305,z],[x,.305,z],.072,.061,1)
       round([x,y+.036,z-.06],[x,y+.046,z-.06],.009,16,7)
     }
   }
   for(let j=0;j<=4;j++){
     const z=[.12,.64,1.13,1.62,2.10][j]
     rail(-1.65,1.65,0,z+.047,b,.039,1)
     rail(-1.62,1.62,-.22,z+.105,.041,.085,0)
   }
   beam([-1.55,-.251,.18],[1.56,-.251,2.06],.059,.043,0)
   for(let j=0;j<4;j++)for(const side of [-1,1]){
     const base=[.187,.707,1.197,1.687][j],cx=side*.79
     if(silk){
       const r=j===0?.113:.092,n=j===0?5:6
       for(let layer=0;layer<2;layer++){
         let count=n-layer-((j*side+layer+3)%3===1?1:0)
         if(layer&&j===1&&side<0)continue
         if(layer&&j===3&&side>0)continue
         for(let i=0;i<count;i++){
           const dye=((side+1)*5+j*7+i*i+layer*5)%24
           roll(cx+(i-(count-1)/2)*r*2.06,.055+.028*sin(i*3+j),base+r+layer*1.72*r,r,.442,dye)
         }
       }
     }else{
       const n=j===0?3:j===3?6:4
       for(let i=0;i<n;i++){
         const x=cx+(i-(n-1)/2)*1.34/n,y=.055+.029*sin(i*5+j)
         const h=(j===0?.391:.32)*(.92+.07*cos(i+j)),w=1.35/n*.44
         if(j===2||j===3&&i%2===0){
           for(let q=0;q<2+(i+j)%3;q++)
             turn(x,y,base+q*.043,[[0,.38],[.15,.38],[.19,.45],[.48,.83],[.74,.98],[.78,1],[.83,.96],[.60,.79],[.33,.36],[.32,0]].map(([z,r])=>[w*z,w*r]),30,20)
         }else{
           turn(x,y,base,[[0,.63],[.08,.65],[.37,.96],[.6,1],[.78,.9],[.88,.52],[.96,.49],[.98,.6],[1,.57],[1,.44],[.88,.39],[.6,0]].map(([z,r])=>[h*z,w*r]),30,22)
         }
       }
     }
   }
 }
 function panel(x,y,z,W,H,dye,phase){
   // Hanging cotton, modelled folds, turned hem and stitched loops.
   const m=7168+31*32+dye
   const nx=40,ny=22
   for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
     const u=i/nx,v=j/ny,t=u*17.1+.44*sin(4*v)+phase
     const depth=(.021+.018*v)*sin(t)+.009*sin(2.1*t)+.034*v*v
     const slope=((.021+.018*v)*cos(t)+.0189*cos(2.1*t))*17.1/W
     const k=vert([x+(u-.5)*W+.022*v*v,y+depth,z-H*v+.018*sin(u*7+phase)*v],
       [-slope,1,.045],u,v,m)
     if(i&&j)face(k-ny-2,k-1,k,k-ny-1)
   }
   for(const a of [-.37,0,.37]){
     const b=x+a*W
     beam([b,y+.012,z-.05],[b,y,z+.092],.056,.047,7,.003)
   }
 }
 function hanging(dye){
   round([-.69,0,0],[.69,0,0],.027,1,12)
   for(const x of [-.56,.56]){
     round([x,0,.0],[x,-.16,.60],.009,7,8)
     round([x,-.16,.60],[x,-1.19,.60],.035,0,10)
     round([x,0,.0],[x,0,.035],.038,7,9)
   }
   panel(0,0,-.06,1.02,1.47,dye,.32)
 }
 function vessels(){
   for(const [x,y,s] of [[-.48,-.07,1.02],[-.18,.08,.56],[.08,-.05,.77]]){
     turn(x,y,0,[[0,.105],[.028,.105],[.064,.142],[.16,.169],[.22,.166],[.27,.142],[.31,.074],[.4,.058],[.424,.071],[.435,.07],[.437,.05],[.29,.052],[.21,0]].map(([h,r])=>[s*h,s*r]),30,28)
   }
   for(let i=0;i<4;i++)turn(.51,0,i*.049,[[0,.081],[.026,.081],[.039,.108],[.09,.159],[.126,.182],[.14,.184],[.14,.175],[.091,.143],[.051,.086],[.043,0]],30,28)
 }
 function display(silk){
   // Mortised cabinet and inset drawer faces below a goods counter.
   for(let x of [-1.44,-.48,.48,1.44]){
     for(let y of [-.262,.262])post(x,y,0,.86,.082,.078,0)
     beam([x,-.296,.101],[x,.296,.101],.08,.08,1)
   }
   rail(-1.56,1.56,0,.87,.72,.096,1)
   rail(-1.485,1.485,0,.155,.62,.079,0)
   rail(-1.48,1.48,-.243,.505,.065,.63,1)
   for(let i=0;i<3;i++){
     for(const x of [-.96,0,.96]){
       const z=.301+i*.21,t=i===2&&x<0?.082:0
       rail(x-.436,x+.436,t,z,.536,.194,1)
       rail(x-.418,x+.418,.28+t,z,.036,.168,2)
       for(const dx of [-.076,.076])round([x+dx,.297+t,z],[x+dx,.332+t,z],.021,16,9)
       rail(x-.098,x+.098,.333+t,z,.024,.015,16)
     }
   }
   if(silk){
     for(let i=0;i<4;i++)roll(.34+i*.28,.02,1.034,.116,.5,i+1)
     for(let i=0;i<3;i++)roll(.48+i*.28,.02,1.226,.116,.5,i+4)
     round([-1.48,-.199,2.45],[1.47,-.199,2.45],.037,1,10)
     for(let x of [-1.39,1.39])post(x,-.204,.918,2.48,.059,.059,0)
     for(let j=0;j<4;j++)panel(-1.002+j*.664,-.163,2.39,.634,1.25-j*.091,j+3,.7*j)
   }else{
     vesselsAt(-.68,.918)
     kit.jar(.72,0,.918,1.24)
     kit.jar(1.25,.094,.918,.55)
   }
 }
 function vesselsAt(x,z){
   for(let i=0;i<3;i++)turn(x+i*.39-.39,.02,z,[[0,.078],[.028,.09],[.088,.143],[.166,.151],[.245,.124],[.308,.064],[.324,.081],[.346,.082],[.346,.054],[.24,0]],30,24)
 }
 define('boltRack',()=>shelf(true))
 define('potRack',()=>shelf(false))
 define('dyeMark',()=>hanging(1))
 define('kilnMark',()=>hanging(2))
 define('counterPots',vessels)
 define('silkChest',()=>display(true))
 define('potChest',()=>display(false))
 const added=[]
 const shops=placements.filter(([k])=>k==='c'||k==='m')
 function attach(id,key,u,v,h,rot){
   const [,x,y,deg,z,s=1]=shops[id-1],a=deg*PI/180,c=cos(a),t=sin(a)
   added.push([key,x+s*(c*u-t*v),y+s*(t*u+c*v),deg+rot,z+h*s,s])
 }
 for(const [id,silk,side] of [[3,true,-1],[4,true,1],[7,false,1],[8,false,-1]]){
   const rack=silk?'boltRack':'potRack'
   attach(id,rack,-side*1.95,-3.79,.421875,0)
   attach(id,rack,side*4.57,-1.68,.421875,90*side)
   attach(id,silk?'silkChest':'potChest',-side*4.51,1.55,.421875,-90*side)
   attach(id,'potChest',side*1.52,-3.75,.421875,0)
   attach(id,silk?'dyeMark':'kilnMark',side*4.18,id===3?6.14:5.53,3.10,0)
 }
 attach(8,'counterPots',.14,3.98,1.4353125,0)
 attach(1,'kilnMark',-3.81,6.15,3.10,0)
 attach(1,'potRack',-2.02,-3.79,.421875,0)
 attach(1,'potChest',2.10,-3.75,.421875,0)
 attach(1,'potRack',-4.57,1.70,.421875,-90)
 const {v,idx}=kit.stock()
 const extra=v.length/9
 const data=new ArrayBuffer(original.byteLength+v.byteLength+idx.byteLength)
 new Uint32Array(data,0,2).set([nv+extra,ni+idx.length])
 const dst=new Float32Array(data,8,(nv+extra)*9)
 dst.set(new Float32Array(original,8,nv*9));dst.set(v,nv*9)
 const indices=new Uint32Array(data,8+dst.byteLength)
 indices.set(new Uint32Array(original,8+36*nv,ni))
 for(let j=0;j<idx.length;j++)indices[ni+j]=nv+idx[j]
 for(const [key,start,count] of records){
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
   for(let j=start;j<start+count;j++)for(let d=0;d<3;d++){
     const x=v[9*idx[j]+d]
     lo[d]=Math.min(lo[d],x);hi[d]=Math.max(hi[d],x)
   }
   if(groups[key]||lo.some(x=>!Number.isFinite(x)))throw Error('invalid bay '+key)
   groups[key]=[ni+start,count,lo,hi]
   models[key]=[{center:lo.map((x,i)=>(x+hi[i])/2),half:lo.map((x,i)=>(hi[i]-x)/2+.01),ranges:[[ni+start,count]],errors:[0],page:-1,tags:[]}]
 }
 placements.push(...added)
 const triangles=added.reduce((n,[key])=>n+groups[key][1]/3,0)
 return {data,trade:{added,triangles,uniqueTriangles:idx.length/3,additionalBytes:data.byteLength-original.byteLength}}
}
