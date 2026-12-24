import {orbitCamera,frameLoop} from '../../src/core.js'
import {meadowRenderer} from './render.js'
import {road} from './land.js'
const canvas=document.querySelector('canvas'), message=document.querySelector('output')
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true})
function start(){
  if(!gl)throw Error('请使用支持 WebGL 2 的浏览器')
  const meadow=meadowRenderer(gl)
  const keys=new Set(), loop=frameLoop(render)
  let x,y,yaw,pitch,hour=0,time=0,last,paused=false
  function view(angle,offset=0){
    x=road(offset)-.27;y=offset;yaw=angle;pitch=0
    loop.request()
  }
  function light(index){
    hour=index
    document.querySelectorAll('[data-hour]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.hour)===hour))
    loop.request()
  }
  function move(dt){
    const speed=dt*(keys.has('ShiftLeft')?7:2.8)
    const axis=(a,b)=>speed*(Number(keys.has(a))-Number(keys.has(b)))
    const f=axis('KeyW','KeyS'),r=axis('KeyD','KeyA')
    const clamp=(n,d)=>Math.min(d,Math.max(-d,n))
    x=clamp(x+f*Math.sin(yaw)+r*Math.cos(yaw),9)
    y=clamp(y+f*Math.cos(yaw)-r*Math.sin(yaw),22)
  }
  function render(now){
    const dt=last===undefined?0:Math.min(.1,(now-last)*.001)
    last=now
    if(!paused)time+=dt
    move(dt)
    const scale=Math.min(devicePixelRatio,1920/innerWidth,1440/innerHeight)
    const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
    if(w!==canvas.width || h!==canvas.height){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h)
    const aspect=w/h,sx=Math.min(1,1.36/aspect)
    const center=[x,y,meadow.height(x,y)+1.57]
    const forward=[Math.sin(yaw)*Math.cos(pitch),Math.cos(yaw)*Math.cos(pitch),-Math.sin(pitch)]
    const camera=orbitCamera({center:center.map((v,k)=>v+forward[k]),yaw:-Math.PI/2-yaw,pitch,
      radius:1,focal:18*sx,aspect,frame:aspect,near:.055,far:480})
    meadow.draw({camera,center,forward,sx,aspect,yaw,time,hour,w,h})
    message.textContent=''
    if(!paused || keys.size)loop.request()
  }
  document.querySelectorAll('[data-hour]').forEach(b=>b.onclick=()=>light(+b.dataset.hour))
  document.querySelector('#home').onclick=()=>view(0)
  document.querySelector('#back').onclick=()=>view(Math.PI,5)
  document.querySelector('#east').onclick=()=>view(Math.PI/2)
  const pause=document.querySelector('#pause')
  pause.onclick=()=>{
    paused=!paused;pause.textContent=paused?'起风':'静止';last=undefined;loop.request()
  }
  addEventListener('keydown',e=>{
    if(e.code==='KeyH'&&!e.repeat)document.body.classList.toggle('clean')
    if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft'].includes(e.code)){
      if(!keys.size && paused) last=undefined
      keys.add(e.code);loop.request()
    }
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  addEventListener('blur',()=>keys.clear())
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return
    yaw-=e.movementX*.004
    pitch=Math.max(-1.5,Math.min(1.5,pitch-e.movementY*.004))
    loop.request()
  }
  addEventListener('resize',loop.request)
  view(0);light(0)
}
try{start()}catch(error){message.textContent=error.message;throw error}
