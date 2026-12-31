/*
Distance projection adapted from Matthias Müller, Ten Minute Physics #14.
matthias-research/pages @ bfc4b63667c7e3ef683a7d6491c26f13c7e0d831
Copyright 2022 Matthias Müller - Ten Minute Physics,
www.youtube.com/channel/UCTG_vrRdKYfrpqCv_WV4eyA
www.matthiasMueller.info/tenMinutePhysics

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/

function check(values,size){
  if(values?.length!==size)throw RangeError('cloth buffer size')
  for(let i=0;i<size;i++)if(!Number.isFinite(values[i]))throw RangeError('cloth coordinate')
}

// One distance sweep per small time step. A longer link can span a fold.
function project(p,w,edges,invH2){
  for(let n=0;n<edges.length;n+=4){
    const i=edges[n],j=edges[n+1],a=i*3,b=j*3
    const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2]
    const len=Math.sqrt(x*x+y*y+z*z)
    if(len<1e-9)continue
    const delta=(edges[n+2]/len-1)/(w[i]+w[j]+edges[n+3]*invH2)
    const s=delta*w[i],t=delta*w[j]
    p[a]+=s*x;p[a+1]+=s*y;p[a+2]+=s*z
    p[b]-=t*x;p[b+1]-=t*y;p[b+2]-=t*z
  }
}

function contact(p,i,c,k){
  const u=c[k+3]-c[k],v=c[k+4]-c[k+1],w=c[k+5]-c[k+2]
  const x=p[i]-c[k],y=p[i+1]-c[k+1],z=p[i+2]-c[k+2]
  const d=u*u+v*v+w*w,r=c[k+6]
  const t=d?Math.max(0,Math.min(1,(x*u+y*v+z*w)/d)):0
  let a=x-u*t,b=y-v*t,h=z-w*t
  const l=a*a+b*b+h*h
  if(l>=r*r)return
  if(l<1e-18){
    // Exactly on axis. Choose a stable perpendicular, including spheres.
    if(u||v){a=-v;b=u;h=0}else{a=1;b=0;h=0}
  }
  const scale=r/Math.sqrt(a*a+b*b+h*h)
  p[i]=c[k]+u*t+a*scale
  p[i+1]=c[k+1]+v*t+b*scale
  p[i+2]=c[k+2]+w*t+h*scale
}

// Two-sided drag relative to world-space particle velocity. The area-weighted
// normal attenuates edge-on flow. Implicit relaxation cannot overshoot the air.
function airStep(p,vel,normals,faces,wind,strength,h){
  normals.fill(0)
  for(let k=0;k<faces.length;k+=3){
    const a=faces[k]*3,b=faces[k+1]*3,c=faces[k+2]*3
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2]
    for(let j=k;j<k+3;j++){
      const i=3*faces[j]
      normals[i]+=y*w-z*v;normals[i+1]+=z*u-x*w;normals[i+2]+=x*v-y*u
    }
  }
  for(let i=0;i<p.length;i+=3){
    const x=wind[0]-vel[i],y=wind[1]-vel[i+1],z=wind[2]-vel[i+2]
    const a=normals[i],b=normals[i+1],c=normals[i+2]
    const length=Math.sqrt(a*a+b*b+c*c),speed=Math.sqrt(x*x+y*y+z*z)
    const projected=length>1e-10?Math.abs(x*a+y*b+z*c)/length:speed
    const rate=h*strength*(.18*speed+.82*projected),gain=rate/(1+rate)
    vel[i]+=gain*x;vel[i+1]+=gain*y;vel[i+2]+=gain*z
  }
}

// Row-major, optional wrapped seam. Preserve the caller's actual cut lengths.
export function clothGrid(positions,columns,{wrap=false,stretch=0,cross=stretch,shear=.0002,bend=.001}={}){
  const rows=positions.length/(3*columns)
  if(!Number.isInteger(columns)||columns<(wrap?5:2)||!Number.isInteger(rows)||rows<2||
     ![stretch,cross,shear,bend].every(c=>Number.isFinite(c)&&c>=0))throw RangeError('cloth grid')
  check(positions,positions.length)
  const links=[],triangles=[]
  function link(a,b,c){
    const i=3*a,j=3*b
    links.push([a,b,Math.hypot(positions[i]-positions[j],positions[i+1]-positions[j+1],
      positions[i+2]-positions[j+2]),c])
  }
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
    const a=j*columns+i,left=i?a-1:a+columns-1,right=i+1<columns?a+1:a-columns+1
    if(i||wrap)link(a,left,cross)
    if(j)link(a,a-columns,stretch)
    if(j&&(i||wrap)){
      link(a,left-columns,shear)
      triangles.push(left-columns,a-columns,a,left-columns,a,left)
    }
    if(j&&(i+1<columns||wrap))link(a,right-columns,shear)
    if(j>1)link(a,a-2*columns,bend)
    if(i>1||wrap)link(a,i>1?a-2:a+columns-2,bend)
  }
  return {links,triangles}
}

// World-space animated targets. Radius zero means attached. All dynamic
// particles have unit mass. Links contain [indexA,indexB,rest,compliance].
export function createCloth({limits,links=[],gravity=[0,0,-9.81],drag=8,follow=0,airDrag=0,triangles=[]}){
  const n=limits.length,size=3*n
  check(limits,n);check(gravity,3);check([drag,follow],2)
  if(!n||drag<0||follow<0||limits.some(r=>r<0))throw RangeError('cloth settings')
  const radii=Float64Array.from(limits),mass=radii.map(r=>r?1:0)
  const g=Float64Array.from(gravity),data=[]
  for(const link of links){
    check(link,4)
    const [i,j,len,c]=link
    if(!Number.isInteger(i)||!Number.isInteger(j)||i<0||j<0||i>=n||j>=n||i===j||len<0||c<0)
      throw RangeError('cloth link')
    if(mass[i]+mass[j])data.push(i,j,len,c)
  }
  const edges=Float64Array.from(data)
  if(!Number.isFinite(airDrag)||airDrag<0||triangles.length%3||
     triangles.some(i=>!Number.isInteger(i)||i<0||i>=n))throw RangeError('cloth air')
  const faces=Uint32Array.from(triangles),normals=airDrag?new Float64Array(size):null
  const p=new Float64Array(size),prev=p.slice(),vel=p.slice(),last=p.slice(),goal=p.slice()
  let ready=false,oldCaps=new Float64Array(0),caps=oldCaps

  function validate(targets,c){
    check(targets,size)
    if(c.length%7)throw RangeError('cloth capsules')
    check(c,c.length)
    for(let k=6;k<c.length;k+=7)if(c[k]<0)throw RangeError('cloth radius')
    if(c.length!==caps.length){
      oldCaps=Float64Array.from(c)
      caps=oldCaps.slice()
    }
  }
  function reset(targets,c=[]){
    validate(targets,c)
    last.set(targets);p.set(targets);vel.fill(0);oldCaps.set(c);ready=true
    return p
  }
  function step(dt,targets,c=[],wind=[0,0,0]){
    if(!Number.isFinite(dt)||dt<0)throw RangeError('cloth time')
    if(airDrag)check(wind,3)
    if(!ready||dt>.125)return reset(targets,c)
    if(!dt)return p
    validate(targets,c)
    const count=Math.ceil(dt*120),h=dt/count,damp=Math.exp(-drag*h)
    const pull=follow*h*h/(1+follow*h*h)
    for(let s=1;s<=count;s++){
      const t=s/count
      for(let k=0;k<c.length;k++)caps[k]=oldCaps[k]+(c[k]-oldCaps[k])*t
      prev.set(p)
      if(airDrag)airStep(p,vel,normals,faces,wind,airDrag,h)
      for(let k=0;k<size;k++){
        goal[k]=s===count?targets[k]:last[k]+(targets[k]-last[k])*t
        if(!mass[Math.floor(k/3)]){p[k]=goal[k];continue}
        p[k]+=vel[k]*damp*h+g[k%3]*h*h
        p[k]+=(goal[k]-p[k])*pull
      }
      project(p,mass,edges,1/(h*h))
      for(let j=0;j<n;j++){
        const r=radii[j],i=3*j
        if(!r)continue
        for(let k=0;k<caps.length;k+=7)contact(p,i,caps,k)
        // The garment envelope takes priority over conflicting contacts.
        const x=p[i]-goal[i],y=p[i+1]-goal[i+1],z=p[i+2]-goal[i+2]
        const l=x*x+y*y+z*z
        if(l>r*r){
          const a=r/Math.sqrt(l)
          p[i]=goal[i]+x*a;p[i+1]=goal[i+1]+y*a;p[i+2]=goal[i+2]+z*a
        }
        for(let k=i;k<i+3;k++)vel[k]=(p[k]-prev[k])/h
      }
    }
    last.set(targets);oldCaps.set(c)
    return p
  }
  return {step,reset}
}
