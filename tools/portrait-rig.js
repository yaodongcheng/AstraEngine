import {createHair,hairSlot} from './portrait-hair.js'
import {portraitSurface} from './portrait-surface.js'

// Optional offline viewer adapter. Coordinates inside the rig are in centimetres, Y up.
const rim = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,
  152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
const tau = 2*Math.PI
const clamp = n => Math.min(1,Math.max(0,n))
const mix = (a,b,t) => a+(b-a)*t

export function dimensions(build,profile) {
  if (!Number.isFinite(build) || Math.abs(build)>1) throw RangeError('Invalid body shape')
  const neck=(profile?6.45:5.1)*(1+.14*build)
  const shoulder=(profile?profile.shoulder+2.75:22)+3.5*build, depth=11+1.7*build
  return {neck, shoulder, depth, collar:neck+.45}
}

// The first 36 vertices run from the nape over the right side to the throat and back.
// A fourth component stores the normalized influence of the head joint.
export function fitCollar(profile,build) {
  if(!profile || profile.vertices.length<36 ||
     profile.vertices.some(p=>p.length!==4 || !p.every(Number.isFinite) || p[3]<0 || p[3]>1) ||
     profile.triangles.some(f=>f.length!==3 || f.some(i=>!Number.isInteger(i)||i<0||i>=profile.vertices.length)))
    throw RangeError('Invalid collar geometry')
  const scale=1+.14*build
  return profile.vertices.map(([x,y,z,w],i)=>{
    const px=x*scale, pz=(z+4)*scale-4
    if(i<36)return [px,y,pz,w]
    // Tuck only the covered part of the source torso into the robe. Preserve
    // all attachment points and taper the transition before the collar.
    const radius=(7.65-1.65*clamp((-y-6)/4))*scale
    const fit=Math.min(1,radius/Math.max(1e-6,Math.hypot(px,pz+3.5)))
    return [px*fit,y,(pz+3.5)*fit-3.5,w]
  })
}

// From face perimeter over the cranium and under the jaw to the neck socket.
// The final two sections are exactly the same ellipses used by the robe.
export function skullRows(points, neck) {
  const rows=[rim.map(i=>points.slice(3*i,3*i+3).map(x=>x*100))]
  const profiles=[
    [7.96,10.4,-8.9,1.5,2.8,-3.9,0],
    [7.95,11.4,-8.7,-4,1.9,-5,-.6],
    [7.58,9.7,-8.3,-9,1.45,-5.6,-1.7],
    [7.1,4.7,-8,-12,1.05,-5.5,-3.7],
    [6.35,-1.4,-7.9,-11.8,1,-4.9,-5.7],
    [neck+.35,-6,-8.4,-9.5,neck-3.65,-4,-7.3],
    [neck,-9.6,-9.6,-3.5-neck,-3.5+neck,-3.5,-9.6],
    [neck,-12,-12,-3.5-neck,-3.5+neck,-3.5,-12]
  ]
  for(const [j,[w,top,bottom,back,front,side,mid]] of profiles.entries()){
    const row=rim.map((_,i)=>{
      const a=tau*i/rim.length, c=Math.cos(a), s=Math.sin(a)
      const dest=[w*s,mix(mid,c>0?top:bottom,Math.abs(c)),mix(side,c>0?back:front,Math.abs(c))]
      return dest.map((x,d)=>mix(rows[0][i][d],x,j===0?.47:j===1?.87:1))
    })
    rows.push(row)
  }
  return rows
}

export function createBust(T, face, options={}) {
  const {build=0, cloth=0x27323f, enamel=0x292c33, trim=0xa62621, hair=0x201815}=options
  const {profile}=options
  const fitted=profile?fitCollar(profile,build):null
  const {neck,shoulder,depth,collar}=dimensions(build,profile)
  const root=new T.Group()
  root.name='Bust'
  root.scale.setScalar(.01)
  const base=new T.Bone(), head=new T.Bone()
  base.name='Spine'
  head.name='Head'
  base.add(head)
  root.add(base)
  const pivot=profile?.pivot??[0,-6,-3.5]
  base.position.fromArray(profile?.base??[0,0,0])
  head.position.fromArray(pivot).sub(base.position)
  const socket=new T.Group()
  head.add(socket)
  socket.position.fromArray(pivot).negate()
  const slots={}
  function group(parent,name) {
    const node=new T.Group()
    parent.add(node)
    node.name=name
    slots[name]=node
    return node
  }
  const hairGroup=group(socket,'Hair'), helmet=group(socket,'Helmet')
  const lapels=group(root,'Lapels')
  const coat=group(root,'Robe'), armor=group(root,'Cuirass')
  const pads=group(root,'Pauldrons'), cape=group(root,'Mantle')
  const materials=new Map()
  function material(color,metalness=0) {
    const id=color+':'+metalness
    if(!materials.has(id)) materials.set(id,new T.MeshStandardMaterial({
      color,metalness,roughness:metalness?.39:.78,side:T.DoubleSide
    }))
    return materials.get(id)
  }
  const gold=material(0xd7a252,.68), dark=material(0x211a18), lacquer=material(enamel,.46)
  const cord=material(trim), fabric=material(cloth), thread=material(0xd4c09e)
  function mesh(parent,geometry,mat) {
    const m=new T.Mesh(geometry,mat)
    parent.add(m)
    return m
  }
  function oval(parent,mat,pos,scale) {
    const m=mesh(parent,new T.SphereGeometry(1,24,16),mat)
    m.position.set(...pos)
    m.scale.set(...scale)
    return m
  }
  function tube(parent,mat,line,radius) {
    const path=new T.CatmullRomCurve3(line.map(p=>new T.Vector3(...p)))
    return mesh(parent,new T.TubeGeometry(path,Math.max(12,line.length*2),radius,7,false),mat)
  }
  function sheet(parent,mat,rows) {
    const geom=new T.BufferGeometry(), indices=[]
    const width=rows[0].length
    for(let y=1;y<rows.length;y++)for(let i=1;i<width;i++){
      const b=y*width+i
      indices.push(b-width-1,b-1,b,b,b-width,b-width-1)
    }
    geom.setIndex(indices)
    geom.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
    geom.computeVertexNormals()
    return mesh(parent,geom,mat)
  }
  function band(parent,mat,profiles,from=-Math.PI,to=Math.PI,steps=48) {
    const rows=profiles.map(([y,w,d,center=-3.5])=>Array.from({length:steps+1},(_,j)=>{
      const a=mix(from,to,j/steps)
      return [w*Math.sin(a),y,center+d*Math.cos(a)]
    }))
    sheet(parent,mat,rows)
    return rows
  }

  const g=face.geometry, src=g.getAttribute('position')
  const {image,tex}=portraitSurface(face)
  const rows=skullRows(Array.from(src.array),neck)
  if(fitted){
    rows.length=7
    rows[6]=fitted.slice(0,36).map(v=>v.slice(0,3))
    rows[5]=rows[4].map((p,i)=>p.map((x,d)=>mix(x,rows[6][i][d],.5)))
  }
  const points=Array.from(src.array,x=>x*100), indices=Array.from(g.index.array)
  const weights=[], joints=[], uv=[]
  const canvas=document.createElement('canvas')
  canvas.width=image.width+80
  canvas.height=Math.max(image.height,456)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0)
  function sample(i){
    return Array.from(ctx.getImageData(tex.getX(i)*image.width,tex.getY(i)*image.height,1,1).data).slice(0,3)
  }
  const skin=[50,101,118,280,330,347,197].map(sample).reduce((a,b)=>a.map((x,k)=>x+b[k]/7),[0,0,0])
  const skinMat=material(new T.Color('rgb('+skin.map(Math.round).join(',')+')').getHex())
  // Blend boundary texels into the skin swatch. Use a second UV island for the skull.
  const w=canvas.width,h=canvas.height
  for(let i=0;i<src.count;i++)uv.push(tex.getX(i)*image.width/w,tex.getY(i)*image.height/h)
  function bind(weight){
    joints.push(0,weight>0?1:0,0,0)
    weights.push(1-weight,weight,0,0)
  }
  for(let i=0;i<src.count;i++)bind(1)
  const columns=rim.length+1, start=src.count
  for(let j=0;j<rows.length;j++){
    for(let i=0;i<columns;i++){
      const k=i%rim.length
      const p=rows[j][k]
      points.push(...p)
      const shade=[1,.91,.76,.68,.64,.63,.67,.76,.54][j]
      const color=sample(rim[k]).map((x,c)=>Math.round(shade*mix(x,skin[c],Math.min(1,j*.48))))
      ctx.fillStyle='rgb('+color.join(',')+')'
      ctx.fillRect(image.width+j*8,i*12,8,12)
      uv.push((image.width+j*8+4)/w,(i*12+6)/Math.max(h,12*columns))
      bind(fitted&&j===6?fitted[k][3]:[1,1,1,1,1,.84,.61,.19,0][j])
      if(i&&j){
        const b=start+j*columns+i
        indices.push(b-columns-1,b-columns,b,b,b-1,b-columns-1)
      }
    }
  }
  // Source collar triangles index the actual final row. No overlapping neck shell.
  const seam=start+(rows.length-1)*columns
  if(fitted){
    for(const [x,y,z,weight] of fitted.slice(36)){
      points.push(x,y,z)
      uv.push((image.width+52)/w,6/h)
      bind(weight)
    }
    for(const triangle of profile.triangles){
      for(const i of triangle)indices.push(seam+i+(i>=36?1:0))
    }
  }
  const geometry=new T.BufferGeometry()
  const attribute=(a,n)=>new T.Float32BufferAttribute(a,n)
  geometry.setAttribute('position',attribute(points,3))
  geometry.setAttribute('uv',attribute(uv,2))
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geometry.setAttribute('skinWeight',attribute(weights,4))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const normal=geometry.getAttribute('normal')
  function weld(ids){
    const avg=new T.Vector3()
    for(const id of ids)avg.add(new T.Vector3().fromBufferAttribute(normal,id))
    avg.normalize()
    for(const id of ids)normal.setXYZ(id,avg.x,avg.y,avg.z)
  }
  rim.forEach((id,i)=>weld(i?[id,start+i]:[id,start,start+rim.length]))
  for(let j=1;j<rows.length;j++)weld([start+j*columns,start+j*columns+rim.length])
  geometry.morphTargetsRelative=true
  geometry.morphAttributes.position=g.morphAttributes.position.map(delta=>{
    const a=Array.from(delta.array,x=>x*100)
    for(let j=0;j<rows.length;j++)for(let i=0;i<columns;i++){
      const id=rim[i%rim.length]
      for(let d=0;d<3;d++)a.push(a[id*3+d]*[1,.66,.28,.08,0,0,0,0,0][j])
    }
    while(a.length<points.length)a.push(0)
    const out=attribute(a,3)
    out.name=delta.name
    return out
  })
  // A blink only overrides the eyelid component of the current expression.
  // Keep cheeks, mouth and eyebrows moving while both lids meet.
  const blinkId=face.morphTargetDictionary.blink
  if(blinkId!==undefined){
    const shapes=geometry.morphAttributes.position
    const close=shapes[blinkId]
    for(let i=0;i<src.count;i++){
      if(!close.getX(i)&&!close.getY(i)&&!close.getZ(i))continue
      for(const shape of shapes)if(shape!==close)shape.setXYZ(i,0,0,0)
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.flipY=false
  map.colorSpace=T.SRGBColorSpace
  // Painted portraits already carry directional light. Retain a diffuse fill.
  const fill=options.painted?.43:.14
  const skull=new T.SkinnedMesh(geometry,new T.MeshStandardMaterial({
    map,color:new T.Color().setRGB(1-fill,1-fill,1-fill),emissiveMap:map,
    emissive:new T.Color().setRGB(fill,fill,fill),roughness:.95,side:T.DoubleSide
  }))
  skull.name='Head_and_neck'
  skull.morphTargetDictionary={...face.morphTargetDictionary}
  root.add(skull)
  root.updateMatrixWorld(true)
  skull.bind(new T.Skeleton([base,head]))
  skull.frustumCulled=false

  const hairstyle=hairSlot(hairGroup,(style,color=hair)=>createHair(T,rows,style,color,geometry))
  hairstyle.set(options.hairStyle===undefined?'crest':options.hairStyle)
  if(options.beard==='pointed'){
    const goatee=group(socket,'Goatee')
    const chin=new T.Vector3().fromBufferAttribute(src,152).multiplyScalar(100)
    const tuft=[0x1a1210,0x2b1c16,0x130e0d,0x39271d].map(c=>material(c))
    for(let i=-36;i<=36;i++){
      const u=i/36, span=Math.abs(u), d=Math.sin(i*831.5), f=Math.cos(i*223.13)
      const length=2.12-1.8*span+.54*d+.15*f
      const line=[
        [2.36*u+.2*f,chin.y+1.77+.63*d,chin.z+.75-1.34*span],
        [1.98*u+.16*f,chin.y+.73+.42*span+.32*d,chin.z+.83+.32*f-.99*span],
        [u*1.28+.1*f,chin.y-.29+span*.35,chin.z+.69+.34*f-.41*span],
        [u*.71+.17*d,chin.y-length,chin.z+2.46+.32*f-.6*span]
      ]
      const geom=new T.TubeGeometry(new T.CatmullRomCurve3(line.map(p=>new T.Vector3(...p))),10,.13,5,false)
      const pos=geom.attributes.position
      for(let j=0;j<pos.count;j++){
        const t=geom.attributes.uv.getX(j)
        const p=new T.Vector3().fromBufferAttribute(pos,j)
        p.lerp(geom.parameters.path.getPointAt(t),.99*Math.pow(t,2.1)+.95*Math.max(0,1-4*t))
        pos.setXYZ(j,p.x,p.y,p.z)
      }
      geom.computeVertexNormals()
      mesh(goatee,geom,tuft[(i+36)%tuft.length])
    }
  }
  for(const s of [-1,1]){
    const x=rows[0][s>0?8:28][0]
    oval(socket,skinMat,[x,-.1,-3],[1.18,2.65,1.14]).rotation.z=-s*.29
    const innerEar=material(new T.Color(skinMat.color).multiplyScalar(.43).getHex())
    oval(socket,innerEar,[x+s*.62,.22,-2.36],[.45,1.54,.42]).rotation.z=-s*.32
    tube(socket,skinMat,[[x,.3,-1.9],[x+s*.72,1.99,-2.27],[x+s*1.28,1.43,-2.46],[x+s*1.19,.45,-2.47],[x+s*.45,-1.9,-2.68]],.23)
    tube(socket,skinMat,[[x+s*.26,-.86,-1.88],[x+s*.7,.21,-1.97],[x+s*.43,.84,-2.04]],.14)
  }

  // Under-robe remains present in all loadouts.
  band(coat,fabric,[[-10.7,collar,collar],[-12,collar+2,collar+1],
    [-13.4,collar+3.7,collar+1.7]])
  // Keep a narrower covered torso under the cuirass so no sleeves pierce its plates.
  const lining=group(root,'Lining')
  for(const [layer,width] of [[lapels,shoulder],[lining,shoulder*.81]]){
    band(layer,fabric,[[-13.4,collar+3.7,collar+1.7],
      [-14.6,width*.78,depth*.86],[-17,width,depth],[-22,width*1.05,depth*1.05],
      [-35,width*.94,depth*1.12],[-35.2,.01,.01]])
  }
  band(coat,options.highCollar?material(0x30202f):thread,[[-10.62,neck-1.03,neck-1.03],[-10.33,collar+.03,collar+.03],
    [-11.15,collar+1.24,collar+1.05]])
  for(const s of [-1,1]){
    const line=[[s*collar,-10.75,-3.5],[s*(collar-.5),-13,depth*.8-3.5],
      [s*3.1,-16.55,depth-3.4],[0,-20.25,depth-2.7]]
    if(s===1)line.push([-6,-28,depth-2.35],[-11,-35,depth-3.18])
    const front=line.map(([x,y,z])=>[x,y,z+(s===1?.68:.24)])
    const edge=front.map(([x,y,z])=>[x+s*3,y+.28,z-.64])
    sheet(lapels,dark,[front,edge])
    tube(lapels,thread,front,.19)
    tube(lapels,gold,edge,.125)
  }
  const breast=band(armor,lacquer,[[-12.7,collar+4.82,collar+2.68],
    [-15.5,shoulder*.8,depth+.98],[-19,shoulder*.91,depth+1.95],[-22,shoulder*.93,depth+2]])
  tube(armor,gold,options.highCollar?breast[0].slice(19,30):breast[0],.23)
  for(let j=0;j<6;j++){
    const y=-21.4-j*2.33
    const r=band(armor,lacquer,[[y,shoulder*.95,depth+2],[y-2.45,shoulder*.97,depth+2.55]])
    tube(armor,j%3===0?gold:dark,r[1],.15)
    for(let i=16;i<=32;i+=2){
      const [x,yy,z]=r[1][i]
      oval(armor,gold,[x,yy+.68,z],[.24,.24,.24])
    }
  }
  for(const s of [-1,1]){
    const line=[[s*7,-13,-2],[s*9,-14.6,4],[s*10,-16.5,depth-2.3],[s*9.5,-20.7,depth-2.4]]
    tube(armor,cord,line,.54)
    oval(armor,gold,line[3],[1,.97,.4])
    for(let j=0;j<5;j++){
      const y=-13.8-j*2.25
      const w=shoulder+1+j*.96
      const r=band(pads,lacquer,[[y,w-2.5,depth+2.6],[y-2.8,w+.65,depth+4.15],
        [y-3.08,w+.65,depth+4.15]],s*.68,s*2.58,24)
      tube(pads,gold,r[1],.2)
      tube(pads,dark,r[2],.17)
      for(const i of [2,5,17,21]){
        tube(pads,cord,[r[0][i],r[1][i]],.25)
        oval(pads,gold,r[1][i],[.37,.37,.37])
      }
    }
  }
  // Open the standing collar behind the jaw and fold its tips towards the chest.
  const collarRows=options.highCollar?[
    [-1.85,collar+6.28,collar+5.4,1.24],[-5.35,collar+3.59,collar+4.21,1.13],
    [-8.9,collar+2.51,collar+3.82,.87],[-12.6,collar+2.86,collar+5.66,.68]
  ]:[[-6,collar+5,collar+5,1.58],[-12,collar+4.2,collar+3.7,1.58]]
  const mantle=[...collarRows,[options.highCollar?-13.18:-14.5,shoulder+2.1,depth+5,options.highCollar?.94:1.58],
    [-19,shoulder+6,depth+6,1.58],[-35.5,shoulder+10,depth+9,1.58]]
    .map(([y,w,d,opening],j)=>Array.from({length:49},(_,i)=>{
      const a=mix(opening,tau-opening,i/48)
      const fold=options.highCollar?.23*Math.cos(a*13+j*.63):0
      return [(w+fold)*Math.sin(a),y+(options.highCollar&&j===0?1.14*Math.cos(a):0),
        -3.5+(d+fold)*Math.cos(a)]
    }))
  sheet(cape,cord,mantle)
  for(const i of [0,48])tube(cape,gold,mantle.map(row=>row[i]),.27)
  tube(cape,gold,mantle[0],.18)

  // Rigid helmet and visor. The helmet replaces the hair silhouette.
  const dome=band(helmet,lacquer,[[4.55,10,11],[6.5,9.8,10.6],[10,8.25,8.65],
    [12.5,5.75,6.3],[13.6,2.25,3],[13.9,.05,.06]])
  for(let j=0;j<48;j+=4)tube(helmet,dark,dome.slice(0,5).map(row=>row[j]),.18)
  const brim=band(helmet,lacquer,[[5.48,9.9,10.86],[4.6,10.05,12.8],[4.3,10.16,13]],-1.52,1.52)
  tube(helmet,gold,brim[2],.16)
  for(let j=0;j<4;j++){
    const w=10+j*.85,y=4.9-j*2.55
    const row=band(helmet,lacquer,[[y,w,11+j],[y-2.67,w+1.25,12.5+j]],1.23,tau-1.23)
    tube(helmet,j===3?gold:cord,row[1],.21)
  }
  if(options.crest==='discs'){
    for(let j=0;j<2;j++)for(let i=-1;i<=1;i++){
      const p=[i*2.07,6.8+j*2,7.14-j*.9]
      oval(helmet,gold,p,[1.02,1,.45])
      oval(helmet,dark,[p[0],p[1],p[2]+.43],[.3,.3,.14])
    }
  }else{
    oval(helmet,gold,[0,8,6.85],[2.74,2.83,.76])
    for(const s of [-1,1]){
      const v=oval(helmet,gold,[s*9.8,10.95,-1.55],[2,7,.55])
      v.rotation.z=-s*.88
    }
  }

  function equip(parts) {
    for(const slot of ['Helmet','Cuirass','Pauldrons','Mantle']) slots[slot].visible=parts.includes(slot)
    hairGroup.visible=!helmet.visible
    lapels.visible=!armor.visible
    lining.visible=armor.visible
  }
  function pose(yaw,pitch,weights) {
    head.rotation.set(pitch,yaw,options.roll??0,'YXZ')
    const influence=skull.morphTargetInfluences
    const blink=clamp(weights.blink??0)
    for(const [name,id] of Object.entries(skull.morphTargetDictionary)){
      influence[id]=name==='blink'?blink:clamp(weights[name]??0)
    }
  }
  equip([])
  return {root,skull,slots,equip,pose,rim,start,seam,hairstyle}
}

// One time base for the viewer, deterministic for frame-by-frame review.
export function facialMotion() {
  const names=['happy','surprised','angry','sad']
  const weights={happy:0,surprised:0,angry:0,sad:0,blink:0}
  let time=0
  return function step(dt,selection,amount=1,blink=true) {
    if(!Number.isFinite(dt)||dt<0||!Number.isFinite(amount))throw RangeError('Invalid motion step')
    time+=dt
    const chosen=selection==='cycle'?names[Math.floor(time/3)%names.length]:selection
    const phase=time%3
    const envelope=selection==='cycle'?clamp(phase/.64)*clamp((3-phase)/.8):1
    const gain=1-Math.exp(-dt*8)
    for(const name of names){
      const target=name===chosen?clamp(amount)*envelope:0
      weights[name]+=(target-weights[name])*gain
    }
    const t=(time+1.48)%3.73
    weights.blink=blink?clamp(Math.min(t/.077,(.21-t)/.133)):0
    return weights
  }
}

// Export a standalone clip, independent of the viewer's render rate.
export async function exportBust(T,Exporter,rig) {
  const scene=new T.Scene()
  const group=rig.root.clone(false)
  group.children=rig.root.children.filter(m=>m!==rig.skull)
  // Keep the skinned mesh at scene root. Scale lives on the joint hierarchy.
  scene.children.push(group,rig.skull)
  const time=[], values=[], rotations=[], sample=facialMotion()
  const rest=rig.root.getObjectByName('Head').rotation
  const sweep=Math.abs(rest.y)>.2?.068:.28
  const q=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ')
  const keys=Object.entries(rig.skull.morphTargetDictionary)
  for(let i=0;i<=360;i++){
    const t=i/30, frame=sample(i===0?0:1/30,'cycle',.9)
    time.push(t)
    const weights=rig.skull.morphTargetInfluences.map(()=>0)
    for(const [name,k] of keys)weights[k]=(frame[name]??0)*clamp(12-t>0?(12-t)*6:0)
    values.push(...weights)
    angles.set(rest.x+.04*Math.sin(t*tau/3),rest.y+sweep*Math.sin(t*tau/6),rest.z,'YXZ')
    rotations.push(...q.setFromEuler(angles).toArray())
  }
  const clip=new T.AnimationClip('Expression_cycle',12,[
    new T.NumberKeyframeTrack('Head_and_neck.morphTargetInfluences',time,values),
    new T.QuaternionKeyframeTrack('Head.quaternion',time,rotations)
  ])
  return new Exporter().parseAsync(scene,{binary:true,onlyVisible:true,animations:[clip]})
}
