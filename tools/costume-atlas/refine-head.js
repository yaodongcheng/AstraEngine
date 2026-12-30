// An optional portrait-specific projection onto the cranial surface. Input
// landmarks and swatches are in pixels in the original source, not the crop.
export function refineHead(T,head,fit){
 const {skull,rim,start}=head
 const g=skull.geometry,p=g.attributes.position,uv=g.attributes.uv
 const surface=skull.material.map.image
 const {width:w,height:h}=surface
 const ctx=surface.getContext('2d',{willReadFrequently:true})
 const samples=[]
 for(const [a,b,x,y] of fit.cheeks){
  const data=ctx.getImageData(a,b,x-a,y-b).data
  for(let i=0;i<data.length;i+=4)samples.push([data[i],data[i+1],data[i+2]])
 }
 const average=[0,1,2].map(k=>samples.reduce((sum,s)=>sum+s[k],0)/samples.length)
 let seed=1729
 const island=ctx.createImageData(80,h)
 for(let i=0;i<island.data.length;i+=4){
  seed=Math.imul(seed,1664525)+1013904223>>>0
  const value=samples[seed%samples.length]
  for(let j=0;j<3;j++)island.data[i+j]=average[j]*.62+value[j]*.38
  island.data[i+3]=255
 }
 ctx.putImageData(island,w-80,0)
 skull.material.map.needsUpdate=true
 const c=new T.BufferAttribute(new Float32Array(p.count*3).fill(1),3)
 const v=i=>new T.Vector3().fromBufferAttribute(p,i)
 const [hairR,hairG,hairB]=fit.hair
 const cols=rim.length+1
 for(let i=0;i<cols;i++){
  const k=Math.min(i,rim.length-i),left=i>rim.length/2,sign=left?1:-1
  const edge=rim[i%rim.length]
  const shift=fit.templeInset[k]
  const u=uv.getX(edge)+sign*shift/w,t=uv.getY(edge)
  uv.setXY(edge,u,t)
  uv.setXY(start+i,(w-77)/w,(8+(h-16)*i/36)/h)
  const seamLight=k>6&&k<11?.64:.78
  c.setXYZ(start+i,seamLight,seamLight,seamLight)
  for(let j=1;j<9;j++){
   const b=start+i+cols*j
   uv.setXY(b,(w-77+8*j)/w,(8+(h-16)*i/36)/h)
   if(k<=6&&j<=3){
    // Hair can part between guide strips. Keep the underlying scalp in shadow.
    c.setXYZ(b,hairR,hairG,hairB)
   }
   if(k>=7||j>=4){
    const shade=([1,.7,.58,.56,.56,.58,.61,.67,.48])[j]
    c.setXYZ(b,shade,shade,shade)
   }
  }
 }
 g.setAttribute('color',c)
 skull.material.vertexColors=true
 skull.material.needsUpdate=true
 const socket=head.slots.Hair.parent
 // The stock four ear primitives on each side are rigid children of the socket.
 for(const child of socket.children)if(child.isMesh)child.visible=false
 for(const s of [-1,1]){
  const [x0,y0,x1,y1]=fit.ears[+(s>0)]
  const root=v(rim[s===1?8:28])
  const positions=[],tex=[],index=[]
  // Cross sections at helix, antihelix, concha and tragus, in centimetres.
  const outer=[[.12,2.44],[.78,2.55],[1.19,2.14],[1.36,1.31],[1.24,.35],
   [.96,-.76],[.83,-1.59],[.45,-2.42],[.06,-2.57],[-.29,-2.27],[-.45,-1.56],
   [-.6,-.58],[-.6,-.04],[-.68,.59],[-.65,1.42],[-.4,2.05]]
  const rings=[[.01,.05],[.33,.12],[.54,.57],[.68,.35],[.86,.82],[1,.52],[.87,.13],[.05,-.38]]
  for(const [j,[scale,depth]] of rings.entries())for(const [i,[a,b]] of outer.entries()){
   const x=a*scale,y=b*scale,z=depth+.16*Math.max(0,y)
   const attachment=j>=6||i>=10&&i<=13
   const dx=x*.47+z+.48-(attachment?.65:0)-.13*Math.max(0,-y)
   positions.push(root.x+s*dx,root.y+y-.22,root.z-x*1.46+.58*z-.03)
   tex.push((x0+(x1-x0)*(.5+s*(x-.35)*.346))/w,(y0+(y1-y0)*(.5-y*.17))/h)
   if(j){
    const q=j*16+i,r=j*16+(i+1)%16
    index.push(q-16,q,r,r,r-16,q-16)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(s>0?index:index.reverse())
  geo.computeVertexNormals()
  const ear=new T.Mesh(geo,new T.MeshStandardMaterial({map:skull.material.map,roughness:.9,side:T.DoubleSide}))
  ear.name=s<0?'Left_ear':'Right_ear'
  socket.add(ear)
 }
}

// Preserve the varied fibre tint in a single vertex-colour batch. These rigid
// strands have the same parent, topology format, sidedness and roughness.
export function batchBeard(T,head,merge){
 const beard=head.slots.Goatee
 if(!beard)return
 const strands=beard.children.map(strand=>{
  strand.updateMatrix()
  const g=strand.geometry.clone().applyMatrix4(strand.matrix)
  const a=new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
  for(let i=0;i<a.count;i++)a.setXYZ(i,...strand.material.color.toArray())
  g.setAttribute('color',a)
  return g
 })
 const material=beard.children[0].material.clone()
 material.color.setScalar(1)
 material.vertexColors=true
 const geometry=merge(strands,false)
 if(!geometry)throw Error('Beard geometry formats differ')
 const batch=new T.Mesh(geometry,material)
 batch.name='Chin_fibres'
 beard.clear().add(batch)
}
