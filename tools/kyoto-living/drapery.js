import {humanoid} from '../kyoto-actor/humanoid.js'
// One pass over the existing, already tailored N body before panelLevels.
// Cut-m maps the front and back of the same rounded shoulder onto two
// orthographic views. At the side the derivative of sin(theta) vanishes.
// Spend the available outer cloth width along the surface instead, while
// pinning the central lapel, buttons, edges of the islands and turned cuff.
export function draperyTailor(v,pieces){
 const {min,max,hypot}=Math
 const smooth=(a,b,y)=>{const t=min(1,max(0,(y-a)/(b-a)));return t*t*(3-2*t)}
 const arc=new Float64Array(33),axis=new Float64Array(9)
 const left=new Float64Array(9),right=new Float64Array(9)
 function measure(start,step,n){
  arc[0]=0
  for(let j=1,k=start;j<=n;j++,k+=step)
   arc[j]=arc[j-1]+hypot(v[k+step]-v[k],v[k+step+1]-v[k+1],v[k+step+2]-v[k+2])
  return arc[n]
 }
 const sides=[]
 for(const {name,base,count,triangles} of pieces){
  const sleeve=name==='Sleeve'
  if(!sleeve&&name!=='Kosode')continue
  const w=sleeve?33:57,h=count/w
  if(h!==(sleeve?41:37)||triangles!==2*(h-1)*(w-1)||v.length<12*(base+count))
   throw Error('Unsupported N cloth panel '+name)
  for(let j=0;j<h;j++){
   const row=12*(base+j*w)
   if(sleeve){
    if(j>=20)break
    // The diagonal axis follows an illustrated stitch on the existing
    // sleeve. Both coordinates must advance together along this segment.
    const length=measure(row,12,w-1)
    const gain=.82*smooth(0,4,j)*(1-smooth(16,20,j))
    for(let i=1;i<w-1;i++){
     const k=row+12*i,t=arc[i]/length
     for(let q=6;q<=7;q++){
      const a=v[row+q],b=v[row+12*(w-1)+q]
      v[k+q]+=gain*(a+(b-a)*t-v[k+q])
     }
    }
   }else for(const dir of [-1,1]){
    const first=row+(dir===1?0:12*(w-1))
    const span=15,d=12*dir,last=first+d*span
    const length=measure(first,d,span),u=v[first+6],du=v[last+6]-u
    // Hermite map with a nonzero edge density. Match the old derivative
    // where it meets the undisturbed embroidery on the front and back.
    const slope=min(2.18,max(1.28,length*(v[last+d+6]-v[last-d+6])/
     (du*hypot(v[last+d]-v[last-d],v[last+d+1]-v[last-d+1],v[last+d+2]-v[last-d+2]))))
    const a=.84,b=3-2*a-slope,c=slope+a-2
    const gain=.96*smooth(.1,4,j)*(1-smooth(31,36,j))
    for(let i=1;i<span;i++){
     const k=first+d*i+6,t=arc[i]/length
     v[k]+=gain*(u+du*t*(a+t*(b+c*t))-v[k])
    }
   }
  }
  if(sleeve)for(let i=0;i<w;i++){
   // The uppermost eight intervals are the sleeve head. Redistribute
   // along each existing atlas polyline; a straight shortcut would pull
   // the armhole over the shoulder trim. Both endpoints remain pinned.
   const start=12*(base+i),step=12*w
   const length=measure(start,step,8)
   for(let j=0,k=start;j<=8;j++,k+=step){
    left[j]=v[k+6];right[j]=v[k+7]
    if(j)axis[j]=axis[j-1]+hypot(1536*(left[j]-left[j-1]),1024*(right[j]-right[j-1]))
   }
   for(let j=1,s=1;j<8;j++){
    const q=axis[8]*arc[j]/length
    while(s<8&&axis[s]<q)s++
    const t=(q-axis[s-1])/(axis[s]-axis[s-1]),k=start+j*step
    v[k+6]+=.62*(left[s-1]+(left[s]-left[s-1])*t-v[k+6])
    v[k+7]+=.62*(right[s-1]+(right[s]-right[s-1])*t-v[k+7])
   }
  }
  sides.push({base,w,h})
 }
 // The views meet at paired vertices. Their winding is opposite. Preserve
 // the sign seen by the two-sided material instead of cancelling the normals.
 for(let n=0;n<sides.length;n+=2){
  const {base,w,h}=sides[n],mate=sides[n+1]
  if(!mate||mate.w!==w||mate.h!==h)throw Error('Unpaired N cloth panels')
  for(let j=0;j<h;j++)for(const i of [0,w-1]){
   const k=12*(base+j*w+i),b=12*(mate.base+j*w+i)
   if(hypot(v[k]-v[b],v[k+1]-v[b+1],v[k+2]-v[b+2])>.00002)continue
   const x=v[k+3]-v[b+3],y=v[k+4]-v[b+4],z=v[k+5]-v[b+5],r=hypot(x,y,z)
   if(r<1.95)continue
   v[k+3]=x/r;v[k+4]=y/r;v[k+5]=z/r
   v[b+3]=-v[k+3];v[b+4]=-v[k+4];v[b+5]=-v[k+5]
  }
 }
 return v
}

// A second skin for the SAME front apron when worn over a continuous
// skirt. The fixture and equipment id stay "apron"; the rendering alias
// is private. No new shader, uniforms, materials or controls.
export function draperyApron(ward,human=humanoid()){
 const id=human.index
 const src=ward.parts.find(p=>p.id==='apron')
 const {min,max,hypot}=Math
 const sat=x=>min(1,max(0,x))
 const lods=src.lods.map(({v:old,i:oldI},l)=>{
  const w=[23,15,9][l],h=l===2?6:13
  if(old[18*w*(h+6)+2]<1.037||old.length!==18*(w*(h+6)+4*[37,23,14][l]))
   throw Error('Unsupported N front apron')
  // At the bottom the two tapes originally floated 2 mm in front of
  // the panel. Cut the corresponding four rows into the original cloth
  // instead. Stitch the new edges by copying position, normal and skin
  // from the old tape, keeping a sharp dye boundary at each seam.
  const v=new Float32Array(old.length+4*w*18),i=new Uint32Array(oldI.length+12*(w-1))
  v.set(old)
  const tail=old.length/18,edge=h*w
  // Seat the apron closer to the narrower obi. Keep the cord just
  // under the top edge, so the wrists need not pass through it.
  for(let k=0;k<old.length;k+=18){
   const cord=k>=18*w*(h+6)
   const t=cord?sat((old[k+1]-.020)/.08):sat((old[k+2]-.897)/.079),u=t*t*(3-2*t)
   if(!u)continue
   const dx=cord?.040:.060,dy=cord?.039:.114
   const sx=1-dx*u,sy=1-dy*u
   const nx=v[k+3]/sx,du=6*t*(1-t)/(cord?.080:.079)
   const ny=cord?(v[k+4]+du*dx*v[k]*nx)/(sy-du*dy*v[k+1]):v[k+4]/sy
   const nz=cord?v[k+5]:v[k+5]+du*(dx*v[k]*nx+dy*v[k+1]*ny)
   const r=hypot(nx,ny,nz)
   v[k]*=sx;v[k+1]*=sy
   v[k+3]=nx/r;v[k+4]=ny/r;v[k+5]=nz/r
  }
  for(let k=0;k<18*w*(h+4);k+=18){
   const x=v[k],thigh=x<0?id.thigh_l:id.thigh_r
   // Take a little length out at the centre. A broad curved hem keeps
   // both tapes clear of the cloth compressed under the palms. Apply the
   // inverse transpose of the same warp to the existing cloth normals.
   const a=sat((Math.abs(x)-.025)/.179),b=sat((v[k+2]-.714)/.161)
   if(a<1&&b<1){
    const u=1-a*a*(3-2*a),t=1-b*b*(3-2*b)
    const dx=-.027*6*a*(1-a)/.179*t*Math.sign(x)
    const dz=1-.027*6*b*(1-b)/.161*u
    const nz=v[k+5]/dz,nx=v[k+3]-nz*dx,ny=v[k+4]
    const r=hypot(nx,ny,nz)
    v[k+2]+=.027*u*t
    v[k+3]=nx/r;v[k+4]=ny/r;v[k+5]=nz/r
   }
   const z=v[k+2]
   if(z>=.94){
    v[k+9]=id.pelvis;v[k+10]=id.spine_01;v[k+11]=sat((z-.94)/.21)
   }else if(z>=.820){
    // A little give at the waist. An exact copy of the skirt's weights
    // makes the apron fold into the obi halfway through kneeling.
    v[k+9]=id.pelvis;v[k+10]=thigh;v[k+11]=sat((.94-z)/.147)
   }else{
    v[k+9]=id.thigh_l;v[k+10]=id.thigh_r;v[k+11]=sat(.5+x/.216)
   }
  }
  for(let j=0;j<4;j++)for(let c=0;c<w;c++){
   const src=18*(edge+w*j+c),k=18*(tail+w*j+c)
   v.set(v.subarray(src,src+18),k)
   const t=(v[k+2]-v[18*c+2])/(v[18*(edge-w+c)+2]-v[18*c+2])
   v[k+7]=t
   const r=t*(h-1),a=18*(Math.floor(r)*w+c)
   for(let q=12;q<=14;q++)v[k+q]=v[a+q]+(v[a+18*w+q]-v[a+q])*(r%1)
  }
  let n=0
  function join(a,b){
   for(let j=0;j<w-1;j++){
    i[n++]=a+j;i[n++]=a+j+1;i[n++]=b+j+1
    i[n++]=b+j+1;i[n++]=b+j;i[n++]=a+j
   }
  }
  join(0,tail)
  if(l===2)join(tail+w,tail+2*w)
  else{join(tail+w,w);join(w,tail+2*w)}
  join(tail+3*w,l===2?w:2*w)
  i.set(oldI.subarray(6*(w-1)*(l===2?1:2)),n)
  return {v,i}
 })
 return {id:'apronLap',...lods[0],lods}
}
