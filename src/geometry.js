// XYZ triples or records with x,y,z. Caller owns all output and workspace.
const x=p=>p.x??p[0], y=p=>p.y??p[1], z=p=>p.z??p[2]
const unit=v=>Math.max(0,Math.min(1,v))
function check(p){
  if(!Number.isFinite(x(p))||!Number.isFinite(y(p))||!Number.isFinite(z(p)))throw RangeError('point')
}
function closest(out,a,b,c,d){
  const ax=x(a),ay=y(a),az=z(a),cx=x(c),cy=y(c),cz=z(c)
  const ux=x(b)-ax,uy=y(b)-ay,uz=z(b)-az,vx=x(d)-cx,vy=y(d)-cy,vz=z(d)-cz
  const rx=ax-cx,ry=ay-cy,rz=az-cz
  const aa=ux*ux+uy*uy+uz*uz,bb=ux*vx+uy*vy+uz*vz,cc=vx*vx+vy*vy+vz*vz
  const ar=ux*rx+uy*ry+uz*rz,br=vx*rx+vy*ry+vz*rz
  const den=aa*cc-bb*bb
  let u=den>Number.EPSILON*aa*cc?unit((bb*br-ar*cc)/den):0
  const v=cc?unit((br+u*bb)/cc):0
  u=aa?unit((bb*v-ar)/aa):0
  out.u=u
  out.v=v
  out.ax=ax+ux*u
  out.ay=ay+uy*u
  out.az=az+uz*u
  out.bx=cx+vx*v
  out.by=cy+vy*v
  out.bz=cz+vz*v
  const dx=out.ax-out.bx,dy=out.ay-out.by,dz=out.az-out.bz
  out.distanceSq=dx*dx+dy*dy+dz*dz
  return out
}
export function closestSegments(out,a,b,c,d){
  check(a);check(b);check(c);check(d)
  return closest(out,a,b,c,d)
}
function at(p,a,b,t){
  p.x=x(a)+(x(b)-x(a))*t
  p.y=y(a)+(y(b)-y(a))*t
  p.z=z(a)+(z(b)-z(a))*t
}
function relative(a,b,c,d){
  return Math.hypot((x(b)-x(a))-(x(d)-x(c)),(y(b)-y(a))-(y(d)-y(c)),(z(b)-z(a))-(z(d)-z(c)))
}
function project(p,n){return x(p)*n.nx+y(p)*n.ny+z(p)*n.nz}
function validate(s){
  check(s.a0);check(s.a1);check(s.b0);check(s.b1)
  if(!Number.isFinite(s.radius)||s.radius<0)throw RangeError('radius')
}
// Endpoints move linearly over [0,1]. Any pair of interpolated points has
// relative speed bounded by the largest of the four endpoint pair speeds.
export function createSweep(){
  const a={},b={},c={},d={}
  return function sweep(out,A,B,{minT=0,maxT=1,tolerance=1e-7,iterations=96,projected=true}={}){
    validate(A);validate(B)
    if(!(minT>=0&&minT<=maxT&&maxT<=1&&Number.isFinite(minT)&&Number.isFinite(maxT))||
        !Number.isFinite(tolerance)||tolerance<0||!Number.isSafeInteger(iterations)||iterations<1)
      throw RangeError('sweep')
    const bound=Math.max(relative(A.a0,A.a1,B.a0,B.a1),relative(A.b0,A.b1,B.a0,B.a1),
      relative(A.a0,A.a1,B.b0,B.b1),relative(A.b0,A.b1,B.b0,B.b1))
    let t=minT
    out.status='uncertain'
    for(let i=1;i<=iterations;i++){
      at(a,A.a0,A.a1,t);at(b,A.b0,A.b1,t);at(c,B.a0,B.a1,t);at(d,B.b0,B.b1,t)
      closest(out,a,b,c,d)
      const len=Math.sqrt(out.distanceSq),gap=len-A.radius-B.radius
      out.t=t;out.gap=gap;out.iterations=i
      out.nx=len?(out.ax-out.bx)/len:0
      out.ny=len?(out.ay-out.by)/len:0
      out.nz=len?(out.az-out.bz)/len:0
      if(gap<=tolerance){out.status='hit';break}
      if(!bound||t===maxT||gap-bound*(maxT-t)>tolerance){out.status='miss';break}
      let advance=gap/bound
      // The current separating plane is valid until at least one endpoint
      // pair closes its projected gap. This also accelerates grazing motion.
      if(projected){
        const separation=Math.min(project(a,out),project(b,out))-Math.max(project(c,out),project(d,out))-A.radius-B.radius
        const approach=Math.max(project(B.a1,out)-project(B.a0,out),project(B.b1,out)-project(B.b0,out))
          -Math.min(project(A.a1,out)-project(A.a0,out),project(A.b1,out)-project(A.b0,out))
        if(separation>tolerance){
          if(approach<=0||separation-approach*(maxT-t)>tolerance){out.status='miss';break}
          advance=Math.max(advance,separation/approach)
        }
      }
      const next=Math.min(maxT,t+advance)
      if(next<=t)break
      t=next
    }
    return out
  }
}
// Planar slab test in local space. Returns the first parameter or null.
export function segmentBox2(x0,y0,x1,y1,hx,hy){
  if(![x0,y0,x1,y1,hx,hy].every(Number.isFinite)||hx<0||hy<0)throw RangeError('box')
  let lo=0,hi=1
  for(let i=0;i<2;i++){
    const p=i?y0:x0,d=(i?y1:x1)-p,r=i?hy:hx
    if(!d){if(Math.abs(p)>r)return null;continue}
    const a=(-r-p)/d,b=(r-p)/d
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
    if(lo>hi)return null
  }
  return lo
}
