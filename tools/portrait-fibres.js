// Each column is a strip in the same root-to-tip direction. Alpha gradients
// survive a standard glTF round trip without a custom shader or draw sorting.
let atlas
export function fibreAtlas(T) {
  // Reuse immutable pixels, but keep texture lifetimes per component.
  atlas??=drawAtlas()
  const map=new T.CanvasTexture(atlas)
  map.flipY=false
  map.anisotropy=4
  return map
}

function drawAtlas() {
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=512
  const ctx=canvas.getContext('2d')
  let seed=471
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let strip=0;strip<4;strip++){
    ctx.save()
    ctx.translate(strip*256,0)
    ctx.beginPath()
    ctx.rect(0,0,256,512)
    ctx.clip()
    if(strip<3){
      const shade=ctx.createLinearGradient(0,0,0,512)
      shade.addColorStop(0,'#816f6000')
      shade.addColorStop(.08,'#816f6020')
      shade.addColorStop(.16,'#816f60c0')
      shade.addColorStop(.25,'#816f60')
      shade.addColorStop(.77,'#816f60')
      shade.addColorStop(1,strip===2?'#816f6000':'#766457')
      ctx.fillStyle=strip===0?'#666':shade
      ctx.fillRect(0,0,256,512)
    }
    const count=[460,286,133,38][strip]
    for(let i=0;i<count;i++){
      const x=270*rnd()-7, bend=18*(rnd()-.5)
      const start=strip===0?-8:strip===1?8+110*rnd():rnd()*135
      const end=strip<2?520:512-97*rnd()
      const value=.18+.82*rnd()**2
      const grey=k=>'rgb('+[1,.98,.93].map(c=>Math.round(255*c*value*k)).join(',')+')'
      const grad=ctx.createLinearGradient(0,start,0,end)
      grad.addColorStop(0,strip===0?grey(.53):'rgba(130,98,75,0)')
      grad.addColorStop(.12,grey(.61))
      grad.addColorStop(.18,grey(.74))
      grad.addColorStop(.32+.11*rnd(),grey(1.3))
      grad.addColorStop(.68,grey(.78))
      grad.addColorStop(1,strip<2?grey(.57):'rgba(50,41,39,0)')
      ctx.strokeStyle=grad
      ctx.lineWidth=(strip===1?2.7:1.25)+2.5*rnd()
      ctx.beginPath()
      ctx.moveTo(x,start)
      ctx.bezierCurveTo(x+bend,start+112,x-bend*.73,end-155,x+8*rnd(),end)
      ctx.stroke()
    }
    ctx.restore()
  }
  return canvas
}

// Project the first two rows onto the recipient's actual rest-pose skin.
// A plain Mesh avoids applying the head animation twice. No face UV is changed.
export function scalpGuides(T,guide,geometry,shave=false) {
  const cast=new T.Raycaster(), origin=new T.Vector3(0,2,-3.6)
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
  // Bind only positions and indices. Facial morphs are intentionally absent
  // from the bind pose and evaluating them on every ray is expensive.
  const surface=new T.BufferGeometry()
  if(geometry){
    surface.setAttribute('position',geometry.attributes.position)
    surface.setIndex(geometry.index)
  }
  const skin=geometry?new T.Mesh(surface,mat):null
  function project(p,gap){
    const dir=p.clone().sub(origin).normalize()
    if(skin){
      cast.set(origin,dir)
      const hit=cast.intersectObject(skin,false)[0]
      if(hit)p.copy(hit.point)
    }
    return p.addScaledVector(dir,gap)
  }
  const curves=[]
  for(let j=0;j<=160;j++){
    const u=j/80-1, q=Math.abs(u), sign=Math.sign(u)
    const path=guide(u).map(p=>new T.Vector3(...p))
    const base=path[0]
    const temple=Math.exp(-(((q-.35)/.145)**2))
    const front=Math.max(0,Math.cos(Math.PI*u))
    const cut=shave?Math.max(0,Math.min(1,(.36-q)*9)):0
    base.y+=front*(.26+.14*Math.sin(22*u)+.1*Math.sin(57*u)+.35*Math.cos(12*u))
    base.z+=temple*.9
    const fine=base.clone()
    fine.y-=(.81+.14*Math.sin(92*u))*(1-cut)
    fine.x-=front*(.35+.25*Math.sin(15*u))+sign*temple*.16
    fine.z+=.83*front+temple*1.02+cut
    project(fine,.072)
    project(base,.18)
    path[1].x-=front*.64*(1-cut)
    path[1].z-=(.97*front+temple*1.86)*(1-cut)
    path[1].y+=front*.46*(1-cut)
    path[2].z-=(temple*2.68+.56*front)*(1-cut)
    path[2].x-=front*.21*(1-cut)
    path[2].y-=front*.28*(1-cut)
    if(!shave){
      const split=Math.tanh(14*(u+.061))
      path[1].x+=front*(.1+.49*split)
      path[2].x+=front*(.09+.68*split)
      path[3].x+=front*(.86+.41*split)
      path[2].y+=front*.34
      path[3].y+=front*.84
      path[1].z-=front*.12
      for(let k=1;k<=3;k++){
        path[k].lerp(path[k-1].clone().lerp(path[k+1],.5),.28)
      }
    }
    const curve=new T.CatmullRomCurve3([fine,...path])
    const anchor=[fine]
    for(let i=1;i<=8;i++){
      const p=curve.getPoint(i/32)
      const surface=project(p.clone(),.072+i*.033)
      anchor.push(surface.distanceToSquared(origin)>p.distanceToSquared(origin)?surface:p)
    }
    curves.push({getPoint(t){
      if(t>=.25)return curve.getPoint(t)
      const f=t*32,i=Math.floor(f)
      return anchor[i].clone().lerp(anchor[i+1],f-i)
    }})
  }
  surface.dispose()
  mat.dispose()
  return curves
}

// Parametric ribbons follow the scalp rather than constant-radius tubes.
// Broad overlapping locks provide volume. Sparse cards break the silhouette.
export function comb(T,curves,grid,solid,hair,rnd) {
  const n=curves.length-1
  const signed=()=>rnd()*2-1
  const normal=new T.Vector3()
  function point(u,t,h){
    const f=(u+n)%n, i=Math.floor(f)
    const p=curves[i].getPoint(t).lerp(curves[i+1].getPoint(t),f-i)
    normal.set(p.x,p.y-2,p.z+3.6).normalize()
    return p.addScaledVector(normal,h)
  }
  for(let k=0;k<16;k++){
    // Opaque depth starts well behind the translucent roots. Otherwise
    // glTF BLEND readers can draw the far side on top of the near side.
    solid(26,10,(t,v,i,j)=>[curves[k*10+j].getPoint((6+t*26)/32),hair,1.14])
    grid(8,10,(t,v,i,j)=>[curves[k*10+j].getPoint(t/4),hair,1.14],1,.25)
  }
  for(let layer=0;layer<3;layer++){
    const count=[54,83,88][layer]
    for(let i=0;i<count;i++){
      const center=(i+rnd()*.7)*n/count
      const width=[2.2,1.17,.67][layer]*(.64+.7*rnd())
      const height=[.41,.61,.81][layer]*(.5+rnd()*.63)
      const phase=rnd()*6.28, lean=signed()*2.8, bend=signed()*2.12
      const front=Math.max(0,Math.cos((center-80)*Math.PI/80))
      const group=.87+.51*Math.sin(center*.61)
      const gain=[3,8,16][layer]*(.085+1.58*rnd()**2)*(.61+4.98*front**4)*group
      const start=.06+rnd()*.083, end=layer===2?.45+rnd()*.48:1
      function vertex(s,v){
        const t=start+(end-start)*s, a=v*2-1
        const lift=Math.sin(Math.PI*s)**.86
        const h=lift*(.13+height*(1-.72*a*a))+.024
        const u=center+lift*(lean+bend*Math.sin(5*s+phase)+1.51*front*front*Math.tanh((center-75)/4))
        const arc=width*a*(.67+.33*lift)
        const k=.18+2.37*Math.exp(-(((s-.26-.07*Math.sin(phase+a))/.113)**2))
        return [point(u+arc,t,h),hair,gain*k*(1-.58*a*a)]
      }
      if(layer===0){
        grid(6,5,(s,v)=>vertex(s*.25,v),2,.25)
        solid(20,5,(s,v)=>vertex(.25+s*.75,v))
      }else grid(layer===2?16:26,layer===2?2:5,vertex,layer===2?3:2)
    }
  }
  // Stagger the starts of individual wisps, especially around the temples.
  for(let i=0;i<296;i++){
    const center=37+rnd()*86, sway=signed()*2.32
    const width=.086+rnd()*.18, end=.26+.47*rnd(), start=.018+.136*rnd()
    const gain=.43+65*rnd()**4, height=.32+.61*rnd()
    grid(16,2,(s,v)=>{
      const t=start+(end-start)*s, lift=Math.sin(s*Math.PI)
      const u=center+lift*(sway+1.35)+(v-.5)*width*(.14+lift)
      const h=.022+height*lift
      return [point(u,t,h),hair,gain*(.13+.94*lift)]
    },2)
  }
}
