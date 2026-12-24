import {orbitCamera,frameLoop,sunDirection} from '../../src/core.js'
import * as webgl from '../../src/webgl.js'
import {environmentPass} from '../../src/environment.js'
import {meadowRenderer} from '../meadow/render.js'
import {forest,beach} from './nature.js'
import {hall,town,ship} from './craft.js'

const P=Math.PI
const views=[[P/2,0],[-P/2,0],[0,-P/2],[0,P/2],[0,0],[P,0]]
const scenes={
  forest:{name:'松林',make:()=>forest(false),face:4},
  snow:{name:'雪原',make:()=>forest(true),face:4},
  plains:{name:'秋野',face:4},
  beach:{name:'海滩',make:beach,face:0,angle:P,hours:2},
  sea:{name:'海上',make:ship,face:0,angle:-.58},
  town:{name:'町屋',make:town,face:1,angle:.14},
  lordshall:{name:'大厅',make:hall,face:1,hours:1}
}
function lighting(id,h){
  const winter=id==='snow',trees=id==='forest',inside=id==='lordshall'
  const coast=id==='beach', ocean=id==='sea'
  const heading=coast?-108:ocean?151:105
  if(inside)return {sun:[0,0,1],radiance:[0,0,0],ambient:[.13,.094,.088],fog:0,emission:.18}
  if(h===2)return {
    sun:sunDirection(-147,31),ambient:[.064,.094,.153],radiance:[.087,.13,.223],
    zenith:[.012,.028,.078],horizon:[.072,.123,.209],stars:.75,clouds:.21,
    fog:.009,emission:.61
  }
  if(h===1)return {
    sun:sunDirection(heading,9),ambient:winter?[.26,.308,.54]:[.204,.178,.214],
    radiance:[1.14,.519,.251],zenith:[.139,.213,.456],horizon:[.83,.513,.395],
    fogColor:[.535,.327,.34],fog:trees?.012:.0045,stars:0,clouds:.566,emission:.59,shafts:trees?.24:0
  }
  return {
    sun:sunDirection(coast?-34:trees?132:winter?111:68,coast?58:trees?43:34),
    ambient:trees?[.376,.393,.456]:winter?[.354,.465,.62]:[.357,.399,.457],
    radiance:trees?[.852,.823,.675]:winter?[.981,.923,.809]:[.951,.888,.752],
    zenith:coast?[.282,.501,.703]:[.209,.392,.634],horizon:[.685,.805,.912],
    fogColor:trees?[.212,.265,.304]:[.631,.725,.803],
    fog:trees?.02:winter?.009:.004,clouds:coast?.11:trees?.387:.56,
    emission:.29,shafts:trees?.108:0
  }
}
const get=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'), message=document.querySelector('output')
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true})
function start(){
  if(!gl)throw Error('请使用支持 WebGL 2 的浏览器')
  const pass=environmentPass(gl,webgl,{resolution:3072})
  const loop=frameLoop(render),keys=new Set()
  let id,place,world,meadow,weather,hour,face,x,y,yaw,pitch,paused=false,time=0,last
  function buttons(group,items,choose){
    get(group).replaceChildren()
    for(const [value,text] of items){
      const b=document.createElement('button')
      b.textContent=text;b.dataset.value=value;b.onclick=()=>choose(value)
      get(group).appendChild(b)
    }
  }
  function mark(group,value){
    for(const b of get(group).children)b.setAttribute('aria-pressed',b.dataset.value===String(value))
  }
  function setFace(value){
    face=value
    yaw=views[value][0]+(place.angle||0);pitch=views[value][1]
    x=id==='plains'?.01:0;y=0
    mark('face',value)
    loop.request()
  }
  function light(value){
    hour=value;weather=lighting(id,value)
    mark('hours',value)
    loop.request()
  }
  function load(name,h=hour??0,f=scenes[name].face){
    const change=id!==name
    id=name;place=scenes[name]
    const hours=place.hours??3
    if(change){
      if(place.make){
        const source=place.make()
        pass.setScene(source.mesh.finish(),source.layers)
        world={bounds:source.bounds,height:source.height,blocks:source.blocks,
          extent:source.extent,lights:source.lights,eye:source.eye}
      }else{
        meadow??=meadowRenderer(gl)
        world={bounds:[-9,9,-22,22],height:meadow.height,blocks:[],eye:1.57}
      }
      mark('places',id)
      buttons('hours',Array.from({length:hours},(_,i)=>[i,hours===1?'灯火':['正午','日落','夜晚'][i]]),light)
    }
    time=0;last=undefined
    light(Math.min(h,hours-1));setFace(f)
  }
  function route(){
    const [name,h,f]=location.hash.slice(1).split('/')
    if(!Object.hasOwn(scenes,name)){load('snow');return}
    load(name,/^[012]$/.test(h)?Number(h):0,/^[0-5]$/.test(f)?Number(f):scenes[name].face)
  }
  function move(dt){
    const speed=dt*(keys.has('ShiftLeft')?5.2:2.75)
    const axis=(a,b)=>speed*(Number(keys.has(a))-Number(keys.has(b)))
    const f=axis('KeyW','KeyS'),r=axis('KeyD','KeyA')
    if(!f&&!r)return
    const [left,right,bottom,top]=world.bounds
    const u=Math.min(right,Math.max(left,x+f*Math.sin(yaw)+r*Math.cos(yaw)))
    const v=Math.min(top,Math.max(bottom,y+f*Math.cos(yaw)-r*Math.sin(yaw)))
    function clear(a,b){return !world.blocks.some(([i,j,d])=>(a-i)**2+(b-j)**2<d*d)}
    if(clear(u,y))x=u
    if(clear(x,v))y=v
    mark('face',-1)
  }
  function render(now){
    const dt=last===undefined?0:Math.min(.08,(now-last)*.001)
    last=now
    if(!paused)time+=dt
    move(dt)
    const scale=Math.min(devicePixelRatio,1920/innerWidth,1440/innerHeight)
    const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale))
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const aspect=w/h,sx=Math.min(1,1.36/aspect)
    const center=[x,y,world.height(x,y)+world.eye]
    const forward=[Math.sin(yaw)*Math.cos(pitch),Math.cos(yaw)*Math.cos(pitch),-Math.sin(pitch)]
    const camera=orbitCamera({center:center.map((v,i)=>v+forward[i]),yaw:-P/2-yaw,pitch,
      radius:1,focal:18*sx,aspect,frame:aspect,near:.055,far:id==='plains'?480:1300})
    if(id==='plains')meadow.draw({camera,center,forward,sx,aspect,yaw,time,hour,w,h})
    else pass.draw({...weather,matrix:camera.matrix,eye:center,time,lights:world.lights,extent:world.extent})
    message.textContent=''
    if(!paused||keys.size)loop.request()
  }
  buttons('places',Object.entries(scenes).map(([k,s])=>[k,s.name]),name=>load(name))
  buttons('face',[[4,'前'],[5,'后'],[1,'左'],[0,'右'],[2,'仰望'],[3,'俯看']],setFace)
  get('reset').onclick=()=>setFace(place.face)
  get('pause').onclick=()=>{
    paused=!paused;last=undefined;get('pause').textContent=paused?'继续':'暂停风浪';loop.request()
  }
  addEventListener('keydown',e=>{
    if(e.code==='KeyH'&&!e.repeat)document.body.classList.toggle('clean')
    if(['KeyW','KeyS','KeyA','KeyD','ShiftLeft'].includes(e.code)){
      if(!keys.size&&paused)last=undefined
      keys.add(e.code);loop.request()
    }
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  addEventListener('blur',()=>keys.clear())
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return
    yaw-=e.movementX*.004
    pitch=Math.max(-P/2,Math.min(P/2,pitch-e.movementY*.004))
    mark('face',-1);loop.request()
  }
  addEventListener('resize',loop.request)
  addEventListener('hashchange',route)
  route()
}
addEventListener('error',e=>message.textContent=e.message)
start()
