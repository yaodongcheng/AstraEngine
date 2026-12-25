import {createSurface,createReactions,createStatuses} from '@astra/engine/elements'
import {createAbilities} from '@astra/engine/abilities'
import {createFX} from '@astra/engine/fx'
import {createFixedClock} from '@astra/engine/simulation'

export const [DRY,FIRE,WATER,ICE,BOLT,POISON,OIL,STEAM,CHARGE,ASH]=[0,1,2,3,4,5,6,7,8,9]
export const names=['石地','火焰','清水','寒冰','雷电','毒液','油脂','蒸汽','带电水面','焦土']
export const colors=['#99afbc','#ff7841','#46c6ff','#a7faff','#be97ff','#a1e654','#ffc25e','#daefff','#b999ff','#908686']
export const W=89,H=65,cx=44,cy=32
export const inside=(x,y)=>((x-cx)/42)**2+((y-cy)/30)**2<=1
export const xy=i=>[i%W,Math.floor(i/W)]
const cells=(x,y,r,fn)=>{
  for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++)
    if(inside(i,j)&&Math.hypot(i-x,j-y)<=r)fn(i+j*W)
}
const script=[
  [10,FIRE,19,26],[76,ICE,62,23],[185,WATER,23,28],[295,ICE,67,26],[458,FIRE,62,23],
  [576,BOLT,62,23],[742,FIRE,56,46],[895,OIL,34,43],[993,FIRE,34,43]
]
export function createLab(demo=true){
  const ground=createSurface(W,H),clock=createFixedClock({hz:60,epsilon:1e-9})
  const fx=createFX({capacity:2400,seed:71}),events=[],log=[],effects=[]
  const hero={x:cx,y:cy},casts=createAbilities({emit:e=>events.push(e)})
  const state=createStatuses({
    燃烧:{duration:3,excludes:['潮湿','冻结']},潮湿:{duration:3,excludes:['燃烧']},
    冻结:{duration:1.5,blocks:['move','cast'],excludes:['燃烧','潮湿']},
    麻痹:{duration:.8,blocks:['move','cast']},中毒:{duration:3,multipliers:{speed:.55}}
  })
  let auto=demo,serial=0,contact=-1,element=FIRE,lastHit
  const kind=ground.kind
  const lifetime=[0,6,0,8,0,0,0,1.4,1.7,5]
  function set(i,m){ground.set(i,m,{duration:lifetime[m]})}
  function pool(m,x,y,a,b){
    cells(x,y,Math.max(a,b)*1.25,i=>{
      const [u,v]=xy(i),t=Math.atan2(v-y,u-x)
      if(Math.hypot((u-x)/a,(v-y)/b)<1+.13*Math.sin(5*t+x)+.07*Math.sin(t*9))set(i,m)
    })
  }
  function record(m,text,x,y){
    log.unshift({m,text,t:clock.index,id:++serial})
    log.length=Math.min(5,log.length)
    if(x!=null)effects.push({m,x,y,t:clock.index,text})
  }
  function initial(){
    pool(OIL,23,27,10,7);pool(OIL,31,32,6,4)
    pool(WATER,61,23,12,8);pool(WATER,68,29,7,6)
    pool(POISON,56,46,9,5);pool(OIL,31,46,5,3)
  }
  initial()
  function burst(m,x,y,n=28){
    fx.spawn({burst:n,life:.55,spread:9,speed:[0,0,9],gravity:-24,size:[.24,0]},[x,y,.4],{style:m})
  }
  // Wave fronts test the current material again as they arrive. Ice and dry gaps cut conduction.
  const waves=createReactions([{type:'spread',when:e=>kind[e.i]===e.from,
    run(e,push){
      const {i,from,to}=e
      set(i,to)
      const [x,y]=xy(i)
      if(i%7===0)burst(to,x,y,3)
      if(to===CHARGE&&Math.sin(i*32.7)>.86)effects.push({t:clock.index,x,y,m:CHARGE,arc:xy(e.prev)})
      ground.neighbors(i,j=>{
        if(kind[j]===from)push({type:'spread',i:j,prev:i,from,to,key:from+'/'+to+'/'+j})
      })
    }
  }],{maxDepth:180,budget:W*H})
  function spread(i,from,to){
    waves.push({type:'spread',i,prev:i,from,to,key:from+'/'+to+'/'+i})
  }
  function impact(m,x,y){
    lastHit=[x,y]
    const results=new Map()
    const hit=(to,text)=>results.set(text,to)
    cells(x,y,m===BOLT?1.5:5.3,i=>{
      const v=kind[i],wet=v===WATER||v===CHARGE
      if(m===FIRE){
        if(v===OIL||v===POISON){
          spread(i,v,FIRE);hit(FIRE,v===OIL?'油脂引燃 · 蔓延':'毒液引燃 · 蔓延')
        }else if(v===ICE){set(i,WATER);hit(WATER,'冰面融化')}
        else if(wet){set(i,STEAM);hit(STEAM,'水面蒸发')}
        else if(v!==STEAM)ground.set(i,FIRE,{duration:2})
      }else if(m===WATER&&(v===FIRE||v===POISON)){
        set(i,v===FIRE?STEAM:WATER);hit(v===FIRE?STEAM:WATER,v===FIRE?'浇灭 · 蒸汽':'冲洗毒液')
      }else if(m===ICE){
        if(wet){set(i,ICE);hit(ICE,'水面冻结')}
        else if(v===FIRE){set(i,STEAM);hit(STEAM,'熄灭 · 蒸汽')}
      }else if(m===BOLT){
        if(v===WATER){spread(i,WATER,CHARGE);hit(BOLT,'水域连锁导电')}
        else if(v===ICE)hit(ICE,'冰层阻断导电')
      }else if((m===OIL||m===POISON)&&v===FIRE){
        set(i,FIRE);hit(FIRE,m===OIL?'油脂助燃':'毒液引燃')
      }else if(v!==ICE)set(i,m)
    })
    if(!results.size)hit(m,({[ICE]:'寒冰 · 需要水面',[BOLT]:'落雷 · 未传导'})[m]||names[m]+'落地')
    let line=0
    for(const [text,to] of results)record(to,text,x,y-3*line++)
    burst(m,x,y)
    if(m===BOLT)effects.push({m,x,y,t:clock.index,bolt:true})
  }
  function cast(m,x,y){
    if(!inside(x,y)||!state.allows('cast')||casts.size>=12)return false
    element=m
    casts.cast(1,{speed:m===BOLT?0:62,payload:m},[{origin:[hero.x,hero.y,5],position:[x,y,0]}])
    return true
  }
  function touch(){
    const i=ground.index(Math.round(hero.x),Math.round(hero.y)),v=kind[i]
    const apply=(s,m)=>{
      if(!state.get(s))record(m,'行者 · '+s)
      state.apply(s)
    }
    if(v!==contact){
      if(v===WATER){
        if(state.get('燃烧'))record(STEAM,'入水灭火 · 蒸汽',hero.x,hero.y)
        state.remove('中毒');apply('潮湿',WATER)
      }else if(v===CHARGE)apply('麻痹',BOLT)
      else if(v===ICE)apply('冻结',ICE)
      else if(v===POISON)apply('中毒',POISON)
      else if(v===FIRE)apply('燃烧',FIRE)
      else if(v===OIL&&state.get('燃烧')){
        spread(i,OIL,FIRE);record(FIRE,'行者传火',hero.x,hero.y)
      }
      contact=v
    }
    if(v===FIRE)state.apply('燃烧')
    if(v===POISON)state.apply('中毒')
    if(v===WATER)state.apply('潮湿')
  }
  function advance(seconds,dx=0,dy=0){
    clock.advance(seconds,1,(dt,t)=>{
      if(auto){
        const cue=script.find(s=>s[0]===t)
        if(cue)cast(...cue.slice(1))
      }
      if(state.allows('move')&&(dx||dy)){
        const d=dt*14*state.multiplier('speed')/Math.hypot(dx,dy)
        const x=hero.x+dx*d,y=hero.y+dy*d
        if(inside(x,y))Object.assign(hero,{x,y})
      }
      state.step(dt)
      ground.step(dt,(i,v)=>set(i,v===FIRE?ASH:v===ASH?DRY:WATER))
      casts.step(dt)
      for(const e of events){
        const [x,y]=e.position
        if(e.type==='hit')impact(e.payload,x,y)
        if(e.type==='flight')fx.spawn({burst:3,life:.26,spread:1.6,size:[.55,0]},e.position,{style:e.payload})
      }
      events.length=0
      if(t%2===0)waves.step()
      touch()
      fx.update(dt)
      while(effects.length&&t-effects[0].t>105)effects.shift()
    })
  }
  return {ground,clock,hero,state,fx,casts,log,effects,advance,cast,waves,
    get lastHit(){return lastHit},get element(){return element},get demo(){return auto},
    manual(){auto=false},get finished(){return auto&&clock.index>=1160}}
}
