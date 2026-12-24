import {createHeightField} from '../../src/terrain.js'
import {createRandom} from '../../src/simulation.js'

const {abs,sin,cos,floor,hypot,max,min}=Math
const clamp=x=>max(0,min(1,x))
function smooth(t) {t=clamp(t);return t*t*(3-2*t)}
const random=createRandom(2839).next
const table=Float32Array.from({length:256*256},random)
function noise(x,y) {
  const i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j)
  const f=(a,b)=>table[(a&255)+256*(b&255)]
  return (1-v)*((1-u)*f(i,j)+u*f(i+1,j))+v*((1-u)*f(i,j+1)+u*f(i+1,j+1))
}
export const road=y=>.28-3.55*sin(y*.103)+.94*sin(y*.28)-.019*y
export const margin=(x,y)=>abs(x-road(y))-1.32-.3*noise(x*2,y*2)-.5*noise(x*.24,y*.24)
function elevation(x,y) {
  const r=hypot(x,y), a=Math.atan2(x,y)
  const bluff=smooth((r-61+10*sin(3*a))/117)
  const ridge=16+18*sin(2.5*a)**2+13*sin(5*a)**2+56*noise(x/64,y/64)+17*noise(x/19,y/19)
  const meadow=1.15*noise(x*.042,y*.042)+.38*noise(x*.16,y*.16)+.05*noise(x,y)
  return meadow*(.2+.8*smooth((margin(x,y)+.55)/5))+bluff*(ridge-21+3*noise(x*.19,y*.19))*(.56+.23*sin(a*2)+.13*sin(a*5))
}

export function landscape(){
  const field=createHeightField({columns:481,rows:481,origin:[-240,-240],height:elevation})
  const {positions,heightAt}=field, ground=new Float32Array(positions.length/3*4)
  for(let p=0,k=0;p<positions.length;p+=3){
    const x=positions[p],y=positions[p+1]
    ground[k++]=x;ground[k++]=y;ground[k++]=positions[p+2];ground[k++]=x-road(y)
  }
  // Independent streams keep trees and the road stable when grass density changes.
  const rand=createRandom(133).next, trees=[], grass=[], reeds=[]
  for(let i=0;i<20300;i++){
    const x=rand()*326-163,y=rand()*326-163,r=hypot(x,y)
    if(r>161 || r<55+23*noise(x/16,y/16) || noise(x/11,y/14)<.21) continue
    const h=(6+rand()*7)*(1-.62*smooth((r-67)/80))
    const variety=min(5,floor(noise(x*.061,y*.061)*6+rand()*1.2))
    trees.push(x,y,heightAt(x,y)-h*.13,h*(.83+rand()*.4),h,variety,.48+.33*rand(),rand())
  }
  const scatter=createRandom(9527).next
  for(let i=0;i<65000;i++){
    const x=(scatter()-.5)*100,y=(scatter()-.5)*124
    const edge=margin(x,y), r=hypot(x*.87,max(0,abs(y)-21))
    if(edge<-.34*scatter() || r>50 || (r>14 && scatter()<.65)) continue
    const z=heightAt(x,y), lush=noise(.31*x,.31*y)
    const bank=x>road(y)?2.9+1.7*sin(.28*y):6.1+2.8*cos(.22*y)
    const tall=clamp(.55+(edge-bank)*.43+1.8*(noise(x*.12,y*.09)-.5))
    const h=(.44+.49*lush+.22*scatter())*(.18+.82*smooth(edge+scatter()*.6))
    const w=(r>14?2.2:1.14)*(.76+.45*scatter())
    if(edge>1.05 && h>.33) grass.push(x,y,z-.12,w,h,6+floor(scatter()*2),.57+scatter()*.36,scatter())
    if(tall>.6 && abs(y)<45 && scatter()<.79 && abs(x-road(y))<19+14*noise(x*.07,y*.07)){
      const s=tall*(1.24+.59*scatter())+.24*lush
      reeds.push(x,y,z-.05,w*1.3,s,8+floor(scatter()*2),.76+scatter()*.3,scatter())
    }
  }
  const blades=[]
  for(let i=0;i<32500;i++){
    const y=(scatter()-.5)*63,x=road(y)+(scatter()-.5)*13
    const edge=margin(x,y)+.82*(noise(x*1.5,y*1.5)-.5)+(x<road(y)?.43:.06)+.59*(noise(x*.73,y*.71)-.5)
    if(edge<-.56 || (edge<.08 && scatter()>.23))continue
    const h=(.52+.48*noise(x*.53,y*.53))*(.21+.79*smooth(edge*.68+.105))*(.57+.57*scatter())
    blades.push(x,y,heightAt(x,y)-.024,h,scatter(),scatter(),scatter(),scatter())
  }
  return {ground,indices:field.indices,heightAt,grass,trees,reeds,blades,stones:paving(heightAt)}
}

// Voronoi cells clipped against adjacent sites. Three inset rings form
// a rough broken edge, rounded shoulder and gently tilted crown.
function paving(heightAt){
  const rand=createRandom(793).next, mesh=[]
  const sites=new Map()
  const id=(i,j)=>j*64+i
  for(let j=-205;j<=205;j++)for(let i=-10;i<=10;i++)
    sites.set(id(i,j),[(i+rand()*.8)*.252,(j+rand()*.85)*.21])
  for(let j=-203;j<=203;j++)for(let i=-8;i<=8;i++){
    const [cx,cy]=sites.get(id(i,j)), dist=abs(cx+.095+.19*sin(cy*.66))
    if(dist>1.02+rand()*.18 || rand()<.046+smooth((dist-.74)*2)*.63+.79*smooth((abs(cy)-5)/6)) continue
    let poly=[[-1,-1],[1,-1],[1,1],[-1,1]]
    for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){
      if(!a&&!b)continue
      const [x,y]=sites.get(id(i+a,j+b)),dx=x-cx,dy=y-cy
      const side=p=>p[0]*dx+p[1]*dy-.5*(dx*dx+dy*dy)
      const cut=[]
      for(let n=0;n<poly.length;n++){
        const u=poly[n],v=poly[(n+1)%poly.length],s=side(u),t=side(v)
        if(s<=0)cut.push(u)
        if((s<=0)!==(t<=0)) cut.push(u.map((q,k)=>q+(v[k]-q)*s/(s-t)))
      }
      poly=cut
    }
    const h=.009+.033*rand(), tone=.73+.52*rand(), radius=.74+rand()*.218
    const point=([u,v],scale,d,shade)=>{
      const y=cy+v*scale,x=cx+road(y)+u*scale
      return [x,y,heightAt(x,y)+d,tone*shade]
    }
    const top=point([0,0],0,h,1.04)
    const ring=poly.map(([x,y],n)=>{
      const [u,v]=poly[(n+1)%poly.length]
      return [[x*.84+u*.16,y*.84+v*.16],[u*.84+x*.16,v*.84+y*.16]]
    }).flat().map(p=>[point(p,radius+.078,-.002,.16),point(p,radius*.91,h*.69,.83),
                      point(p,radius*.72,h*(.8+.18*rand()),1)])
    for(let k=0;k<ring.length;k++){
      const a=ring[k],b=ring[(k+1)%ring.length]
      for(let n=0;n<2;n++)mesh.push(...a[n],...b[n],...a[n+1],...a[n+1],...b[n],...b[n+1])
      mesh.push(...a[2],...b[2],...top)
    }
  }
  // Gravel scattered into the road shoulders and the joints of the paving.
  for(let i=0;i<10500;i++){
    const y=rand()*64-32,x=road(y)+(rand()-.5)*3.8
    const z=heightAt(x,y),r=.005+.036*rand()**3,tone=.62+.91*rand()
    const peak=[x,y,z+r*.45,tone]
    const rim=[]
    for(let n=0;n<6;n++){
      const a=n*Math.PI/3,d=r*(.63+rand()*.43)
      rim.push([x+d*cos(a),y+d*sin(a)*.82,z-.002,tone*.53])
    }
    for(let n=0;n<6;n++) mesh.push(...rim[n],...rim[(n+1)%6],...peak)
  }
  return new Float32Array(mesh)
}
