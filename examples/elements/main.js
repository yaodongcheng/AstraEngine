import {createLab,names,colors,inside} from './lab.js'
import {renderer} from './scene.js'

const $=q=>document.querySelector(q)
const canvas=$('canvas'),keys=new Set()
let view
try{view=renderer(canvas)}catch(error){
  $('#paused').hidden=false
  $('#paused').textContent='三维场景启动失败，请启用 WebGL 2 后刷新'
  throw error
}
const hints=['','点燃油脂或毒液，观察火势蔓延','向火焰泼水灭火，也能冲洗毒液','点击水面冻结，再试试雷电','雷击水面，电流沿相连的水域传播','铺下毒液，让行者踩入或用火引燃','铺一条油路，再从一端点火']
const icons=['',
  'M15 2Q26 10 21 17L26 13C33 32 3 36 5 18Q6 14 11 10L10 17Q17 12 15 2ZM16 15Q6 26 16 28Q24 27 16 15Z',
  'M16 2C14 8 5 15 6 21C8 33 24 33 26 21Q27 15 16 2ZM9 18Q8 27 17 27L17 25Q11 24 11 18Z',
  'M15 1H17V7L22 4V7L17 10V14L21 12L22 7L25 6L24 11L30 8V11L25 14L30 16L27 18L22 15L18 16L22 19L27 18L30 21L25 22L29 25L26 27L21 23L22 28L19 27L18 21L17 20V31H15V25L10 28V25L15 22V18L11 20L10 25L7 26L8 21L2 24V21L7 18L2 16L5 14L10 17L14 16L10 13L5 14L2 11L7 10L3 7L6 5L11 9L10 4L13 5L14 11L15 12Z',
  'M18 2H27L18 13H26L8 31L14 19H6Z',
  'M11 3H21V6H19V13L28 26Q29 29 25 29H7Q3 29 4 26L13 13V6H11ZM15 6V14L11 20Q15 18 21 20L17 14V6ZM13 21a2 2 0 1 0 .01 0M19 24a1.4 1.4 0 1 0 .01 0',
  'M16 1C13 8 7 13 8 18C10 27 22 27 24 18Q25 14 16 1ZM12 14Q11 20 16 21L16 19Q14 19 14 14ZM8 21C-6 25 7 31 16 30C29 30 38 24 24 21C30 27 3 27 8 21Z'
]
let game=createLab(),aim,selected=1,paused=false,walk,lastLog=null,drag
const buttons=icons.slice(1).map((d,i)=>{
  const m=i+1,b=document.createElement('button')
  b.style.setProperty('--ink',colors[m]);b.title=hints[m]
  b.innerHTML='<b>'+m+'</b><svg viewBox="0 0 32 32" fill="currentColor" fill-rule="evenodd"><path d="'+d+'"/></svg><span>'+names[m]+'</span>'
  b.onclick=()=>{manual();choose(m)}
  $('#bar').append(b)
  return b
})
function choose(m){
  selected=m
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',m===i+1))
  $('#hint').textContent=hints[m]
}
function mode(){
  $('#auto').setAttribute('aria-pressed',game.demo)
  $('#auto').textContent=game.demo?'自动演示':'播放演示'
}
function manual(){if(game.demo){game.manual();mode()}}
function pause(value){
  paused=value;keys.clear();walk=null
  $('#paused').hidden=!value
  const b=$('#pause'),label=value?'继续':'暂停'
  b.setAttribute('aria-label',label)
  b.querySelector('span').textContent=label
  b.querySelector('path').setAttribute('d',value?'M4 2L14 8L4 14Z':'M3 2h3v12H3zM10 2h3v12h-3z')
}
function reset(demo=false){
  game.fx.dispose();game=createLab(demo);aim=null;lastLog=null
  if(!demo)view.magnify(1)
  pause(false);mode();choose(1);updateLog()
}
$('#pause').onclick=()=>pause(!paused)
$('#auto').onclick=()=>game.demo?manual():reset(true)
$('#reset').onclick=()=>reset()
function focus(){
  return game.lastHit??[game.hero.x,game.hero.y]
}
$('#zoom').onclick=()=>{
  view.magnify(view.zoom>1?1:1.94,focus());aim=null
}
canvas.onwheel=e=>{
  e.preventDefault()
  view.magnify(view.zoom*Math.exp(-e.deltaY*.0015),point(e)??focus())
  aim=point(e)
}
function point(e){
  const p=view.project(e.clientX,e.clientY)
  return inside(...p)?p:null
}
canvas.onpointermove=e=>{
  if(e.pointerType==='mouse')aim=point(e)
  if(e.pointerId===drag&&!paused)walk=point(e)
}
canvas.onpointerup=canvas.onpointercancel=e=>{if(e.pointerId===drag)drag=null}
canvas.onpointerleave=()=>aim=null
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
  const p=point(e)
  if(paused||!p)return
  manual()
  if(e.pointerType==='touch'&&Math.hypot(p[0]-game.hero.x,p[1]-game.hero.y)<4){
    drag=e.pointerId;canvas.setPointerCapture(drag)
  }else if(e.button===2)walk=p
  else if(e.button===0)game.cast(selected,...p)
}
const desktop=$('#keys').textContent
function layout(){
  $('#keys').textContent=innerWidth<620||matchMedia('(pointer:coarse)').matches?
    '选择元素 · 轻触石阵施法 · 从行者身上拖动来移动':desktop
}
window.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)pause(!paused)}
  if(e.repeat)return
  if(e.code==='KeyR')reset()
  if(/^[1-6]$/.test(e.key)){manual();choose(+e.key)}
  if(!paused&&/^(Key[WASD]|Arrow(Up|Right|Down|Left))$/.test(e.code)){
    e.preventDefault();manual();keys.add(e.code);walk=null
  }
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();walk=null}
window.onresize=()=>{view.resize();layout();aim=null}
let last=performance.now()
function updateLog(){
  if(lastLog===game.log[0])return
  lastLog=game.log[0]
  $('#log').innerHTML=game.log.map(e=>'<div style="--ink:'+colors[e.m]+'"><time>'+(e.t/60).toFixed(1)+'s</time>'+e.text+'</div>').join('')||'<div style="--ink:#deb773">等待施法</div>'
}
let previousGame,lastTarget
function frame(now){
  const dt=Math.min(.12,(now-last)/1000)
  last=now
  if(!paused){
    let x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
    let y=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))
    if(walk){
      x=walk[0]-game.hero.x;y=walk[1]-game.hero.y
      if(Math.hypot(x,y)<Math.max(.3,dt*14)){walk=null;x=y=0}
    }
    game.advance(Math.max(0,dt),x,y)
    if(game.demo&&game.element!==selected)choose(game.element)
    if(game.finished){reset(true);view.magnify(1)}
  }
  updateLog()
  if(game.demo&&view.zoom>1&&lastTarget!==game.lastHit&&game.lastHit){
    view.magnify(view.zoom,focus())
    aim=null
  }
  lastTarget=game.lastHit
  if(!paused||previousGame!==game||view.changed(aim,selected))view.draw(game,aim,selected)
  previousGame=game
  requestAnimationFrame(frame)
}
window.addEventListener('pagehide',e=>{if(!e.persisted)view.dispose()})
canvas.onwebglcontextlost=e=>{e.preventDefault();pause(true);$('#paused').textContent='图形上下文丢失，正在恢复'}
canvas.onwebglcontextrestored=()=>location.reload()
layout();mode();choose(1);requestAnimationFrame(frame)
