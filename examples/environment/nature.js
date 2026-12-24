import {createRandom} from '../../src/simulation.js'
import {createHeightField} from '../../src/terrain.js'
import {createEnvironmentMesh,surfaces as M} from '../../src/environment.js'

const {sin,cos,hypot,exp,abs,min,max,PI}=Math
const tau=PI*2
const clamp=x=>min(1,max(0,x))
const mul=(v,f)=>v.map(x=>x*f)
const bark=[.218,.15,.109]
const ridge=(x,y)=>.46*sin(.21*x+.083*y)+.37*cos(.19*y-.12*x)+.18*cos(.34*x+.31*y)+.042*sin(1.43*x)*cos(1.53*y)
export function layout(seed){
  return {mesh:createEnvironmentMesh(),random:createRandom(seed).next,blocks:[],layers:[],lights:[],
    height:()=>0,bounds:[-10,10,-10,10],extent:40,eye:1.6}
}
function field(s,name,height,color,spacing,columns,origin){
  const land=createHeightField({height,spacing,columns,rows:columns,origin})
  const p=land.positions,indices=land.indices
  const base=s.mesh.vertex(p,color(p[0],p[1],p[2]),name)
  for(let i=3;i<p.length;i+=3){
    const xyz=p.subarray(i,i+3)
    s.mesh.vertex(xyz,color(...xyz),name)
  }
  for(let i=0;i<indices.length;i+=3)s.mesh.triangle(base+indices[i],base+indices[i+1],base+indices[i+2])
  s.height=land.heightAt
}

// The cutouts are drawn once per climate. A layer is a spray of branches or a clump of undergrowth.
export function vegetation(winter){
  const rand=createRandom(174).next
  function make(kind){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=512
    const g=canvas.getContext('2d')
    g.lineCap='round'
    function stroke(x,y,u,v,width,color){
      g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.moveTo(x,y);g.lineTo(u,v);g.stroke()
    }
    if(kind<2){
      const leafy=kind===1
      for(let branch=0;branch<(leafy?10:7);branch++){
        const angle=(rand()-.5)*2.06, len=126+rand()*108
        const x=256+sin(angle)*len,y=431-cos(angle)*len*1.34
        stroke(256,511,x,y,2,'#362723')
        for(let i=0;i<21;i++){
          const f=rand(),dx=(rand()-.5)*120*(1.23-f*.58)
          const u=256+(x-256)*f+dx,v=511+(y-511)*f-19-rand()*26
          stroke(256+(x-256)*f,511+(y-511)*f,u,v,1.4,'#473831')
          const shade=.5+rand()*.6
          for(let k=0;k<22;k++){
            const a=rand()*tau,r=rand()*28,xx=u+cos(a)*r,yy=v+sin(a)*r*.76
            const green=shade*(46+rand()*73)
            const ink=winter&&yy<v+10? 'hsl(216 21% '+(50+rand()*47)+'%)':
              'rgb('+green*(winter?.57:leafy?.68:.48)+','+green*(winter?.73:1)+','+green*(winter?.72:.46)+')'
            if(leafy) {g.fillStyle=ink;g.fillRect(xx,yy,5+rand()*6,4+rand()*6)}
            else stroke(xx,yy,xx+sin(a)*12,yy-13*rand(),winter?3.6:2.8,ink)
          }
        }
      }
    }else{
      for(let i=0;i<(winter?21:127);i++){
        const x=118+rand()*276,dx=(rand()-.5)*217,y=60+rand()*339+abs(x-256)*.59
        const col=winter?'#544034':'hsl('+(49+rand()*34)+' 45% '+(12+rand()*28)+'%)'
        stroke(x,512,x+dx,y,winter?1.95:3,col)
        for(let j=0;j<(winter?7:3);j++){
          const f=.27+rand()*.7,u=x+dx*f,v=512+(y-512)*f
          stroke(u,v,u+rand()*80-40,v-rand()*76,winter?1.9:3,col)
        }
      }
    }
    return canvas
  }
  return [make(0),make(1),make(2)]
}

function card(mesh,p,angle,width,dx,dz,rgb,layer){
  const a=cos(angle),b=sin(angle)
  function point(u,v){
    return [p[0]+a*dx*v-b*u*width,p[1]+b*dx*v+a*u*width,p[2]+dz*v]
  }
  mesh.quad(point(-.5,0),point(.5,0),point(.5,1),point(-.5,1),rgb,M.foliage,layer,[[0,1],[1,1],[1,0],[0,0]])
}
export function tree(s,x,y,h,{bare=false,winter=false,leafy=false,detail=true,lean=0}={}){
  const {mesh,random:r}=s
  const z=s.height(x,y),w=h*(.0095+r()*.008)
  if(!Number.isFinite(z))return
  if(detail)s.blocks.push([x,y,w+.25])
  const trunk=f=>[x+h*lean*f+sin(f*6)*w*1.16,y+sin(f*9)*w*.76,z+h*f]
  const N=detail?7:3
  for(let i=0;i<N;i++){
    const u=i/N,v=(i+1)/N
    mesh.rod(trunk(i?u:-.033),trunk(v),w*(1.13-u),w*(1.13-v),bark,M.bark,detail?9:5)
  }
  if(detail)for(let j=0;j<5;j++){
    const a=j*2.4
    const u=x+w*2.8*cos(a),v=y+w*2.8*sin(a)
    mesh.rod(trunk(.034),[u,v,s.height(u,v)-.045],w*.62,.015,bark,M.bark,6)
  }
  function twig(p,a,length,dz,depth){
    const q=[p[0]+cos(a)*length,p[1]+sin(a)*length,p[2]+dz]
    mesh.rod(p,q,.009+length*.039,.006+length*.017,bark,M.bark,4)
    if(depth>0)for(let j=-1;j<=1;j++)
      twig(q,a+j*(.4+r()*.8),length*(.4+r()*.36),dz*(.33+r()*.65),depth-1)
  }
  const count=bare?12:detail?20:10
  for(let i=0;i<count;i++){
    const f=.46+.51*(i+r()*.48)/count, a=i*2.4+r()*.9
    const radius=h*(.113+.097*r())*(1.49-.91*f)
    const origin=trunk(f)
    if(bare){
      twig(origin,a,radius*.68,h*(.033+r()*.094),detail?4:1)
      continue
    }
    const q=[origin[0]+cos(a)*radius*.78,origin[1]+sin(a)*radius*.78,origin[2]+radius*.21]
    if(detail)mesh.rod(origin,q,w*.31,.014,bark,M.bark,5)
    const tint=mul(winter?[.85,.92,1.]:[.78,.87,.73],.64+.4*f+.3*r())
    card(mesh,origin,a,radius*1.91,radius*1.74,radius*(.06+r()*.71),tint,leafy?1:0)
    card(mesh,[q[0],q[1],q[2]-.17*radius],a+.7,radius*1.76,radius*.4,radius*.85,tint,leafy?1:0)
  }
}

export function boulder(s,x,y,w,h,rgb=[.32,.295,.272]){
  const {mesh,random:r}=s,z=s.height(x,y)
  if(!Number.isFinite(z))return
  const n=9
  const ring=(height,size)=>Array.from({length:n},(_,j)=>{
    const a=j*tau/n,rad=(.73+.37*r())*w*size
    return [x+cos(a)*rad,y+sin(a)*rad*.81,z+h*(height+.18*r())]
  })
  let last=ring(-.56,.9)
  for(const [v,k] of [[.45,1],[.82,.71],[.96,.23],[1,0]]){
    const next=ring(v,k)
    for(let j=0;j<n;j++){
      const t=(j+1)%n
      mesh.quad(last[j],last[t],next[t],next[j],mul(rgb,.82+r()*.23),M.stone)
    }
    last=next
  }
}
export function forest(winter){
  const s=layout(winter?231:664),{random:r,mesh}=s
  s.layers=vegetation(winter)
  s.extent=36
  const height=(x,y)=>ridge(x,y)*.55+max(0,hypot(x,y)-9)*.092+max(0,hypot(x,y)-32)*.23+(winter?.18*y-.06*x:.042*x)
  const soil=(x,y)=>clamp((abs(x-2.1*sin(.22*y)+.8)-1.5)*.64+ridge(x*2,y*2)*.48)
  field(s,winter?M.snow:M.soil,height,(x,y)=>{
    if(winter)return mul([.93,.954,1.],.94+.056*ridge(x*2,y*2))
    const f=soil(x,y)
    return [.29-f*.14,.185-f*.036,.114-f*.069]
  },.48,321,[-76.8,-76.8])
  for(let i=0;i<(winter?684:1010);i++){
    const x=r()*126-63,y=r()*126-63,d=hypot(x,y)
    if(d>62||d<5.8||(d<14&&abs(x)<2.9))continue
    if(winter&&y>0&&r()<.48)continue
    if(!winter&&d<28&&x>0&&abs(y-.83*x)<5.1)continue
    tree(s,x,y,(winter?5.6:8.2)+r()*(winter?6.6:8.1),{winter,bare:winter&&r()<.14,detail:d<19,lean:(r()-.5)*.155})
  }
  for(const [x,y,h] of [[3.6,1,8],[-5.7,-2,12],[4.6,7,14],[-7.5,5,13],[-2,-8,12]])
    tree(s,x,y,winter?h:h*1.35,{winter,bare:winter&&x===3.6,lean:.044})
  for(let i=0;i<(winter?2750:6150);i++){
    const x=r()*53-26.5,y=r()*53-26.5
    if(!winter&&soil(x,y)<r()*.88)continue
    const h=(.21+r()*.57)*(winter?.86:1)
    const a=r()*tau,p=[x,y,s.height(x,y)-.05]
    for(const angle of [a,a+1.57])card(mesh,p,angle,h*1.85,.12,h,mul([1,1,1],.65+.58*r()),2)
  }
  if(!winter)for(let i=0;i<28000;i++){
    const x=r()*29-14.5,y=r()*29-14.5
    if(soil(x,y)<r()*.94)continue
    const z=s.height(x,y)-.03,h=.093+r()*.252,a=r()*tau
    const u=cos(a)*.018,v=sin(a)*.018
    const dark=[.051,.097,.018]
    const p=mesh.vertex([x-u,y-v,z],dark)
    mesh.vertex([x+u,y+v,z],dark)
    mesh.vertex([x-v*6,y+u*6,z+h],mul([.29,.34,.081],.6+r()*.68))
    mesh.triangle(p,p+1,p+2)
  }
  for(let i=0;i<(winter?90:390);i++){
    const x=r()*34-17,y=r()*34-17,w=.035+r()**4*.63
    boulder(s,x,y,w,w*.4,winter?[.67,.71,.8]:[.37,.33,.28])
  }
  for(let i=0;i<(winter?22:180);i++){
    const x=r()*27-13.5,y=r()*27-13.5,a=r()*tau,len=.16+r()**2*2.12
    let p=[x,y,s.height(x,y)+.034]
    for(let j=0;j<4;j++){
      const u=p[0]+cos(a+j*.18)*len/4,v=p[1]+sin(a+j*.18)*len/4
      const q=[u,v,s.height(u,v)+.029]
      mesh.rod(p,q,.016*len+.009,.014*len+.004,bark,M.bark,5)
      p=q
    }
  }
  return s
}

export function seaPlane(s,z,shore){
  const n=shore?118:1
  const {mesh}=s, row=n+1
  let base
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=shore? -130+260*i/n:-760+1520*i
    const y=shore? -34+536*(j/n)**2:-760+1520*j
    const wet=shore?shore(x,y):90
    const point=mesh.vertex([x,y,z],shore?[.024,.29,.28]:[.06,.215,.292],M.water,[wet,0])
    if(i+j===0)base=point
    if(i*j){
      const k=base+j*row+i
      mesh.triangle(k-row-1,k-row,k)
      mesh.triangle(k-row-1,k,k-1)
    }
  }
}
export function beach(){
  const s=layout(321),{random:r}=s
  s.layers=vegetation(false)
  s.bounds=[-31,31,-13,6]
  s.extent=56
  const edge=x=>7+.76*sin(x*.22)+1.23*sin(x*.086)
  const height=(x,y)=>{
    const shore=edge(x)-y
    const cape=max(0,abs(x)-42)*.39+max(0,-y-15)*.4
    return .059*min(15,shore)+.056*ridge(x*1.6,y*1.6)+
      max(0,cape)*clamp(1.18-y/31)*(.62+.19*sin(x*.21)+.16*cos(.17*y)+.16*ridge(x,y))
  }
  field(s,M.sand,height,(x,y,z)=>z<1.44?[.789,.684,.513]:z<2.3?[.36,.311,.204]:[.133,.188,.094],.65,321,[-104,-104])
  seaPlane(s,0,(x,y)=>y-edge(x))
  for(let i=0;i<630;i++){
    const x=r()*151-75.5,y=r()*69-54
    if(s.height(x,y)<2.15)continue
    tree(s,x,y,2.35+r()*5.2,{detail:false,lean:(r()-.5)*.27,leafy:i%3===0})
  }
  for(let i=0;i<80;i++){
    const a=r()*tau,d=16+r()*23
    const x=cos(a)*d,y=sin(a)*d-17
    if(y<-13 || abs(x)>28&&y<6)boulder(s,x,y,.49+r()*3.8,.6+r()*2.7)
  }
  for(const [x,y,w] of [[28,28,4],[41,32,5],[-39,24,3],[63,13,7]])boulder(s,x,y,w,3.8)
  for(let i=0;i<510;i++){
    const x=r()*50-25,y=r()*18-11
    boulder(s,x,y,.015+r()**4*.084,.007+.03*r(),[.57,.445,.31])
  }
  return s
}
