// Reconstruct one surveyed crossing in each direction. Before R36 the
// browser recorded root height only. Interpolate that centre line along
// the doorway and treat it as constant across the width of this lane.
const {archived,stats}=require('./motion-stride.cjs')
const {source,newer}=require('./motion-weight.cjs')
const {humanoid}=require('../kyoto-actor/humanoid.js'),anim=require('@astra/engine/animation')
const h=humanoid(),{abs,hypot,min,max,sin,cos}=Math,mm=x=>Math.round(x*1e6)/1e3
function measure(frames,factory){
 const rig=factory(anim,h),a={},rows=[]
 const lane=frames.slice(),raw=[]
 for(const f of frames)if(f.terrain)for(let i=0;i<f.terrain.length;i+=3)raw.push({x:f.terrain[i],y:f.terrain[i+1],z:f.terrain[i+2]})
 lane.sort((a,b)=>a.y-b.y)
 function ground(x,y){
  if(raw.length){
   let dist=Infinity,v
   for(const p of raw){
    const d=(x-p.x)**2+(y-p.y)**2
    if(d<dist){dist=d;v=p.z}
   }
   return v
  }
  let hi=lane.length-1,lo=0
  if(y<lane[0].y)return lane[0].z
  if(y>lane[hi].y)return lane[hi].z
  while(hi-lo>1){
   const j=(hi+lo)>>1
   if(y>lane[j].y)lo=j
   else hi=j
  }
  const b=lane[lo],e=lane[hi],t=(y-b.y)/(e.y-b.y||1)
  return b.z+(e.z-b.z)*t
 }
 let last
 for(const f of frames){
  Object.assign(a,f,f.inputs,{id:+f.uid.slice(1),strength:f.m,turnRate:f.rate,lod:0,handTool:f.tool})
  rig.contacts(a,ground)
  const skin=rig.sample(a,f.t)
  function at(bone,x,y,z){
   const k=16*h.index[bone]
   const [ax,ay,az]=[0,1,2].map(i=>skin[k+12+i]+skin[k+i]*x+skin[k+4+i]*y+skin[k+8+i]*z)
   const c=cos(a.angle),d=sin(a.angle)
   return [a.x+a.width*(d*ax+c*ay),a.y+a.width*(-c*ax+d*ay),a.z+a.height*az]
  }
  const hip=at('pelvis',0,0,.887)[2],feet=[],floor=[],gaps=[]
  for(const s of [-1,1]){
   const z=[]
   for(const v of [-.066,.045,.105,.148]){
    const [x,y,u]=at(s<0?'foot_l':'foot_r',s*.103,v,0)
    z.push(u-ground(x,y))
    if(v===.105)feet.push(u)
   }
   gaps.push(min(...z))
   floor.push(a.z+(s<0?a.contactL:a.contactR)*a.height)
  }
  const row={f:f.frame,z:a.z,hip,feet,floor,gaps,dt:last?f.t-last.t:0,t:f.t}
  if(last){row.rise=abs(hip-last.hip);row.step=max(...feet.map((x,k)=>abs(x-last.feet[k])))}
  rows.push(row)
  last=row
 }
 const pairs=rows.slice(1),stat=pick=>stats(pairs.map(r=>mm(pick(r))))
 const peak=pick=>pairs.reduce((a,b)=>pick(a)>pick(b)?a:b)
 const under=r=>max(0,-min(...r.gaps)),above=r=>max(0,min(...r.gaps))
 return {rows,hip:stat(r=>r.rise),foot:stat(r=>r.step),penetration:stat(under),gap:stat(above),peaks:[peak(r=>r.rise).f,peak(r=>r.step).f,peak(under).f,peak(above).f]}
}
function run(path='r34/rack'){
 const rows=source(path).filter(f=>f.focus)
 const recorded=[]
 let prev
 for(const f of rows){
  const hip=f.z+f.pelvis[2]*f.height
  if(prev&&prev.frame===f.frame-1&&f.contacted&&prev.contacted&&f.visible&&prev.visible)
   recorded.push({frame:f.frame,activity:f.activity,dh:abs(hip-prev.hip),step:max(...f.feet.map((p,k)=>abs(p[2]-prev.feet[k][2])))})
  prev={...f,hip}
 }
 console.log('Recorded world Z, consecutive visible frames')
 for(const k of ['dh','step'])console.log(k,stats(recorded.map(f=>mm(f[k]))),recorded.sort((a,b)=>b[k]-a[k])[0].frame)
 console.log(rows.some(r=>r.terrain)?'Nearest R36 terrain probe':'R34 centreline interpolation')
 for(const [start,end] of [[1660,1818],[2190,2368]]){
  const crossing=rows.filter(f=>f.frame>=start&&f.frame<=end)
  const prev=rows.some(r=>r.terrain)?(anim,h)=>{const r=archived('r36')(anim,h);r.enableStride(true);return r}:archived('r34')
  const A=measure(crossing,prev),B=measure(crossing,newer)
  for(const k of ['hip','foot','penetration','gap','peaks'])console.log(k,A[k],B[k])
  if(process.argv.includes('--trace'))for(const [j,b] of B.rows.entries())if(j%3===0||b.step>.08||b.rise>.04||min(...b.gaps)<-.05)
   console.log(b.f,...[b.z,A.rows[j].hip,b.hip,...b.feet,...b.gaps].map(mm))
 }
}
module.exports={measure}
if(require.main===module)run(process.argv.slice(2).find(x=>!x.startsWith('--')))
