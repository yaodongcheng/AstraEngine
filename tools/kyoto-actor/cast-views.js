// Keep portrait cameras independent from the resident's proximity response.
{
 const views={
  portrait:[.48,1.174,1.498,.024,52],front:[0,1.06,1.523,.015,51],
  left:[-Math.PI/2,1.06,1.523,.015,51],right:[Math.PI/2,1.06,1.523,.015,51],
  chin:[-1.17,1.025,1.479,-.246,53],back:[Math.PI,1.20,1.495,.025,50],
  body:[0,3.5,.85,.32,34],rear:[Math.PI,3.5,.85,.32,34],
  walk:[.65,3.47,.86,.25,33],orbit:[0,1.13,1.510,.015,51],
  cloth:[.32,1.85,1.245,.132,36],belt:[-.88,1.32,1.008,.14,40],seam:[Math.PI,1.53,1.256,.12,39],shoulders:[0,1.68,1.304,.031,50]
 }
 const labels=['近景','正面','左侧','右侧','下颌','发髻','全身','背面','跟拍','环绕','衣纹','腰饰','背领','肩线']
 const dock=document.createElement('nav')
 dock.id='castDock'
 const css=document.createElement('style')
 css.textContent=`
 #castDock{position:fixed;z-index:24;bottom:19px;left:50%;transform:translateX(-50%);display:flex;width:max-content;flex-wrap:nowrap;align-items:center;gap:2px;padding:6px 9px;background:#10171ceb;box-shadow:0 3px 20px #0003;border:1px solid #e3dac633;border-radius:7px;max-width:94vw;overflow:auto;scrollbar-width:none}
 #castDock[hidden]{display:none}
 #castDock button{color:#ede9de;font:13px "Microsoft YaHei",sans-serif;background:none;padding:7px 10px;white-space:nowrap;border:0;cursor:pointer;border-radius:4px}
 #castDock button:hover{background:#ffffff20}
 #castDock button[aria-pressed=true]{background:#ead9b9;color:#171e21}
 #castDock button:nth-child(15),#castDock button:last-child{border-left:1px solid #ffffff38;padding-left:14px;border-radius:0;color:#e6c691}
 `
 document.head.append(css)
 document.body.append(dock)
 dock.hidden=paramsK.has('clean')
 const buttons=new Map()
 function button(label,key,fn){
  const el=document.createElement('button')
  el.textContent=label;el.title=key;el.onclick=()=>{fn();el.blur()}
  dock.append(el)
  return el
 }
 Object.keys(views).forEach((name,i)=>buttons.set(name,button(labels[i],i<10?String((i+1)%10):labels[i],()=>life.frame(name))))
 const travel=()=>{life.travel();life.frame(shot==='shoulders'?shot:'walk')}
 life.actor.streetWalk=!paramsK.has('legacyWalk')
 function toggleWalk(){
  life.actor.streetWalk=!life.actor.streetWalk
  toggle.textContent=life.actor.streetWalk?'真人步行':'原步态'
 }
 const toggle=people.library?null:button(life.actor.streetWalk?'真人步行':'原步态','U 切换步态',toggleWalk)
 button('往返米铺','C',travel)
 button('行礼','X',()=>{life.frame('body');life.greet()})
 button('应答','B',()=>{life.frame('portrait');life.reply()})
 button('光照','T',()=>life.hour([5.5,10.9,17.5,21].find(h=>h>weather.s.minutes/60+.01)??5.5))
 button('净景','空格键恢复',()=>dock.hidden=true)
 let shot,start
 life.frame=name=>{
  shot=Object.hasOwn(views,name)?name:null
  life.inspect=!!shot
  for(const [key,btn] of buttons)btn.setAttribute('aria-pressed',String(shot===key))
  start=life.clock
  if(shot){release();fixed=null;air=false;life.updateFrame()}
  sync()
 }
 life.updateFrame=()=>{
  if(!shot)return
  const a=life.actor
  let [offset,d,z,rise,lens]=views[shot]
  if(people.library&&(shot==='body'||shot==='rear')){
   d=3.95;z=.80
   if(shot==='rear'){offset=PI+.44;d=4.65;z=1.03}
   else if(a.motion==='侧卧'){offset=-1.42;d=4.25;z=.57;rise=1.16}
   else if(a.motion==='撑伞'){offset=-.45;d=4.86;z=1.04}
   else if(a.motion==='推车'){offset=-1.46;d=4.65;rise=.78}
   else if(['坐下','起身','挑担','扫地','锄地','锻打','记账','研药','交接'].includes(a.motion)){
    offset=-1.06;d=4.26;rise=.58
   }
   else if(['正坐','盘坐','打盹','蹲下'].includes(a.motion)){z=.56;rise=.56}
  }
  let q=a.angle+offset+(shot==='orbit'?(life.clock-start)*.47:0)
  if(shot==='walk'){
   if(a.y>-191.8){
    q=life.path.length?PI/2:-1.08
    d=1.36;z=1.295;rise=.065;lens=26
   }else{
    // Shoot from the open street. Keep the gate posts outside the sightline.
    q=life.target?-.39:-2.29
    if(a.x>-7.4){d=2.6;lens=25}
   }
  }
  eye=[a.x+.035*cos(a.angle)+d*cos(q),a.y+.035*sin(a.angle)+d*sin(q),a.z+z+rise]
  yaw=q+PI;pitch=-Math.atan2(rise,d);focal=lens
 }
 addEventListener('keydown',e=>{
  if(e.repeat||e.altKey)return
  if(e.code==='KeyU'&&toggle)toggleWalk()
  if(e.code==='KeyX'&&shot&&shot!=='body')life.frame('body')
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();dock.hidden=!dock.hidden}
  if(['KeyW','KeyA','KeyS','KeyD','KeyV','KeyJ','KeyP','KeyR','KeyF'].includes(e.code))life.frame(null)
  if(e.code==='KeyC'&&shot!=='shoulders')life.frame('walk')
  if(e.code==='KeyI')life.frame('shoulders')
  if(e.code==='KeyL')life.style=((life.style||0)+1)%3
  if(/^Digit[1-9]$/.test(e.code))life.frame(Object.keys(views)[Number(e.key)-1])
  if(e.code==='Digit0')life.frame('orbit')
 })
 if(people.library)townControls(life,people.library,dock)
}
