import {createProgram,noiseTexture,shadowMap} from '@astra/engine/webgl'
import {sunShadowMatrix} from '@astra/engine/environment'
import {createRandom} from '@astra/engine/simulation'
import {W,H,cx,cy,colors,names,FIRE,WATER,ICE,BOLT,POISON,OIL,STEAM,CHARGE,ASH} from './lab.js'
import {courtyard,pilgrim,lamps} from './court.js'
import {screen,solidVertex,solidFragment,floorFragment,composite} from './passes.js'

const X=x=>(x-cx)*.25,Y=y=>(cy-y)*.25
const sun=[-.46,.57,.68],lampData=lamps.flatMap(([x,y])=>[x,y,1.52])
const sunVP=sunShadowMatrix(sun,[0,0,0],18)
export function renderer(canvas){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false})
  if(!gl)throw Error('需要 WebGL 2，请启用浏览器硬件加速')
  const overlay=document.querySelector('#overlay'),c=overlay.getContext('2d')
  const tex=gl.TEXTURE_2D
  const objects=[],textures=[],programs=[],targets=[]
  function program(v,f){
    const p=createProgram(gl,v,f)
    const uniforms={}
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const u=gl.getActiveUniform(p,i),key=u.name.replace('[0]','')
      uniforms[key]=gl.getUniformLocation(p,u.name)
    }
    programs.push(p)
    return {p,uniforms}
  }
  const shadow=program(solidVertex,'void main(){}')
  const solid=program(solidVertex,solidFragment)
  const floor=program(screen,floorFragment),mix=program(screen,composite)
  function mesh(data){
    const vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
    gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW)
    for(const [loc,size,start] of [[0,3,0],[1,3,12],[2,1,32]]){
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,start)
    }
    gl.bindVertexArray(null)
    objects.push({vao,vbo,ibo})
    return ()=>{gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,data.indices.length,gl.UNSIGNED_INT,0)}
  }
  const stage=mesh(courtyard()),actor=mesh(pilgrim())
  function bind(i,t,kind=tex){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(kind,t)}
  function texture(i,depth=false){
    const t=gl.createTexture()
    textures.push(t);bind(i,t)
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(tex,p,gl.CLAMP_TO_EDGE)
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(tex,p,depth?gl.NEAREST:gl.LINEAR)
    return t
  }
  function target(unit){
    const fbo=gl.createFramebuffer(),col=texture(unit),depth=texture(unit+1,true)
    targets.push(fbo)
    return {fbo,resize(w,h){
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
      bind(unit,col);gl.texImage2D(tex,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tex,col,0)
      bind(unit+1,depth);gl.texImage2D(tex,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,tex,depth,0)
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('无法建立场景缓冲')
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    }}
  }
  const mirror=target(5),scene=target(7)
  const film=texture(1),activity=texture(2)
  for(const [unit,t] of [[1,film],[2,activity]]){
    bind(unit,t);gl.texImage2D(tex,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  }
  gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  const random=createRandom(2026).next
  const turbulence=gl.createTexture()
  textures.push(turbulence);bind(3,turbulence,gl.TEXTURE_3D)
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:64**3},()=>random()*256))
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.activeTexture(gl.TEXTURE4)
  const depthLight=shadowMap(gl,1024)
  gl.activeTexture(gl.TEXTURE0);textures.push(noiseTexture(gl,314))
  const materials=new Uint8Array(W*H*4),heat=materials.slice(),power=new Float32Array(16)
  const units={grain:0,film:1,activity:2,turbulence:3,shade:4,reflection:5,beauty:7,depthMap:8}
  const mapping={ [OIL]:0,[WATER]:1,[ICE]:2,[POISON]:3 }
  let needsVolume=false,previous,prevX,prevY,zoom=1,focus=[0,0],lastImpact,footstep
  const view=[0,0,0,0],tilt=[.74,Math.sqrt(1-.74**2)],styles=new Uint8Array(2400)
  let w,h,scale,ratio,dirty=true,oldAim,oldSelection
  function resize(){
    dirty=true
    w=innerWidth;h=innerHeight
    scale=Math.min(w/(w/h<1.05?22.9:26.4),h/16.5)*zoom
    view[2]=w/(2*scale);view[3]=h/(2*scale)
    ratio=Math.min(devicePixelRatio||1,Math.sqrt(2050000/(w*h)))
    const a=Math.max(1,Math.round(w*ratio)),b=Math.max(1,Math.round(h*ratio))
    if(canvas.width===a&&canvas.height===b&&overlay.width===a&&overlay.height===b&&previous)return
    canvas.width=overlay.width=a;canvas.height=overlay.height=b
    scene.resize(a,b);mirror.resize(Math.ceil(a/2),Math.ceil(b/2))
    c.setTransform(a/w,0,0,b/h,0,0)
  }
  function project(x,y){
    return [cx+4*(view[0]+(x-w*.5)/scale),cy-4*(view[1]+(h*.468-y)/scale/tilt[0])]
  }
  function point(x,y,z=0){return [w*.5+(X(x)-view[0])*scale,h*.468-((Y(y)-view[1])*tilt[0]+z*tilt[1])*scale]}
  function magnify(level,where){
    zoom=Math.max(1,Math.min(2.6,level))
    if(where)focus=[X(where[0]),Y(where[1])]
    if(zoom===1)focus=[0,0]
    view[0]=focus[0]*Math.min(1,(zoom-1)*1.65);view[1]=focus[1]*Math.min(1,(zoom-1)*1.65)
    tilt[0]=.74-.105*(zoom-1);tilt[1]=Math.sqrt(1-tilt[0]**2)
    resize()
    const button=document.querySelector('#zoom')
    button.setAttribute('aria-pressed',zoom>1)
    button.textContent=zoom>1?'全景':'近景'
  }
  function upload(g){
    const {dirty,kind,active}=g.ground
    if(!dirty.size&&g===previous)return
    materials.fill(0);heat.fill(0);power.fill(0);needsVolume=false
    const lamps=new Float32Array(12)
    for(const i of active){
      const v=kind[i],x=i%W,y=Math.floor(i/W),j=((H-1-y)*W+x)*4
      if(v in mapping)materials[j+mapping[v]]=255
      if(v===CHARGE){materials[j+1]=255;heat[j+2]=255}
      if(v===ASH)heat[j+3]=255
      if(v===STEAM){heat[j+1]=255;materials[j+1]=255;needsVolume=true}
      if(v===FIRE){
        heat[j]=255;needsVolume=true
        const k=((x>cx?1:0)+(y>cy?2:0))*3
        lamps[k]+=X(x);lamps[k+1]+=Y(y);lamps[k+2]++
      }
    }
    for(let i=0;i<4;i++){
      const count=lamps[i*3+2]
      if(count)power.set([lamps[i*3]/count,lamps[i*3+1]/count,.88,Math.min(6,count*.076)],i*4)
    }
    for(const [i,obj,bytes] of [[1,film,materials],[2,activity,heat]]){
      bind(i,obj);gl.texSubImage2D(tex,0,0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
    }
    gl.generateMipmap(tex);dirty.clear()
  }
  function draw(g,aim,selected){
    dirty=false;oldAim=aim;oldSelection=selected
    const t=g.clock.index/60,hero=[X(g.hero.x),Y(g.hero.y),0]
    upload(g)
    if(g!==previous){lastImpact=null;footstep=null}
    if(g.lastHit&&g.lastHit!==lastImpact?.hit)lastImpact={hit:g.lastHit,t}
    if(g.state.get('潮湿')&&(!footstep||Math.hypot(hero[0]-footstep.x,hero[1]-footstep.y)>.76))
      footstep={x:hero[0],y:hero[1],t}
    const impact=lastImpact?[X(lastImpact.hit[0]),Y(lastImpact.hit[1]),t-lastImpact.t]:[0,0,99]
    const status=g.state.get('冻结')?[.15,.57,.94]:g.state.get('燃烧')?[1.56,.28,.014]:
      g.state.get('麻痹')?[.27,.45,1.]:g.state.get('中毒')?[.23,.39,0]:[0,0,0]
    function use({p,uniforms:u}){
      gl.useProgram(p)
      for(const [key,val] of Object.entries(units))if(u[key])gl.uniform1i(u[key],val)
      gl.uniformMatrix4fv(u.sunVP??null,false,sunVP)
      gl.uniform4fv(u.view??null,view);gl.uniform2fv(u.tilt??null,tilt)
      gl.uniform4f(u.bounds??null,-W/8,-H/8,W/4,H/4)
      gl.uniform1f(u.clock??null,t)
      gl.uniform3fv(u.hero??null,hero);gl.uniform3fv(u.sun??null,sun)
      gl.uniform3fv(u.lights??null,lampData);gl.uniform4fv(u.fire??null,power)
      gl.uniform3fv(u.status??null,status)
      return u
    }
    function objectsPass(program,sign){
      const u=use(program)
      gl.uniform1f(u.mirror,sign)
      gl.uniform3f(u.offset,0,0,0);stage()
      gl.uniform3fv(u.offset,hero);actor()
      gl.bindVertexArray(null)
    }
    gl.enable(gl.DEPTH_TEST)
    if(previous!==g||prevX!==hero[0]||prevY!==hero[1]){
      depthLight.draw(()=>objectsPass(shadow,0))
      prevX=hero[0];prevY=hero[1]
    }
    previous=g
    const a=canvas.width,b=canvas.height
    gl.bindFramebuffer(gl.FRAMEBUFFER,mirror.fbo)
    gl.viewport(0,0,Math.ceil(a/2),Math.ceil(b/2))
    gl.clearColor(.14,.206,.28,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    objectsPass(solid,-1)
    gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fbo);gl.viewport(0,0,a,b)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    const u=use(floor)
    gl.uniform3fv(u.impact,impact)
    gl.uniform3fv(u.footstep,footstep?[footstep.x,footstep.y,t-footstep.t]:[0,0,99])
    gl.uniform3fv(u.aim,aim?[X(aim[0]),Y(aim[1]),selected===BOLT?.375:1.325]:[0,0,0])
    gl.drawArrays(gl.TRIANGLES,0,3)
    objectsPass(solid,1)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST)
    const v=use(mix)
    gl.uniform1i(v.steps,needsVolume?32:0)
    gl.uniform1f(v.burning,g.state.get('燃烧')?1:0)
    gl.drawArrays(gl.TRIANGLES,0,3)
    labels(g,aim,t)
  }
  function bolt(a,b,seed){
    c.beginPath();c.moveTo(...a)
    const len=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.max(4,Math.ceil(len/7))
    for(let j=1;j<n;j++){
      const p=j/n,d=Math.min(16,len*.21)
      c.lineTo(a[0]+(b[0]-a[0])*p+Math.sin(seed+j*37.27)*d,a[1]+(b[1]-a[1])*p+Math.cos(seed-j*44.7)*d)
    }
    c.lineTo(...b)
    for(const [width,color] of [[10,'#4784ff32'],[4,'#82afff9b'],[1.35,'#f6fcff']]){
      c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
  }
  function label(text,x,y,color,alpha=1){
    c.globalAlpha=alpha;c.textAlign='center';c.font='bold 14px "Microsoft YaHei",sans-serif'
    c.lineWidth=4;c.strokeStyle='#06121bd9';c.strokeText(text,x,y)
    c.fillStyle=color;c.fillText(text,x,y);c.globalAlpha=1
  }
  function mote(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function labels(g,aim,t){
    c.clearRect(0,0,w,h)
    const list=g.fx.instances(styles)
    for(let i=0;i<list.length;i+=8){
      mote(...point(list[i],list[i+1],list[i+2]*.25),list[i+3]*scale*.24,colors[styles[i/8]])
    }
    for(const s of g.casts.values()){
      const [x,y,z]=s.position
      const a=point(x,y,z*.25)
      c.shadowColor=colors[s.def.payload];c.shadowBlur=18
      mote(...a,scale*.146,c.shadowColor);mote(...a,scale*.076,'#fffce6');c.shadowBlur=0
    }
    for(const i of g.ground.active)if(g.ground.kind[i]===FIRE&&i%4===0){
      const f=(i*.7361+t*1.08)%1
      mote(...point(i%W+f,Math.floor(i/W),f*1.65),1.65*(1-f),'#ffd47c')
    }
    for(const i of g.ground.active)if(g.ground.kind[i]===CHARGE){
      const k=Math.floor(t*11)
      if(Math.sin(i*16.849+k*9.27)<.998)continue
      const stride=i%2?1:W
      let j=i
      while(j-i<stride*5&&g.ground.kind[j+stride]===CHARGE)j+=stride
      if(j>i)bolt(point(i%W,Math.floor(i/W)),point(j%W,Math.floor(j/W)),k+i)
    }
    if(g.state.get('麻痹')){
      const {x,y}=g.hero
      for(let j=0;j<4;j++){
        const phase=Math.floor(t*17)+j*3.13
        bolt(point(x+Math.sin(phase)*2,y+.25),point(x+Math.cos(phase)*1.6,y,1.86),phase)
      }
    }
    const text=[]
    for(let i=g.effects.length-1;i>=0;i--){
      const e=g.effects[i],age=t-e.t/60,[x,y]=point(e.x,e.y)
      if(e.bolt&&age<.18)bolt([x,y],[x+70,-5],Math.floor(t*24))
      if(e.arc&&age<.33)bolt([x,y],point(...e.arc),Math.floor(t*20)+e.x*13+e.y*7)
      if(e.text){
        let top=y-27-24*age
        while(text.some(a=>Math.abs(a.x-x)<150&&Math.abs(a.top-top)<20))top-=21
        if(top<18)continue
        text.push({x,top});label(e.text,x,top,colors[e.m],Math.min(1,Math.max(0,(1.75-age)*3)))
      }
    }
    if(g.state.size)label([...g.state.values()].map(s=>s.id).join(' · '),...point(g.hero.x,g.hero.y,2.6),'#ffedb7')
    if(aim){
      const [x,y]=point(...aim),i=g.ground.index(...aim.map(Math.round))
      label(names[g.ground.kind[i]],x,y-1.15*scale,'#fff4dd')
    }
  }
  function dispose(){
    depthLight.dispose()
    for(const {vao,vbo,ibo} of objects){gl.deleteVertexArray(vao);gl.deleteBuffer(vbo);gl.deleteBuffer(ibo)}
    for(const t of textures)gl.deleteTexture(t)
    for(const p of programs)gl.deleteProgram(p)
    for(const f of targets)gl.deleteFramebuffer(f)
  }
  resize()
  return {resize,project,draw,dispose,magnify,get zoom(){return zoom},
    changed:(aim,selected)=>dirty||oldAim!==aim||oldSelection!==selected}
}
