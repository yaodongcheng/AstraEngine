const people=await actorRenderer(ACTOR_DATA,anim)
const life=window.life=(()=>{
 const root=document.createElement('nav')
 root.id='streetDock'
 root.setAttribute('aria-label','京之町人群与镜头')
 root.innerHTML=`<style>
 #streetDock{position:fixed;z-index:28;left:50%;bottom:18px;transform:translateX(-50%);max-width:96vw;display:flex;align-items:center;gap:3px;width:max-content;overflow:auto;padding:7px 9px;background:#101a17ed;border:1px solid #bcc2a650;box-shadow:0 3px 22px #0004;border-radius:8px;font:14px "Microsoft YaHei",sans-serif;color:#ece3cc;scrollbar-width:none}
 #streetDock[hidden]{display:none}
 #streetDock strong{font:600 18px SimSun,serif;letter-spacing:.1em;padding:0 9px;white-space:nowrap}
 #streetDock button,#streetDock select{background:transparent;border:none;font:inherit;padding:7px 10px;color:inherit;cursor:pointer;white-space:nowrap;border-radius:4px}
 #streetDock option{background:#17241f}
 #streetDock button:hover,#streetDock select:hover{background:#fff2}
 #streetDock button[aria-pressed=true]{color:#17241f;background:#e6d5af}
 #streetDock i{height:18px;border-left:1px solid #fff3;margin:0 5px}
 #streetDock small{white-space:nowrap;color:#b9c8b6;padding:0 7px}
 @media(max-width:820px){#streetDock{flex-wrap:wrap;justify-content:center;font-size:12px}#streetDock button,#streetDock select{padding:5px 7px}#streetDock strong,#streetDock small,#streetDock i{display:none}}
 </style><strong>四条市</strong><select aria-label="街上总人数"><option>18 人</option><option>36 人</option><option>54 人</option></select><i></i>`
 const size=root.querySelector('select')
 let mode='',follow=0,street
 const sim={get actors(){return street.actors},get info(){return street.info},get clock(){return street.clock},get paused(){return street.paused},get camera(){return mode}}
 function count(n){
  size.selectedIndex=[18,36,54].indexOf(n)
  const wasPaused=street?.paused
  street=streetPeople(people.library,ground,free,n,people.cast)
  street.paused=!!wasPaused
  follow=Math.max(0,street.actors.findIndex(a=>a.motion==='搬箱'&&a.x>-18))
 }
 count([18,36,54].includes(+paramsK.get('people'))?+paramsK.get('people'):36)
 const buttons=new Map()
 function button(label,key,fn){
  const b=document.createElement('button')
  b.textContent=label;b.title=key
  b.onclick=()=>{fn();b.blur()}
  root.append(b)
  return b
 }
 function aim(x,y,z,q,p,f,fly=false){
  fixed=null;air=fly;eye=[x,y,ground(x,y)+z];yaw=q;pitch=p;focal=f
 }
 function view(name){
  mode=name
  inspect?.sync(name)
  release()
  if(name==='street')aim(-20.8,-197.53,1.61,0,-.087,30)
  if(name==='shop')aim(-20.6,-197.53,1.61,.76,-.135,32)
  if(name==='high')aim(-29.7,-197.53,6.1,0,-.343,25,true)
  if(name==='market'){
   const visitors=street.actors.filter(a=>a.stalls)
   follow=visitors.sort((a,b)=>(a.destination-a.travelled)/a.cruise-(b.destination-b.travelled)/b.cruise)[0].id-1
  }
  if(name==='follow'||name==='market'||inspect?.active(name))sim.updateFrame()
  for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(mode===key))
  sync()
 }
 sim.view=view
 sim.updateFrame=()=>{
  if(inspect?.active(mode))return inspect.camera(mode)
  if(mode==='market'){
   const a=street.actors[follow],q=a.heading+.44
   return aim(a.x+3.1*cos(q),a.y+3.1*sin(q),1.68,q+PI,-.25,26,true)
  }
  if(mode!=='follow')return
  const a=street.actors[follow],q=a.angle+.32
  aim(a.x+3.64*cos(q),a.y+3.64*sin(q),1.44,q+PI,-.15,31,true)
 }
 function next(){
  follow=(follow+1)%street.info.travellers
  view('follow')
 }
 sim.tick=dt=>{
  const viewer=air||mode?null:eye
  street.tick(dt,viewer)
  inspect?.update(dt)
  const text=inspect?.active(mode)?inspect.status():mode==='follow'||mode==='market'?'第 '+(follow+1)+' 人 · '+street.actors[follow].motion:'视野 '+(stats.people.visible||0)+' 人'
  if(note.textContent!==text)note.textContent=text
 }
 for(const [i,label] of ['街口','铺前','俯看','跟拍'].entries()){
  const key=['street','shop','high','follow'][i]
  buttons.set(key,button(label,String(i+1),()=>view(key)))
 }
 if(people.cast?.sourced)buttons.set('market',button('逛市','',()=>view('market')))
 button('换人','J',next)
 const inspect=people.cast?shijoInspector(sim,root,buttons,button,view,aim):null
 root.append(document.createElement('i'))
 function pause(){street.paused=!street.paused;toggle.textContent=street.paused?'继续':'暂停'}
 const toggle=button('暂停','空格',pause)
 button('净景','H 恢复界面',()=>root.hidden=true)
 const note=document.createElement('small')
 root.append(note)
 root.hidden=paramsK.has('clean')
 document.body.append(root)
 size.onchange=()=>{count(parseInt(size.value,10));size.blur();view('street')}
 sim.open=()=>{
  if(paramsK.has('view')||paramsK.has('entry'))return
  view(buttons.has(paramsK.get('shot'))?paramsK.get('shot'):'street')
 }
 addEventListener('keydown',e=>{
  if(e.repeat||e.target.tagName==='SELECT'||e.altKey)return
  if(e.code==='KeyH'){
   root.hidden=!root.hidden
   e.stopImmediatePropagation()
  }else if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();pause()}
  else if(e.code==='KeyJ')next()
  else if(/^Digit[1-4]$/.test(e.code))view([...buttons.keys()][Number(e.key)-1])
  else if(['KeyW','KeyA','KeyS','KeyD','KeyF','KeyQ','KeyE','KeyR','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))view('')
 },true)
 canvas.addEventListener('pointerdown',()=>view(''))
 return sim
})()
$('help').textContent='WASD 行走　拖动环视　1–4 切换机位　J 换人　空格 暂停人群　H 净景'
