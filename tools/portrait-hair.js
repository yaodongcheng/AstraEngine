// Rigid, replaceable coiffures for the offline portrait rig. Head-local cm, Y up.
// Solid hair, translucent fibres and binding use separate depth behaviour.
import {comb,fibreAtlas,scalpGuides} from './portrait-fibres.js'
const tau = Math.PI*2
const mix = (a,b,t) => a+(b-a)*t
const clamp = n => Math.max(0,Math.min(1,n))
const lerp = (a,b,t) => a.map((v,j)=>mix(v,b[j],t))

export const hairStyles = Object.freeze({
  crest:  {tail:'plume', ribbon:0xd8320e, lift:.62, tie:1.04},
  high:   {tail:'cascade', ribbon:0xad2517, lift:1.2, tie:1.32},
  parted: {tail:'pony', ribbon:0xb2a796, lift:1.36, tie:2.2},
  band:   {tail:'tuft', ribbon:0xd6c7ae, shave:true, tie:1.75, band:true},
  tuft:   {tail:'tuft', ribbon:0xcebea6, shave:true, tie:1.62},
  fan:    {tail:'fan', ribbon:0xc5a975, shave:true, tie:3.1},
  short:  {tail:'fold', ribbon:0x243f4a, shave:true, tie:.86}
})
for(const style of Object.values(hairStyles))Object.freeze(style)

export function resolveHair(style) {
  if(style===null)return null
  const spec=typeof style==='string' && Object.hasOwn(hairStyles,style)?hairStyles[style]:style
  if(!spec || !['plume','cascade','pony','tuft','fan','fold'].includes(spec.tail) ||
     !Number.isFinite(spec.tie)||spec.tie<=0||spec.tie>5 ||
     !Number.isInteger(spec.ribbon)||spec.ribbon<0||spec.ribbon>0xffffff ||
     (spec.lift!==undefined && (!Number.isFinite(spec.lift)||spec.lift<0||spec.lift>3)))
    throw RangeError('Invalid hairstyle')
  const {tail,tie,ribbon,lift,band,shave}=spec
  if([band,shave].some(x=>x!==undefined && typeof x!=='boolean'))
    throw RangeError('Invalid hairstyle flags')
  return {tail,tie,ribbon,...(lift===undefined?{}:{lift}),...(band?{band}:{}),...(shave?{shave}:{})}
}

// One side of the hairline, continued around the ear to the nape.
function rootAt(rows, u) {
  const sign=Math.sign(u)||1, q=Math.abs(u)
  const point=i=>rows[0][(36+sign*i)%36]
  if(q<=.5){
    const f=q*16, i=Math.floor(f)
    const p=lerp(point(i),point(i+1),f-i)
    p[0]-=sign*.1*q
    p[1]-=.86*Math.pow(1-2*q,3)+.19*Math.cos(19*q)
    p[2]+=.02-.11*q
    return p
  }
  const t=(q-.5)*Math.PI
  const back=Math.sin(t)
  return [sign*(Math.abs(point(8)[0])+.64*back-.07)*Math.cos(t),
    point(8)[1]-5.48*back,point(8)[2]-8.3*back]
}

// Guide curves converge on a single tie. Recess the front roots for shaved crowns.
export function hairGuide(rows, u, spec) {
  const side=Math.sign(u)||1, q=Math.abs(u), a=u*Math.PI, lift=spec.lift??.25
  const s=Math.sin(a), c=Math.cos(a), front=Math.max(0,c)
  const base=rootAt(rows,u)
  const path=[base,
    [8.36*s,base[1]*.69+3.63+front*lift,-3.17+8.6*c],
    [8.27*s,6.6+4.7*front+Math.min(0,c)*3.05+front*lift,-3.86+7.3*c],
    [6.22*s,10.25+2.09*front+Math.min(0,c)*1.58+lift*.53,-5.35+5.85*c],
    [3.6*s,11.73+.82*front+lift*.42,-6.12+3.87*c],
    [1.56*s,12.3+lift*.38,-6.45+1.77*c],
    [1.12*s,12.95+lift*.35,-6.62+1.2*c]]
  if(q>.5){
    const back=-c
    path[1][2]-=back*1.24
    path[2][2]-=back*2.27
    path[2][1]+=back*1.24
    path[3][2]-=back*.62
    path[3][1]+=back*.75
  }else{
    const spread=1-2*q
    path[1][0]=mix(path[1][0],base[0],.54)
    path[1][2]=mix(path[1][2],base[2]+.41,.69)
    path[1][1]=mix(path[1][1],base[1]+1.45+.38*lift,.68)
    path[2][0]=mix(path[2][0],base[0],.38)
    path[2][1]-=spread*.35
  }
  if(spec.shave && q<.34){
    const cut=clamp((.34-q)/.145)*4.94
    for(let j=0;j<6;j++){
      const step=cut+(6-cut)*j/6, i=Math.floor(step)
      path[j]=lerp(path[i],path[i+1],step-i)
      if(j===0){
        path[j][1]-=1.02
        path[j][2]-=.5
      }
      path[j][1]-=.72*clamp((.34-q)/.1)*(6-j)/6
    }
  }
  // Keep peripheral roots close to skin. Lift the swept forelock off the forehead.
  if(!spec.shave){
    if(spec.tail==='plume'){
      path[0][1]+=front*(.58-.42*Math.cos(12*u)+.2*Math.sin(31*u))
      path[1][1]-=.32*front
      path[2][1]+=.22*front
      for(let j=1;j<=3;j++)path[j][0]+=.39*s
      for(let j=3;j<=6;j++){
        const t=(j-2)/4
        path[j][0]+=1.11*t
        path[j][2]-=2.88*t
        path[j][1]+=.39*t
      }
    }
    path[1][0]+=front*1.22
    path[2][0]+=front*2.08
    path[3][0]+=front*1.29
    if(spec.tail==='pony'){
      path[1][0]+=side*.76*front
      path[2][0]+=side*.9*front
    }
  }
  return path
}

export function createHair(T, rows, style, color=0x211a16, skinGeometry) {
  const spec=resolveHair(style)
  const node=new T.Group()
  node.name='Hairstyle'
  if(!spec)return node
  node.userData.style=typeof style==='string'?style:'custom'
  node.userData.astraHair={version:1,spec,color}
  const V=T.Vector3
  const vec=p=>new V(...p)
  const hair=new T.Color(color), tie=new T.Color(spec.ribbon)
  let seed=1974
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const signed=()=>rnd()*2-1
  function batch(name,roughness) {
    const xyz=[], indices=[], colors=[], uv=[]
    function grid(n,m,vertex,strip=0,length=1){
      const start=xyz.length/3
      for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
        const [p,c,k]=vertex(i/n,j/m,i,j)
        xyz.push(p.x,p.y,p.z)
        colors.push(clamp(c.r*k),clamp(c.g*k),clamp(c.b*k))
        uv.push((strip+.025+.95*j/m)/4,.007+.986*length*i/n)
        if(i&&j){
          const b=start+i*(m+1)+j
          indices.push(b-m-2,b-1,b,b,b-m-1,b-m-2)
        }
      }
    }
    function finish(parent=node){
      if(!indices.length)return
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      g.setIndex(indices)
      g.computeVertexNormals()
      const mat=new T.MeshStandardMaterial({vertexColors:true,roughness,side:T.DoubleSide})
      if(name!=='Hair_tie'){
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        mat.map=fibreAtlas(T)
      }
      if(name==='Hair_fibres'){
        mat.transparent=true
        mat.depthWrite=false
      }
      const mesh=new T.Mesh(g,mat)
      mesh.name=name
      parent.add(mesh)
      return mesh
    }
    return {grid,finish}
  }
  const locks=batch('Hair_volume',.79), binding=batch('Hair_tie',.48)
  const fibres=batch('Hair_fibres',.79)
  // A flattened elliptical cross section transported along a spline. Vary
  // strand brightness across its width so the highlight follows the combing.
  function lock(path,width,thickness,axis,options={}){
    const {color=hair,batch=locks,gain=1,tip=.02,root=.38,steps=14,sides=8,twist=0}=options
    const curve=new T.CatmullRomCurve3(path.map(vec))
    const striations=Array.from({length:sides},()=>.52+.92*rnd())
    let dir=vec(axis),center,wide,deep,r
    batch.grid(steps,sides,(t,v,i,j)=>{
      if(!j){
        center=curve.getPoint(t)
        const tangent=curve.getTangent(t)
        dir.addScaledVector(tangent,-dir.dot(tangent))
        if(dir.lengthSq()<1e-6)dir.crossVectors(tangent,Math.abs(tangent.x)<.9?vec([1,0,0]):vec([0,1,0]))
        dir.normalize()
        wide=dir.clone().applyAxisAngle(tangent,t*twist)
        deep=new V().crossVectors(tangent,wide)
        r=mix(root,1,Math.min(1,t*3.6))*mix(1,tip,Math.pow(t,1.65))
      }
      const p=center.clone().addScaledVector(wide,r*width*Math.cos(v*tau)).addScaledVector(deep,r*thickness*Math.sin(v*tau))
      return [p,color,gain*striations[j%sides]*(.64+.84*Math.sin(t*Math.PI))]
    })
  }

  const curves=scalpGuides(T,u=>hairGuide(rows,u,spec),skinGeometry,spec.shave)
  comb(T,curves,fibres.grid,locks.grid,hair,rnd)

  for(const sign of [-1,1]){
    const x=Math.abs(rows[0][sign>0?8:28][0])
    for(let j=0;j<29;j++){
      const q=j/29, z=-1.93+1.7*q
      lock([[sign*(x-.2),4.6+q,z-2.23],[sign*(x+.32),3.19,z-.87],
        [sign*(x+.16),1.63+.31*signed(),z],[sign*(x+.06-.3*q),.4,z+.25],
        [sign*(x-.28-.29*q),-1.35+.67*signed()+q,z+.66+.26*signed()]],
        .15,.12,[0,0,1],{gain:.38+2.14*rnd(),steps:12,sides:5,tip:.17})
    }
    if(!spec.shave)for(let j=0;j<5;j++){
      const s=rnd()
      lock([[sign*7.37,4.21,-1.6],[sign*(7.87+.17*s),5.14+s,-.28],[sign*(8.28+.62*s),6.89+s,-.56],
        [sign*(7.96+.87*s),8.17+signed(),-1.82]],.128,.106,[1,0,0],{steps:10})
    }
  }
  const plume=spec.tail==='plume'
  const y=12.75+(spec.lift??.25)*.35+(plume?.39:0)
  const z=plume?-9.48:-6.6
  const radius=spec.shave?1.12:plume?1.28:1.47
  function wrap(height,r,thick,mat){
    binding.grid(32,6,(u,v)=>{
      const a=u*tau, b=v*tau, extent=r+thick*Math.cos(b)
      return [vec([extent*Math.sin(a)+(plume?1.11:0),height+thick*Math.sin(b)+.11*Math.sin(a),z+extent*Math.cos(a)]),mat,1]
    })
  }
  const loops=Math.ceil(spec.tie/.32)
  for(let j=0;j<=loops;j++)wrap(y+spec.tie*j/loops,radius+.11*Math.cos(j*tau/loops),.225,tie)
  if(!spec.shave)wrap(y+spec.tie*.49,radius+.22,.084,new T.Color(0xe8ac4b))

  const top=y+spec.tie
  // Gathered ponytails, individual curved tips and loose locks at the temples.
  const long=spec.tail==='cascade'||spec.tail==='pony'
  if(long){
    const sign=spec.tail==='cascade'?1:-1
    for(let j=0;j<44;j++){
      const f=signed(), h=signed(), d=rnd()
      const path=[[f,top-.3,z+h],[sign*(1+f),top+2.45+.85*h,z-2+d],
        [sign*(5+f*1.84),top+1.52+2*h,-10+2.25*d],
        [sign*(7.9+1.6*f),top-2.18+h*2,-10.1+2.8*d],
        [sign*(8.96+1.53*f),top-8.8+1.9*h,-10+2.41*d],
        [sign*(9.4+2*f),top-12-rnd()*4.75,-8.7+3.6*d]]
      lock(path,.32+.63*d,.31+d*.38,[1,0,0],{gain:.51+rnd(),steps:19,twist:f*1.35})
    }
    for(const s of [-1,1])for(let j=0;j<9;j++){
      const q=rnd(),b=spec.tail==='pony'
      const start=b?1.44:4.55
      const end=b?(-1.65+s*1.35):2.3
      lock([[s*start,8.3,4.65],[s*(3.48+q),8.27+.5*q,5.04],[s*(5.25+q),6.5,4.39],
        [s*(5.45+q),3.87,3.5],[s*(5.15+q),end+signed()*1.47,3.83]],
        b?.51:.19,.18,[1,0,0],{steps:16,gain:.7+q})
    }
  }else if(spec.tail==='plume'){
    // Short flyaways follow the curl of each clump and split near the tips.
    for(let i=0;i<41;i++){
      const u=i/20-1, f=signed(), h=rnd()
      const height=4.99-1.68*u*u+f*1.13
      const path=[[1.11+u*.78,top-.48,z+f*.6],[1.48+u*1.46,top+.54,z+f*1.26-.54],
        [1.91+u*3.13,top+height*.51,z+f*2.09-2.13],
        [1.54+u*4.12,top+height*.91,z+f*2.52-3.16],
        [u*4.23-.56,top+height+.22,z+f*2.73-3.04],
        [u*4.36-1.45,top+height-.54+signed()*1.34,z+f*2.48-1.97]]
      if(i%4===1||i%7===0){
        path[4][0]+=1.24
        path[5]=[path[4][0]+.44,top+height+.98,z+f*2.51-3.26]
      }
      if(u>.32&&i%3!==0){
        path[3]=[2.13+u*3.31,top+height*.8,z+f*2.47-3.36]
        path[4]=[2.48+u*3.55,top+height*.45,z+f*2.71-4.17]
        path[5]=[1.41+u*3.65,top-.51+f*.88,z+f*2.33-4.32]
      }
      for(let j=1;j<path.length;j++){
        path[j][0]+=j*.24
        path[j][2]-=j*.26
      }
      lock(path,.54+h*.59,.56+h*.46,[1,0,0],{gain:.38+3.39*rnd(),twist:f*1.73,steps:18})
      for(let j=0;j<4;j++){
        const offset=signed(),dy=signed(),dz=signed()
        const p=path.map(([x,y,z],k)=>[x+offset*k*.19,y+dy*k*.17,z+dz*k*.28])
        lock(p,.05+.1*rnd(),.06,[1,0,0],{gain:.5+rnd()*6,steps:13,sides:3})
      }
    }
  }else{
    const fan=spec.tail==='fan', compact=spec.tail==='fold'
    const length=compact?2.59:fan?3.06:4.12
    for(let i=0;i<43;i++){
      const a=tau*i/43, x=Math.cos(a), b=Math.sin(a), h=rnd()
      const sway=compact?-.76:fan?-.22:-1.18
      const spread=(compact?2.16:fan?3.01:4.17)*(.62+h*.59)
      const tipY=fan?2.4+h:compact?1+h:1.05+2.74*h
      const path=[[x*.87,top-.45,z+.83*b],[x*1.26,top+.65,z+1.2*b],
        [x*spread*.59+sway*.27,top+length*(.59+h*.26),z+b*2.49],
        [x*spread*.93+sway*.66,top+tipY+.47,z+b*spread*.74],
        [x*spread+sway,top+tipY,z+b*spread*.95-.66]]
      lock(path,.35+h*.66,.31+h*.34,[x,0,b],{gain:.56+rnd(),twist:1.21,steps:15,tip:compact?.27:.018})
    }
  }
  if(spec.band){
    const ivory=new T.Color(0xf6ebd1)
    binding.grid(64,5,(t,v)=>{
      const a=t*tau
      return [vec([8.92*Math.sin(a),4.19+v*2.85+.93*Math.cos(a),-3.62+10.03*Math.cos(a)]),ivory,.9]
    })
    const brass=new T.Color(0xc19b56)
    binding.grid(24,6,(t,v)=>{
      const a=(t-.5)*.83
      return [vec([9.09*Math.sin(a),5.67+v*1.74,-3.62+10.15*Math.cos(a)]),brass,.74]
    })
    for(let i=-1;i<=1;i++)binding.grid(24,6,(t,v)=>{
      const a=t*tau, r=.55+.13*Math.cos(v*tau)
      return [vec([i*2.15+r*Math.sin(a),6.54+r*Math.cos(a),6.6-.21*i*i+.16*Math.sin(v*tau)]),brass,1.4]
    })
    for(let j=0;j<2;j++)lock([[0,5,-12],[-6,5.45,-13],[-11,3.5+j*2,-11],[-14,1.8+j*3,-10],[-18,j*3,-8]],
      1.24,.07,[0,1,0],{batch:binding,color:ivory,root:1,tip:.56,twist:1.83})
  }
  locks.finish(fibres.finish())
  binding.finish()
  return node
}

// Export only the mounted component, even while the helmet is hiding it.
export async function exportHair(T,Exporter,rig) {
  const component=rig.hairstyle.current
  if(!component)throw Error('No hair mounted')
  const group=new T.Group()
  group.scale.setScalar(.01)
  group.add(component.clone())
  return new Exporter().parseAsync(group,{binary:true})
}

// Rebuild from the portable recipe for the recipient's scalp. Do not fetch
// buffers, images or URLs referenced by an imported glTF.
export function hairRecipe(buffer) {
  const header=new DataView(buffer)
  if(header.byteLength<20 || header.getUint32(0,true)!==0x46546c67 ||
     header.getUint32(4,true)!==2 || header.getUint32(8,true)!==header.byteLength ||
     header.getUint32(16,true)!==0x4e4f534a)throw Error('Expected glTF 2 binary')
  const size=header.getUint32(12,true)
  if(size>header.byteLength-20 || size>4194304)throw Error('Invalid glTF metadata')
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)))
  const recipe=json.nodes?.find(n=>n.extras?.astraHair)?.extras.astraHair
  if(recipe?.version!==1 || !recipe.spec || !Number.isInteger(recipe.color) ||
    recipe.color<0 || recipe.color>0xffffff)throw Error('Invalid hair metadata')
  return {spec:resolveHair(recipe.spec),color:recipe.color}
}

// The slot owns its meshes and materials. Construct replacements before removing
// the old component so a bad style cannot clear a working rig.
export function hairSlot(parent,build) {
  let current=null
  function set(style,color){
    const next=style===null?null:build(style,color)
    if(next)parent.add(next)
    if(current){
      parent.remove(current)
      current.traverse(m=>{
        m.geometry?.dispose()
        m.material?.map?.dispose()
        m.material?.dispose()
      })
    }
    current=next
  }
  return {set, get current(){return current}}
}
