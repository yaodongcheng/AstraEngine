// Offline garment panel compiler. Z up, metres. Surface entries supply
// explicit source coordinates and the two joints that share each seam.
const assert=require('node:assert/strict')
const add=(a,b)=>a.map((v,j)=>v+b[j])
const sub=(a,b)=>a.map((v,j)=>v-b[j])
const mul=(a,t)=>a.map(v=>v*t)
const norm=a=>mul(a,1/(Math.hypot(...a)||1))
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const blend=(x,y,t)=>x+(y-x)*t
function curve(sections,t){
 const n=sections.length-1,k=Math.min(1,Math.max(0,t))*n,i=Math.min(n-1,Math.floor(k)),f=k-i
 const a=sections[Math.max(0,i-1)],b=sections[i],c=sections[i+1],d=sections[Math.min(n,i+2)]
 return a.map((x,j)=>b[j]+.5*f*(c[j]-x+f*(2*x-5*b[j]+4*c[j]-d[j]+f*(3*(b[j]-c[j])+d[j]-x))))
}
function compile(build,width,height){
 const vertices=[],indices=[],pieces=[]
 function surface(name,m,n,material,sample){
  const base=vertices.length/12,first=indices.length
  function point(u,t){return sample(Math.min(1,Math.max(0,u)),Math.min(1,Math.max(0,t)))[0]}
  for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
   const u=i/m,t=j/n,e=.00015
   const [p,uv,bind]=sample(u,t)
   const normal=norm(cross(sub(point(u+e,t),point(u-e,t)),sub(point(u,t+e),point(u,t-e))))
   const [x,y]=material===0?[uv[0]/width,uv[1]/height]:uv
   assert(x>=0&&x<=1&&y>=0&&y<=1&&bind[2]>=0&&bind[2]<=1,name)
   vertices.push(...p,...normal,x,y,material,...bind)
   if(i*j){
    const q=base+(m+1)*j+i
    indices.push(q-m-2,q-m-1,q,q,q-1,q-m-2)
   }
  }
  pieces.push({name,material,base,count:vertices.length/12-base,first,triangles:(indices.length-first)/3})
 }
 function cord(name,path,sides,material,bind){
  const axis=norm(sub(path.at(-1).slice(0,3),path[0].slice(0,3)))
  const guide=Math.abs(axis[1])>.82?[1,0,0]:[0,1,0]
  surface(name,sides,(path.length-1)*4,material,(u,t)=>{
   const p=curve(path,t),along=norm(sub(curve(path,t+.002).slice(0,3),curve(path,t-.002).slice(0,3)))
   const x=norm(cross(guide,along)),y=cross(x,along)
   const q=u*Math.PI*2
   return [add(p.slice(0,3),add(mul(x,p[3]*Math.cos(q)),mul(y,p[3]*Math.sin(q)))),[u,t],bind]
  })
 }
 build({surface,curve,cord,blend})
 assert(vertices.every(Number.isFinite)&&indices.every(i=>i>=0&&i<vertices.length/12))
 return {v:Buffer.from(new Float32Array(vertices).buffer),i:Buffer.from(new Uint32Array(indices).buffer),pieces}
}
module.exports={compile,curve}
