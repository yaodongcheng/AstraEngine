import {createRandom} from '@astra/engine/simulation'
import {W,H,cx,cy,colors,names,FIRE,WATER,ICE,BOLT,POISON,STEAM,CHARGE,ASH} from './lab.js'

const tau=2*Math.PI,{sin,cos}=Math
const X=x=>(x-cx)*12,Y=y=>(y-cy)*10
export function renderer(canvas){
  const ctx=canvas.getContext('2d',{alpha:false}),back=document.createElement('canvas')
  const styles=new Uint8Array(2400)
  let c=ctx,w,h,ox,oy,unit,rand
  const path=(pts,fill,stroke,line=1)=>{
    c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y)
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
  }
  function oval(x,y,a,b,fill,stroke,line=1){
    c.beginPath();c.ellipse(x,y,a,b,0,0,tau)
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
  }
  function glow(x,y,r,color,alpha=1){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color+'00')
    c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
  }
  const ring=(a,b,t)=>[a*cos(t),b*sin(t)]
  function rock(x,y,r){
    const pts=Array.from({length:7},(_,i)=>{
      const t=tau*i/7,k=r*(.65+rand()*.45)
      return [x+cos(t)*k,y+sin(t)*k*.7]
    })
    oval(x+4,y+r*.4,r*1.14,r*.55,'#071218aa')
    path(pts,'#172c32','#091b22',2)
    path(pts.map(([a,b])=>[a-2,b-r*.32]),rand()>.5?'#344b50':'#293f46','#435c60')
    path([pts[4],pts[5],pts[6],[x-r*.24,y]],'#52716866')
  }
  function pine(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size)
    glow(0,5,86,'#020b11',.9)
    for(let j=0;j<10;j++){
      const k=1-j*.086,b=-j*10
      for(let i=0;i<10;i++){
        const a=i*tau/10+j*2.1,r=(39+rand()*25)*k,u=cos(a)*r,v=(.7*sin(a)+.6)*r
        const z=3+Math.floor(rand()*3)+j*.6
        const col='hsl('+(166+rand()*27)+' 36% '+(z+3)+'%)'
        path([[0,b-14],[u*.85-v*.19,b+v*.63],[u,b+v],[u*.67+v*.14,b+v*.65]],col)
        path([[0,b-14],[u*.85+3,b+v*.73],[u*.4+v*.13,b+v*.29]],'#3f76794a')
      }
    }
    c.restore()
  }
  function backdrop(){
    rand=createRandom(931).next
    c.fillStyle='#0c2027';c.fillRect(0,0,w,h);c.translate(ox,oy);c.scale(unit,unit)
    const mx=w/unit/2,my=h/unit
    for(let j=0;j<850;j++){
      const x=(rand()*2-1)*mx,y=(rand()*2-1)*my*.6
      if(Math.hypot(x/526,y/315)>1)rock(x,y,rand()*32+4)
    }
    for(let y=-my*.58;y<my*.6+140;y+=55)for(let a=-mx-50;a<=mx+60;a+=58){
      const x=a+rand()*56
      if(Math.hypot(x/600,(y-45)/404)>1)pine(x,y,.7+rand()*1.15)
    }
    oval(0,14,549,336,'#0b161e','#13232c',7)
    oval(0,0,550,334,'#172a32','#607578',2)
    for(let i=0;i<80;i++){
      const a=i*tau/80,b=a+tau/80-.004
      path([ring(547,332,a),ring(547,332,b),ring(504,301,b),ring(504,301,a)],
        'hsl(194 19% '+(19+rand()*11)+'%)','#112630',2)
      path([ring(543,330,a),ring(543,330,b)],null,'#97a89677',2)
      if(i%2===0){
        const [x,y]=ring(527,316,(a+b)/2)
        c.save();c.translate(x,y);c.scale(1,.72);c.rotate(a+1.57)
        path([[-5,5],[0,-8],[5,5],[0,0],[-5,5]],null,i%4?'#9ebac489':'#f6cc86',1.5)
        c.restore()
      }
    }
    oval(0,0,505,301,'#152831')
    c.save();c.clip()
    // Jittered joints keep the stone paving continuous across the clearing.
    const corner=(i,j)=>[i*62+11*sin(i*25+j*734),j*35+7*cos(i*3+j*76)]
    for(let j=-10;j<=9;j++)for(let i=-10;i<=9;i++){
      const p=[corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1)]
      path(p,'hsl('+(191+rand()*16)+' 18% '+(21+rand()*8)+'%)','#182c34',2.2)
      path(p.slice(0,2),null,'#b9d5ce42',1.7)
      if(rand()<.3){
        const [x,y]=p[0]
        path([[x,y],[x+9,y+15],[x+20,y+16],[x+26,y+21]],null,'#10262d9a',1.4)
      }
    }
    for(let i=0;i<2500;i++){
      const x=rand()*1024-512,y=rand()*610-305
      oval(x,y,rand()*5+.3,rand()*1.8+.2,rand()<.5?'#daeaf320':'#07141d36')
    }
    for(let i=0;i<150;i++)glow(rand()*1100-550,rand()*650-325,20+rand()*130,rand()<.6?'#0a202b':'#277575',.25)
    const gold='#d6be8766'
    for(const r of [90,96,155,298,303,466,492])oval(0,0,r,r*.595,null,gold,r===298?3:1.4)
    for(let i=0;i<16;i++){
      const t=i*tau/16
      path([ring(96,57,t-.25),ring(i%2?173:260,i%2?103:155,t),ring(96,57,t+.25)],null,gold,1.4)
      path([ring(465,277,t-.04),ring(417,248,t),ring(465,277,t+.04)],null,gold,1.5)
    }
    for(let i=0;i<580;i++){
      const t=rand()*tau,r=rand()**2
      oval(...ring(501-r*75,300-r*45,t),2+rand()*12,rand()*6,rand()<.6?'#213d35aa':'#60815577')
    }
    c.restore()
    for(let i=0;i<180;i++){
      const t=rand()*tau
      rock(...ring(553+rand()*52,339+rand()*44,t),4+rand()*15)
    }
    for(const [x,y] of torches){
      oval(x,y+6,28,13,'#071719bb')
      for(const [z,a,b,col] of [[0,21,10,'#526268'],[-10,15,29,'#2f4144'],[-39,20,8,'#927154'],[-47,17,6,'#303639']]){
        c.fillStyle=col;c.fillRect(x-a,y+z-b,a*2,b)
        oval(x,y+z-b,a,a*.3,'#746b57','#ad9262')
      }
      path([[x-6,y-29],[x,y-38],[x+6,y-29],[x,y-20]],'#ffeea1')
    }
    const shade=c.createRadialGradient(0,0,255,0,0,Math.max(810,mx))
    shade.addColorStop(0,'#07142200');shade.addColorStop(1,'#020510d9')
    c.fillStyle=shade;c.fillRect(-mx,-my,mx*2,my*2)
  }
  const torches=[[-438,-176],[438,-176],[-441,176],[441,176],[-155,-300],[155,-300]]
  function resize(){
    const dpr=Math.min(devicePixelRatio||1,2)
    w=canvas.width=back.width=Math.round(innerWidth*dpr)
    h=canvas.height=back.height=Math.round(innerHeight*dpr)
    const portrait=w/h<1.05
    ox=w*.5;oy=h*(portrait?.475:.468)
    unit=Math.min(w/(portrait?1120:1290),h/896)
    c=back.getContext('2d');backdrop();c=ctx
  }
  function project(x,y){
    return [cx+(x*w/innerWidth-ox)/(12*unit),cy+(y*h/innerHeight-oy)/(10*unit)]
  }
  function flame(x,y,r,f){
    const a=sin(f)*.4*r
    for(let k=0;k<3;k++){
      const b=r*(1-k*.28)
      c.beginPath();c.moveTo(x-b*.45,y)
      c.bezierCurveTo(x-b,y-b*.8,x+b*.35,y-b*.7,x+a,y-b*1.85)
      c.bezierCurveTo(x+b*.76,y-b,x+b*.65,y-b*.2,x+b*.35,y)
      c.quadraticCurveTo(x,y+b*.35,x-b*.45,y)
      c.fillStyle=['#ff501abb','#ffb026ef','#fff6a2'][k];c.fill()
    }
  }
  const tint=['','#c9380c','#106e9d','#78c6e6','','#52851a','#783817','#a2c2ce','#7149bd','#222931']
  const edge=['','#ff9241','#59d4ff','#daffff','','#a4db53','#f2aa41','#c0e8ff','#ccaeff','#39434b']
  const wash=document.createElement('canvas'),paint=wash.getContext('2d')
  const scale=5
  wash.width=W*scale;wash.height=H*scale
  const pixels=paint.createImageData(wash.width,wash.height)
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
  const dark=tint.map(rgb),light=edge.map(rgb)
  // Repaint only on material changes. Interpolation affects the shoreline, never the simulation.
  function stain(kind){
    const data=pixels.data
    data.fill(0)
    for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){
      const i=y*W+x
      const tl=kind[i],tr=kind[i+1],bl=kind[i+W],br=kind[i+W+1]
      if(!(tl||tr||bl||br))continue
      for(let b=0;b<scale;b++)for(let a=0;a<scale;a++){
        const u=a/scale,r=b/scale
        const v=(r<.5?(u<.5?tl:tr):(u<.5?bl:br))||tl||tr||bl||br
        const rim=((tl!==v)*(1-u)+(tr!==v)*u)*(1-r)+((bl!==v)*(1-u)+(br!==v)*u)*r
        const p=x*scale+a+2,q=y*scale+b+2,k=(p+q*wash.width)*4
        const noise=sin(q*.58+sin(p*.19)*1.6)+sin(p*.13+q*.27)+cos(p*.45+sin(q*.31))
        const blend=Math.min(1,.18+noise*.055+rim**2*3.7)
        for(let n=0;n<3;n++)data[k+n]=dark[v][n]+(light[v][n]-dark[v][n])*blend
        data[k+3]=(218+noise*10)*Math.min(1,Math.max(0,(.63-rim)*5))
      }
    }
    paint.putImageData(pixels,0,0)
  }
  function puddles(g,t){
    const {kind,active,dirty}=g.ground
    if(dirty.size)stain(kind)
    c.drawImage(wash,X(-.5),Y(-.5),W*12,H*10)
    dirty.clear()
    for(const i of active){
      const v=kind[i],x=X(i%W),y=Y(Math.floor(i/W)),f=sin(i*32.7)*762,k=sin(f),p=sin(f+t*2)
      if(v===FIRE){
        if(i%4===0)glow(x,y-8,40,'#ff670b',.52)
        if(i%2===0)flame(x+4*p,y,(11+5*k+5*sin(f+8*t)),t*7+f)
        if(i%5===0)oval(x+p*9,y-25-22*sin(t*3+f),1,2,'#ffe699')
      }else if(v===STEAM){
        if(i%2===0)glow(x+6*p,y-24-22*p,25,'#e6f9ff',.32)
      }else if(v===ICE){
        path([[x-6,y-5],[x+7,y-5],[x+k*6,y+7]],k>0?'#ffffff3e':'#007cd033')
        if(i%4===0)path([[x-4,y-6],[x+1,y],[x+10,y+3]],null,'#edffffcf',1.3)
      }else if(v!==ASH){
        if(k>.22)oval(x+p*2,y,2+k*5,.4+Math.abs(p),edge[v]+(p>.2?'af':'44'))
        if((v===WATER||v===CHARGE)&&k<-.993&&kind[i-1]===v&&kind[i+1]===v)
          oval(x,y,11+5*p,4+p,null,'#cef7ff86')
        if(v===POISON&&i%7===0){
          oval(x,y-p*7,2+k,2+k,'#e0ff9a')
          glow(x+5*p,y-12,25,'#c4ff33',.21)
        }
      }
    }
  }
  function mage(x,y,t,g){
    const sway=sin(t*3)*1.4
    oval(x,y+2,24,9,'#091a22a6')
    oval(x,y,20,7,null,'#ffdf92',1.6)
    c.save();c.translate(x,y+sway)
    path([[-14,-39],[-24,-4],[-4,-8],[15,-3],[10,-38]],'#183f56','#e5bd78',2)
    path([[-13,-38],[-8,-5],[3,-10],[8,-37]],'#2f7d93')
    path([[-10,-36],[8,-17],[12,-26]],'#be7d37','#ffe198')
    path([[7,-35],[21,-26],[21,-19],[5,-24]],'#17435d','#d6bc97',2)
    oval(0,-43,14,15,'#112331','#e6bb7a',2)
    path([[-18,-39],[-13,-57],[0,-66],[12,-56],[16,-37],[0,-48]],'#327489','#e8c58b',2)
    oval(4,-40,2,1.5,'#ffdf91');oval(-4,-40,2,1.5,'#ffdf91')
    path([[19,-2],[24,-53]],null,'#efbb6b',3)
    path([[23,-44],[17,-54],[24,-65],[30,-54]],'#87edff','#ffdb8b',1.5)
    glow(24,-54,23,'#7ceaff',.95)
    if(g.state.get('燃烧'))flame(-9,-12,17,t*8)
    if(g.state.get('冻结'))oval(0,-30,27,40,'#91ebff72','#dcffff',2)
    c.restore()
  }
  function arc(x,y,u,v,t){
    const p=[[x,y]]
    for(let i=1;i<7;i++)p.push([x+(u-x)*i/7+sin(t+i*59)*8,y+(v-y)*i/7+sin(i*6.51-t)*6])
    p.push([u,v]);path(p,null,'#ad84ff88',8);path(p,null,'#fcfaff',2)
  }
  function tag(text,x,y,col,alpha=1){
    c.save();c.globalAlpha=alpha;c.textAlign='center';c.font='bold 16px "Microsoft YaHei",sans-serif'
    c.lineWidth=5;c.strokeStyle='#071620';c.strokeText(text,x,y);c.fillStyle=col;c.fillText(text,x,y);c.restore()
  }
  function draw(g,aim,m){
    const t=g.clock.index/60
    c.drawImage(back,0,0);c.save();c.translate(ox,oy);c.scale(unit,unit)
    for(const [x,y] of torches){
      glow(x,y-55,100,'#ff9b32',.45+.05*sin(t*5+x))
      flame(x,y-53,16+sin(t*7+x)*2,t*4+y)
    }
    puddles(g,t)
    for(const e of g.effects){
      const a=(g.clock.index-e.t)/60,x=X(e.x),y=Y(e.y)
      if(e.arc&&a<.35)arc(x,y,X(e.arc[0]),Y(e.arc[1]),Math.floor(t*19)+e.x*13+e.y*7)
      if(e.bolt&&a<.25){arc(x,y,x+60,y-540,Math.floor(t*20));glow(x,y,170,'#c5aaff')}
      if(e.text&&a<.43)oval(x,y,12+a*160,10+a*130,null,colors[e.m],3-a*6)
    }
    mage(X(g.hero.x),Y(g.hero.y),t,g)
    const statuses=[...g.state.values()].map(s=>s.id)
    if(statuses.length)tag(statuses.join(' · '),X(g.hero.x),Y(g.hero.y)-79,'#fff0b7')
    for(const s of g.casts.values()){
      const [x,y,z]=s.position
      glow(X(x),Y(y)-z*10,35,colors[s.def.payload]);oval(X(x),Y(y)-z*10,7,7,'#fff4cc')
    }
    const ps=g.fx.instances(styles)
    for(let i=0;i<ps.length;i+=8){
      const r=ps[i+3]*10
      oval(X(ps[i]),Y(ps[i+1])-ps[i+2]*10,r,r,colors[styles[i/8]])
    }
    for(let j=1;j<86;j++){
      const x=sin(j*3.79)*658+sin(j+t*.41)*23,y=cos(j*5)*350+cos(t*.6+j*2)*16
      if(sin(j*93+t)>0){glow(x,y,8,'#ffd887',.33);oval(x,y,1.2,1.2,'#f9df99')}
    }
    const labels=[]
    for(let j=g.effects.length-1;j>=0;j--){
      const e=g.effects[j]
      if(!e.text)continue
      const a=(g.clock.index-e.t)/105
      const x=X(e.x)
      let y=Y(e.y)-35-a*40
      while(labels.some(p=>Math.abs(p.x-x)<158&&Math.abs(p.y-y)<23))y-=24
      if(y < -345)continue
      labels.push({x,y})
      tag(e.text,x,y,colors[e.m],Math.min(1,(1-a)*4))
    }
    if(aim){
      const [x,y]=aim,i=g.ground.index(Math.round(x),Math.round(y))
      oval(X(x),Y(y),m===BOLT?19:64,m===BOLT?16:53,colors[m]+'22',colors[m],2)
      tag(names[g.ground.kind[i]],X(x),Y(y)-63,'#fffae3')
    }
    c.restore()
  }
  resize()
  return {resize,draw,project}
}
