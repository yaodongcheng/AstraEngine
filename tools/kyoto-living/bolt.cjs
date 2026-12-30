// Only the independent candidate HTML gets these hooks. Reuse the existing
// actor draw path for the mirror, depth and lit passes. No change to the
// city, soil or shadow shaders, the original roll meshes, or the camera.
function inject(change,before,source){
 source('bolt.cjs')
 before('async function livingRenderer(input,anim){',source('bolt.js'))
 before(" const goods=['cart','stock'].map(kind=>{",` const unroll=silkRoll(),silkParts=[]
 let silkSites
 function silkPanel(lod){
  if(!silkParts[lod]){
   const panel=unroll.mesh(lod)
   silkParts[lod]=mesh(panel.v,18,[panel.i],'desk-silk-'+lod)[0]
  }
  return silkParts[lod]
 }`)
 change('  if(!stat.submitted','  if(!stat.silkPanels&&!stat.submitted')
 before('  for(const person of sim.vehicles){',`  stat.silkPanels=0
  stat.silkDesk=null
  silkSites??=paramsK.has('plainBolt')?[]:sim.shops.filter(b=>b.worksite?.kind==='silk'&&(b.set===28||b.production?.model==='silk')).map(b=>({b}))
  for(const r of silkSites){
   const b=r.b,station=b.owner?.station
   let state
   if(station?.kind==='silk'){
    state=unroll.sample(station.elapsed,station.duration)
    r.frame=state;r.at=sim.clock
   }else if(r.frame){
    // Interrupted by a visitor, closing time or fire. The loose end
    // settles in the same simulation clock, including pause and restore.
    const t=(sim.clock-r.at)/.52
    if(t<0||t>=1){r.frame=null;continue}
    state={...r.frame,length:r.frame.length-(r.frame.length+.108)*t*t*(3-2*t)}
   }
   if(!state||state.length<=-.089)continue
   const s=b.s,reverse=b.set===1&&b.production?.dir===-1
   let {top,yaw}=b.worksite
   if(reverse){
    // The shelf still faces the street when the owner works from the
    // other end. Recenter the asymmetric strip [-.156,.186] before
    // rotating it so its edge falls down the same side of the stack.
    top=[top[0]+.03*s*cos(yaw),top[1]+.03*s*sin(yaw),top[2]]
    yaw+=Math.PI
   }
   const x=top[0]+.09*s*sin(yaw),y=top[1]-.09*s*cos(yaw),z=top[2]-.15*s
   const d=hypot(x-eye[0],y-eye[1],z-eye[2])
   if(d>64)continue
   const seen=visible(fr,{center:[x,y,z],radius:.35*s}),casts=d<28
   const wet=single?seen:mirrorTest(x,y,z,.34*s,.24*s)
   if(!seen&&!casts&&!wet)continue
   const l=input.native||d<5?0:d<14?1:2,idx=take()
   unroll.write(data,at(idx),top,yaw,s,state)
   if(b.production){
    const dye=b.set===1?[[1.4,.635,.66],[1.46,.97,.61],[1.03,.76,1.14]]:
     b.set===56?[[.84,.81,1.21],[.66,.61,1.19],[1.15,.84,1.25]]:
     [[.92,1.09,.74],[.72,.98,1.08],[.74,.93,.8]]
    data.set([...dye[b.i%3],-1],at(idx)+16)
   }
   const panel=silkPanel(l)
   if(seen)panel.main.push(idx)
   if(casts)panel.casters.push(idx)
   if(wet)panel.water.push(idx)
   stat.silkPanels++
   stat.silkDesk={id:b.id,elapsed:station?.elapsed??null,length:state.length,press:state.press,lod:l,seen,casts,wet}
  }`)
}
module.exports={inject}
