import {createRandom} from '../../src/simulation.js'

// Procedural cutouts. Branches support lit clusters of twigs and individual leaves.
// Texture-array layers keep silhouettes isolated at every mip level.
export function foliage(gl){
  const tex=gl.createTexture(), target=gl.TEXTURE_2D_ARRAY
  gl.bindTexture(target,tex)
  gl.texStorage3D(target,10,gl.RGBA8,512,512,10)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const rnd=createRandom(139).next, between=(a,b)=>a+(b-a)*rnd()
  function stroke(x,y,u,v,width,color){
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width
    ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
  }
  function crown(index){
    const clusters=[]
    function grow(x,y,a,len,w,depth){
      const u=x+Math.sin(a)*len,v=y-Math.cos(a)*len
      stroke(x,y,u,v,w,'#30221b')
      if(depth===0){
        clusters.push([u,v,between(21,47)])
        return
      }
      grow(u,v,a*.68+between(-.37,.37),len*.73,w*.68,depth-1)
      for(const sign of [-1,1])
        grow(u,v,a*.59+sign*between(.47,1.28),len*between(.53,.86),w*.54,depth-1)
    }
    grow(254,520,between(-.07,.07),131,19,4)
    clusters.sort((a,b)=>b[1]-a[1])
    const base=[[135,77,29],[177,105,38],[107,103,40],[73,75,36],[109,44,23],[183,118,54]][index]
    for(const [cx,cy,r] of clusters){
      const gain=between(.55,1.17)*(.5+.65*(1-cy/512))
      for(let t=0;t<320;t++){
        const a=rnd()*6.283,d=Math.sqrt(rnd())*r
        const x=Math.cos(a)*d,y=Math.sin(a)*d*.73
        const sun=gain*between(.42,1.52)*(1-(y+x*.46)/r*.62)
        ctx.fillStyle='rgb('+base.map(k=>Math.round(k*sun)).join(',')+')'
        ctx.fillRect(cx+x,cy+y,between(1.2,6),between(1.1,5))
      }
    }
  }
  function clump(plumes){
    const count=plumes?16:205
    for(let i=0;i<count;i++){
      const x=between(110,402),h=between(.45,1)*(plumes?364:486)
      const dx=between(-103,98),y=512-h
      const light=between(.46,1.22), hue=between(61,94)
      const gradient=ctx.createLinearGradient(0,512,0,y)
      gradient.addColorStop(0,'#121905')
      gradient.addColorStop(.47,'hsl('+hue+' 53% '+light*22+'%)')
      gradient.addColorStop(1,'hsl('+(hue-7)+' 43% '+light*44+'%)')
      ctx.fillStyle=gradient
      ctx.beginPath();ctx.moveTo(x,512)
      ctx.quadraticCurveTo(x+dx*.25,y+h*.37,x+dx,y)
      ctx.quadraticCurveTo(x+dx*.25+between(2,8),y+h*.37,x+between(1,4),512)
      ctx.fill()
      if(plumes){
        const bend=between(30,79),len=between(54,123)
        for(let n=0;n<92;n++){
          const u=rnd(),f=Math.sin(Math.PI*u)**.62
          const px=x+dx+bend*u*(.5+u*.5),py=y-len*(u-.24*u*u)
          const b=between(0,1)
          stroke(px,py,px+between(-15,26)*f,py-between(7,31)*f,
            between(.6,2.1),'hsla(49 28% '+(54+38*b+9*u)+'% / .8)')
        }
      }
    }
  }
  const premul=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL)
  for(let layer=0;layer<10;layer++){
    ctx.clearRect(0,0,512,512)
    if(layer<6)crown(layer)
    else clump(layer>=8)
    // Keep transparent borders from darkening the plume mip levels.
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,layer>=8)
    gl.texSubImage3D(target,0,0,0,layer,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,canvas)
  }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,premul)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.generateMipmap(target)
  return tex
}
