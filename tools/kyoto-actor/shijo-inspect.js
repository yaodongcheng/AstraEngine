function shijoInspector(sim,root,buttons,button,view,aim){
 const sourced=people.cast.sourced
 const labels=['成年男','成年女','老爷爷','老婆婆','男童','女童']
 const pick=document.createElement('select')
 pick.setAttribute('aria-label','人物')
 for(const label of labels)pick.add(new Option(label))
 root.append(pick)
 const modes=['pair','portrait','wardrobe']
 if(sourced)modes.push('talk')
 const active=name=>modes.includes(name)
 const pool=people.cast.pool
 const actor=()=>sim.actors[(sim.info.travellers+pick.selectedIndex)%sim.actors.length]
 // A shared spot in the actual street keeps walls and shop props outside
 // the orbit. Render at that point without teleporting the simulated NPC.
 const spotOnStreet=pool?{x:-11.59,y:-198.47,z:ground(-11.59,-198.47),angle:.19}:null
 const fitting=()=>pool&&(sim.camera==='wardrobe'||sim.camera==='portrait')
 sim.fittingPoint=a=>fitting()&&a===actor()?spotOnStreet:a
 function refreshPeople(){
  if(!pool||pick.length===sim.actors.length)return
  pick.length=6
  for(let i=6;i<sim.actors.length;i++){
   const a=sim.actors[(sim.info.travellers+i)%sim.actors.length]
   pick.add(new Option('町人 '+a.id+' · '+a.identity.replace('npc','')))
  }
  if(pick.selectedIndex<0)pick.selectedIndex=1
 }
 refreshPeople()
 // Keep the conversation partner out of the lens in wider review shots.
 sim.hideForReview=a=>{
  if(sim.camera==='wardrobe'||fitting())return a!==actor()
  if(sim.camera!=='talk'||a===target||!target||frame.value==='near')return false
  if(frame.value==='duo')return a.id!==target.partner&&Math.hypot(a.x-eye[0],a.y-eye[1])<2.15
  const x=eye[0]-target.x,y=eye[1]-target.y,u=a.x-target.x,v=a.y-target.y
  const along=x*u+y*v,d=x*x+y*y
  return along>0&&along<d+.36&&Math.abs(u*y-v*x)<.68*Math.sqrt(d)
 }
 let angle=.26
 const tools=document.createElement('div')
 tools.id='shijoTools'
 tools.innerHTML=`<style>
 #streetDock{overflow:visible}
 #shijoTools{position:absolute;bottom:calc(100% + 7px);left:50%;transform:translateX(-50%);background:#15221fe8;border:1px solid #ccb78470;white-space:nowrap;border-radius:7px;padding:4px 10px;max-width:94vw;overflow:auto}
 #shijoTools em{color:#dabf93;font:13px SimSun,serif;padding:6px}
 @media(max-width:1150px){#shijoTools em{display:none}}
 @media(max-width:1090px){#streetDock{flex-wrap:wrap;justify-content:center;font-size:12px}#streetDock button{padding:5px 6px}}
 </style><em>四条市　·　原创人物占位　/　无声</em>`
 root.append(tools)
 const sourceNames=['11/14','11/38','11/42','11/40','0828','0830']
 if(sourced){
  const selected=Number(paramsK.get('person')??1)
  pick.selectedIndex=Number.isInteger(selected)&&selected>=0&&selected<pick.length?selected:1
  for(const [k,option] of [...pick.options].slice(0,6).entries())option.textContent+=' · '+sourceNames[k]
 }
 for(const [i,key] of modes.entries())buttons.set(key,button(['谈笑','近景','换装','对我说话'][i],'',()=>view(key)))
 const change=(k,value)=>{pick.selectedIndex=k;angle=value==='talk'?0:.26;moodStart=sim.clock;view(value)}
 sim.inspect=change
 pick.onchange=()=>{pick.blur();change(pick.selectedIndex,active(sim.camera)?sim.camera:'portrait')}
 const actions=[]
 function add(n,fn,where){
  const b=button(n,'',()=>{fn();sync(sim.camera)})
  tools.append(b);actions.push([b,where])
  return b
 }
 for(const [n,r] of [['正面',0],['左侧',-1.5],['右侧',1.5],['耳后',2.35],['背面',Math.PI]]){
  add(n,()=>angle=r,'orbit')
 }
 const names=sourced?[['织丰上装','原上装'],['织丰下装','原下装'],['织丰腰饰','原腰封']]:[['花纹上衣','环纹上衣'],['短袴','长袴'],['腰包','织带']]
 const mood=document.createElement('select')
 mood.setAttribute('aria-label','表情')
 for(const label of ['随对话','中性','眨眼','张口','微笑','大笑','疑惑','皱眉'])mood.add(new Option(label))
 if(sourced)for(const [i,[label]] of shijoStudies.entries())mood.add(new Option('演示 '+(i+1)+' · '+label))
 const laughStyles=['轻笑','连续大笑']
 if(sourced)for(const style of laughStyles)mood.add(new Option(style))
 if(sourced)tools.append(mood)
 let moodStart=0
 const reaction=Number(paramsK.get('reaction'))
 if(sourced&&Number.isInteger(reaction)&&reaction>0&&reaction<=shijoStudies.length){
  mood.selectedIndex=7+reaction
  moodStart=sim.clock
 }
 const isLaugh=()=>mood.selectedIndex===13||mood.selectedIndex>=8+shijoStudies.length
 const replay=sourced?add('重看笑容',()=>{moodStart=sim.clock},'portrait'):null
 mood.onchange=()=>{moodStart=sim.clock;mood.blur();sync(sim.camera)}
 const motion=document.createElement('select')
 motion.setAttribute('aria-label','试穿动作')
 for(const m of ['随街景','行走','小跑','转身','弯腰','指向','搬箱','提桶','行礼'])motion.add(new Option(m))
 tools.append(motion)
 let since=0
 motion.onchange=()=>{since=sim.clock;motion.blur()}
 const previews=new WeakMap()
 // Address only the chosen NPC. Leave the street's paired timeline intact
 // so switching back to the crowd never restarts an existing performance.
 let target,contact,speaker,enabled=false,engaged=true
 const attitude=document.createElement('select'),turn=document.createElement('select')
 const layer=document.createElement('select'),spot=document.createElement('select'),frame=document.createElement('select')
 const audience=document.createElement('select')
 const attention=sourced?streetAttention():null
 let exchange=null,reply=null,listenerPose={}
 function closeExchange(){
  if(exchange)attention.end(exchange.token)
  exchange=null
  reply=null
 }
 function beginExchange(){
  const a=actor(),who=audience.value
  if(exchange?.source===a&&exchange.who===who)return
  closeExchange()
  if(who==='selected')return
  const guest=who==='guest'?sim.actors[a.partner-1]:null
  const subject=guest??'camera'
  exchange={source:a,who,guest,token:attention.begin(subject,{priority:10})}
  if(guest)reply={}
 }
 let external=null
 function choice(select,label,values,param){
  select.setAttribute('aria-label',label)
  for(const [value,title] of values)select.add(new Option(title,value))
  if(values.some(([value])=>value===paramsK.get(param)))select.value=paramsK.get(param)
  select.onchange=()=>select.blur()
  tools.append(select)
 }
 let finish,dub
 const voiced=sourced&&typeof shijoSpeechBank!=='undefined'&&Object.keys(shijoSpeechBank).length>0
 function stopVoice(){
  if(dub){dub.media.pause();dub=null}
  if(contact){contact.dub=null;contact.voice=0;contact.tail=null}
 }
 function say(lang,media){
  if(!voiced||sim.camera!=='talk'||pick.selectedIndex!==1||sim.paused)return
  const key=lang+'-'+attitude.value
  if(!Object.hasOwn(shijoSpeechBank,key))return
  stopVoice()
  engaged=true
  beginExchange()
  turn.value='listen'
  const bytes=Uint8Array.from(atob(shijoSpeechBank[key]),x=>x.charCodeAt(0))
  let first=0,last=bytes.length-3
  while(first<last&&!bytes[first])first+=3
  while(last>first&&!bytes[last])last-=3
  const line=dub={bytes,gaps:shijoPauses(bytes),start:first/75,end:last/75+.04,time:0,media:media||new Audio('voice/'+key+'.mp3')}
  const fail=()=>{if(dub===line){stopVoice();closeExchange();tools.querySelector('em').textContent='配音未播放，请重试'}}
  line.media.onended=()=>{
   if(dub!==line)return
   const gap=line.gaps.at(-1),time=line.media.currentTime
   stopVoice()
   if(contact&&gap?.until===Infinity&&time>=gap.start)contact.tail={gap,time}
  }
  sync('talk')
  line.media.play().catch(fail)
 }
 if(sourced){
  choice(attitude,'对我的态度',[['warm','含笑'],['care','担心'],['angry','带怒']],'attitude')
  choice(turn,'对话轮次',[['auto','轮流说话'],['listen','倾听'],['speak','持续说话']],'turn')
  choice(audience,'交谈对象',[['selected','自由注视'],['guest','对面客人'],['player','玩家']],'audience')
  audience.onchange=()=>{
   closeExchange()
   if(engaged&&(dub||audience.value!=='selected'))beginExchange()
   sync(sim.camera)
   audience.blur()
  }
  choice(layer,'注视层级',[['head','眼睛＋头'],['eyes','仅眼睛'],['torso','带上身'],['body','全身转向']],'layer')
  choice(spot,'注视焦点',[['camera','看向我'],['pointer','跟随指针'],['left','左侧'],['right','右侧'],['high','右上'],['low','左下'],['far','街道远侧'],['scan','来回看'],['off','解除注视']],'focus')
  choice(frame,'取景',[['near','近景'],['mid','半身'],['wide','全身'],['duo','两人同框']],'frame')
  spot.onchange=()=>{external=null;spot.blur()}
  let aimX=0,aimY=0
  canvas.addEventListener('pointermove',e=>{
   if(sim.camera!=='talk'||spot.value!=='pointer')return
   const box=canvas.getBoundingClientRect()
   aimX=2*(e.clientX-box.left)/box.width-1
   aimY=1-2*(e.clientY-box.top)/box.height
  })
  sim.pointerAim=()=>[aimX,aimY]
  sim.focusAt=(point,mode=layer.value)=>{
   if(!['eyes','head','torso','body'].includes(mode)||point!=null&&
      ![point[0],point[1],point[2]].every(Number.isFinite))throw RangeError('焦点参数')
   external=point==null?null:[point[0],point[1],point[2]]
   layer.value=mode
   spot.value=point==null?'off':'camera'
  }
  if(voiced){
   sim.say=say
   add('▶ 中文',()=>say('zh'),'voice')
   add('▶ 日本語',()=>say('ja'),'voice')
   for(const el of [turn,attitude])el.onchange=()=>{stopVoice();el.blur();sync(sim.camera)}
  }
  finish=add('结束对话',()=>{stopVoice();engaged=!engaged;if(engaged)beginExchange();else closeExchange()},'talk')
  add('左移',()=>angle=-.17,'talk')
  add('正对',()=>angle=0,'talk')
  add('右移',()=>angle=.17,'talk')
 }
 function update(dt){
  if(!enabled)return
  if(sim.paused){
   if(dub&&!dub.media.paused){dub.media.pause();dub.resume=true}
   return
  }
  if(dt<=0)return
  const a=actor()
  if(exchange&&exchange.source!==a){closeExchange();stopVoice()}
  if(target!==a){target=a;contact={};speaker={}}
  if(dub?.resume){dub.resume=false;dub.media.play().catch(stopVoice)}
  if(dub)dub.time=dub.media.currentTime
  contact.dub=dub
  const z=a.z+(a.eyeHeight??(a.kind>=4?1.59:1.56))*a.scale
  const listener=frame.value==='near'?eye:[a.x+cos(a.angle+angle)*1.3,a.y+sin(a.angle+angle)*1.3,z]
  function resolve(key){
   if(key==='off')return null
   if(key==='camera')return listener
   if(Array.isArray(key))return key
   if(typeof key==='object'){
    if(sim.actors[key.id-1]!==key||Math.hypot(key.x-a.x,key.y-a.y)>2.85)return null
    return [key.x,key.y,key.z+(key.eyeHeight??1.56)*key.scale]
   }
   const deg=key==='pointer'?sim.pointerAim()[0]*92:key==='scan'?50*Math.sin(sim.clock*1.25):key==='far'?86:
    key==='high'?22:key==='low'?-22:key==='left'?-38:38
   const yaw=a.angle+deg*Math.PI/180
   return [a.x+cos(yaw)*2,a.y+sin(yaw)*2,z+(key==='pointer'?sim.pointerAim()[1]*1.16:key==='high'?.72:key==='low'?-.72:0)]
  }
  if(engaged&&!exchange&&audience.value!=='selected'&&turn.value!=='listen')beginExchange()
  const owner=attention.step(dt,resolve)
  if(exchange&&!owner){closeExchange();stopVoice();engaged=false;sync('talk')}
  const guest=exchange?.guest
  const point=owner?.point??resolve(external??spot.value)
  contact.attending=guest?.id??(owner?'player':null)
  shijoContact(contact,a,guest?point:listener,dt,engaged?(attitude.value==='warm'?1:attitude.value==='care'?2:-1):0,turn.value)
  if(guest){
   const back=[a.x,a.y,z]
   shijoContact(reply,guest,back,dt,1,'listen')
   shijoTrack(reply,guest,dt,back,'head',sim.clock)
  }
  shijoTrack(contact,a,dt,point,layer.value,sim.clock)
  if(dub&&!contact.seen)stopVoice()
 }
 sim.tryOn=a=>{
  if(reply?.focus&&exchange?.guest===a)return Object.assign(listenerPose,a,{address:reply,partner:null,previewMood:0,
    motion:'静立',motionTime:sim.clock})
  if(enabled&&a===target&&contact.weight!=null&&(sim.camera==='talk'||contact.weight>.003)){
   return Object.assign(speaker,a,{address:contact,partner:null,previewMood:0,
    motion:contact.stepping?'转身':contact.talking?'交谈':'静立',
    motionTime:contact.stepping?contact.stepTime:contact.talking?contact.line:sim.clock})
  }
  if(sourced&&sim.camera==='portrait'&&a===actor()&&(mood.selectedIndex||pool&&pick.selectedIndex>=6)){
   if(!previews.has(a))previews.set(a,{})
   const laughStyle=laughStyles[mood.selectedIndex-8-shijoStudies.length]
   return Object.assign(previews.get(a),a,{motion:'静立',motionTime:0,partner:null,speech:-1,
    previewMood:laughStyle?13:mood.selectedIndex||1,laughStyle,playOnce:isLaugh(),moodStart})
  }
  if(sim.camera!=='wardrobe'||!motion.selectedIndex)return a
  if(!previews.has(a))previews.set(a,{})
  return Object.assign(previews.get(a),a,{motion:motion.value,motionTime:sim.clock-since,partner:null,speech:-1,previewMood:0})
 }
 const garments=pool?[]:names.map((_,k)=>add('',()=>actor().suit[k]^=1,'wardrobe'))
 const slots=pool?['头具','上身','下身','鞋子'].map((title,i)=>{
  const field=document.createElement('select')
  field.setAttribute('aria-label',title)
  field.onchange=()=>{shijoWear(actor(),i,field.value);field.blur()}
  tools.append(field)
  return field
 }):[]
 add('织丰原套',()=>{
  if(pool){for(const i of [1,2])shijoWear(actor(),i,'woven')}
  else actor().suit=[0,0,0]
 },'wardrobe')
 if(sourced)add('还原原衣',()=>{
  if(pool)actor().initialGear.forEach((code,i)=>shijoWear(actor(),i,code))
  else actor().suit=[1,1,1]
 },'wardrobe')
 add('重看谈笑',()=>{
  const a=actor()
  a.offset=sim.actors[a.partner-1].offset=-sim.clock
 },'pair')
 function sync(mode){
  refreshPeople()
  if(mode==='pair'&&!actor().partner)pick.selectedIndex=1
  for(const [i,field] of slots.entries()){
   field.hidden=mode!=='wardrobe'
   if(field.hidden)continue
   field.replaceChildren(...actor().candidates[i].map(({label,code})=>new Option(field.getAttribute('aria-label')+' · '+label,code)))
   field.value=actor().gear[i]
  }
  if(dub&&(mode!=='talk'||pick.selectedIndex!==1))stopVoice()
  if(mode==='talk'){
   if(!enabled||actor()!==target){angle=0;engaged=true}
   enabled=true
  }else{enabled=false;target=null;closeExchange()}
  audience.hidden=layer.hidden=frame.hidden=attitude.hidden=turn.hidden=mode!=='talk'
  spot.hidden=mode!=='talk'||audience.value!=='selected'
  if(finish)finish.textContent=engaged?'结束对话':'再聊几句'
  if(sourced)tools.querySelector('em').textContent='四条市 · '+(actor().identity??sourceNames[actor().kind])+(voiced&&mode==='talk'&&pick.selectedIndex===1?'':'　无声')
  mood.hidden=mode!=='portrait'
  tools.hidden=!active(mode)
  motion.hidden=mode!=='wardrobe'
  for(const [b,where] of actions)b.hidden=where==='orbit'?mode==='pair'||mode==='talk':where==='voice'?mode!=='talk'||pick.selectedIndex!==1:mode!==where
  if(replay)replay.hidden=mode!=='portrait'||!isLaugh()
  for(const [k,b] of garments.entries())b.textContent=names[k][actor().suit[k]]+' ⇄'
 }
 function camera(mode){
  const a=fitting()?{...actor(),...spotOnStreet}:actor(),b=sim.actors[a.partner-1],k=a.scale
  if(mode==='talk'&&frame.value==='duo'&&b){
   const q=a.angle+1.32+angle,r=2.35*k
   aim((a.x+b.x)*.5+cos(q)*r,(a.y+b.y)*.5+sin(q)*r,1.46*k,q+Math.PI,-.108,30,true)
   eye[2]=(a.z+b.z)*.5+(a.scale+b.scale)*.76
   return
  }
  if(mode==='pair'){
   const u=a.lead?a:b,v=a.lead?b:a
   const side=u.y<-197.53?1:-1
   const y=(u.y+v.y)*.5+1.92*side
   aim((u.x+v.x)*.5,y,(u.scale+v.scale)*.76,-side*Math.PI/2,-.09,29,true)
   eye[2]=(u.z+v.z)*.5+(u.scale+v.scale)*.76
  }else{
   if(mode==='talk'&&frame.value!=='near'){
    const q=a.angle+angle,wide=frame.value==='wide',r=(wide?3.9:2.15)*k,h=(wide?1.08:1.46)*k
    aim(a.x+cos(q)*r,a.y+sin(q)*r,h,q+Math.PI,wide?-.067:-.09,wide?36:39,true)
    eye[2]=a.z+h
    return
   }
   const portrait=mode==='portrait'||mode==='talk'
   const q=a.angle+angle+(mode==='talk'&&audience.value==='guest'?.52:0),r=(portrait?(a.kind>=4?1.37:1.16):3.57)*k
   const h=(portrait?(a.kind>=4&&sourced?1.59:1.566):.99)*k
   aim(a.x+cos(q)*r,a.y+sin(q)*r,h,q+Math.PI,portrait?-.068:-.086,portrait?49:30,true)
   eye[2]=a.z+h
  }
 }
 return {active,camera,sync,update,status:()=>sim.camera==='wardrobe'&&motion.selectedIndex?motion.value:
  (exchange?.guest?'看着客人 · ':'')+(actor().emotion?.status||'倾听')}
}
