// The fitting room is a camera mode in the full city. Inspect the very same
// resident, bind, panels, equipment and lighting used outside the editor.
function fittingRoom(sim,actor){
 actor.sliding=paramsK.has('sliding')
 actor.rites=paramsK.has('rites')
 if(actor.rites)people.rig.enableRites?.()
 if(paramsK.has('parasols'))people.rig.enableParasols?.()
 const {ward,rig}=people,{human}=rig
 const controls=document.createElement('div')
 controls.id='fitting'
 const style=document.createElement('style')
 style.textContent=`
 #fitting{position:fixed;left:22px;top:22px;bottom:22px;z-index:3;width:min(326px,32vw);padding:22px;background:linear-gradient(145deg,#15201ff5,#101817ef);box-shadow:0 10px 40px #0005;border:1px solid #887854;overflow-y:auto;scrollbar-color:#756548 transparent;scrollbar-width:thin}
 #fitting h2{font:25px SimSun,serif;letter-spacing:.16em;margin:5px 0 16px}
 #fitting label{display:grid;grid-template-columns:66px 1fr;align-items:center;color:#d4c4a6;margin:6px 0;font-size:13px}
 #fitting select,#fitting input{min-width:0;width:100%;accent-color:#cba668}
 #fitting select,#fitting button{padding:5px 7px;font-size:13px}
 #fitting details{border-top:1px solid #fff2;margin-top:13px;padding-top:12px}
 #fitting summary{cursor:pointer;color:#efd192;font-size:14px;margin-bottom:11px}
 #fitting .row{display:flex;gap:5px;margin:8px 0;flex-wrap:wrap}
 #fitting button:hover,#fitting button[aria-pressed=true]{background:#d7bf8d;color:#162325}
 #fitting output{display:block;font-size:12px;line-height:1.8;color:#c8d4c4;white-space:pre-wrap;margin:11px 0}
 #fitting a{color:#e1c48e;font-size:13px}
 #bones{position:fixed;inset:0;pointer-events:none;z-index:2}
 body.fitting #panel{display:none!important}
 `
 document.head.append(style)
 controls.innerHTML='<small>KYOTO　/　R21</small><h2>衣装工坊</h2>'
 document.body.classList.add('fitting')
 const skeleton=document.createElement('canvas')
 skeleton.id='bones'
 document.body.append(controls,skeleton)
 const ctx=skeleton.getContext('2d')
 function box(tag,parent=controls,text){
  const n=document.createElement(tag)
  if(text)n.textContent=text
  parent.append(n)
  return n
 }
 function fold(title,opened=false){
  const d=box('details');box('summary',d,title);d.open=opened;return d
 }
 function select(id,name,values,fn,parent=controls){
  const el=box('select',box('label',parent,name))
  el.id='fit-'+id
  for(const [v,t] of values)el.add(new Option(t,v))
  el.onchange=()=>{fn(el.value);el.blur();refresh()}
  return el
 }
 const row=()=>{const r=box('div');r.className='row';return r}
 function button(parent,title,fn){
  const b=box('button',parent,title);b.onclick=()=>{fn(b);b.blur();refresh()};return b
 }
 const named=list=>list.map(x=>[x,x])
 const map=list=>list.map((x,i)=>[i,x])
 const state={angle:0,radius:3.72,aim:.93,spin:false,bones:false,paused:false,age:0}
 function preset(id){
  const p=ward.presets.find(p=>p.id===id)||ward.presets[0]
  actor.outfit=p.id;actor.overrides={}
  actor.profile=({ume:4,asagi:2,wisteria:5,smith:7,harvest:7})[p.id]??(p.group==='僧侣'?3:p.group==='武士'||p.group==='商人'?0:1)
  actor.sex=[2,4,5,6].includes(actor.profile)?'女':'男'
  actor.age=[48,24,33,64,28,52,71,37][actor.profile]
  actor.height=actor.sex==='女'?.945:1;actor.width=actor.sex==='女'?.92:1
 }
 const apparel=select('suit','装束',ward.presets.map(p=>[p.id,p.name]),preset)
 const person=select('portrait','面貌',map(['壮年男子','青年男子','町中女子','年长男子','年轻女子','中年女子','年长女子','工匠男子']),v=>{
  actor.profile=+v;actor.age=[48,24,33,64,28,52,71,37][+v];actor.sex=[2,4,5,6].includes(+v)?'女':'男'
 })
 const performanceList=select('motion','动作',named(rig.presets),v=>{actor.motion=v;state.age=0})
 const expressions=select('expression','神情',map(['自然','放松','含笑','疑惑','凝神']),v=>actor.expression=+v)
 const views=row()
 const frame=(d,z,q=0,above=0,forward=0)=>{state.radius=d;state.aim=z;state.angle=q;state.spin=false;state.above=above;state.forward=forward}
 const writing=()=>frame(.59,1.092,1.99,.62,.326)
 button(views,'正面',()=>frame(3.72,.93))
 button(views,'侧面',()=>frame(3.72,.93,PI*.5))
 button(views,'背面',()=>frame(3.72,.93,PI))
 button(views,'近看',()=>frame(.86,1.542))
 button(views,'看手',writing)
 const tray=()=>frame(.70,1.063,.48,.54,.37)
 if(paramsK.has('wares'))button(views,'看托盘',tray)
 button(views,'应答',()=>{actor.replyTime=0})
 const v2=row()
 button(v2,'转台',b=>b.setAttribute('aria-pressed',state.spin=!state.spin))
 button(v2,'定格',b=>b.setAttribute('aria-pressed',state.paused=!state.paused))
 button(v2,'骨架',b=>b.setAttribute('aria-pressed',state.bones=!state.bones))
 button(v2,'重穿',()=>preset(actor.outfit))
 const note=box('output')
 const inspection=fold('材质与绑定',true)
 select('view','显示',map(['环境光照','固有色','骨骼权重']),v=>sim.debug=+v,inspection)
 const joints=select('bone','关节',map(human.names),v=>sim.joint=+v,inspection)
 joints.value=String(sim.joint=human.index.spine_03)
 const lod=select('level','精细度',[['','自动'],[0,'L0 · 原模'],[1,'L1 · 近'],[2,'L2 · 中'],[3,'L3 · 远']],v=>actor.manualLOD=v===''?undefined:+v,inspection)
 const slots=fold('独立分件',true),pick={}
 for(const [k,title] of Object.entries(ward.slots)){
  const list=ward.parts.filter(p=>p.slot===k).map(p=>[p.id,p.name])
  if(list.length)pick[k]=select(k,title,[['','卸下'],...list],v=>{actor.overrides[k]=v},slots)
 }
 const shape=fold('身形微调')
 for(const [k,title] of [['height','身高'],['width','体宽']]){
  const input=box('input',box('label',shape,title))
  input.type='range';input.min='.88';input.max='1.12';input.step='.005';input.value='1'
  input.oninput=()=>actor[k]=+input.value
  input.id='fit-'+k
 }
 const exit=box('a',controls,'带这套装束回四条 ↗')
 const parts=new Map(ward.parts.map(p=>[p.id,p]))
 function refresh(){
  actor.suitKey=null
  const x=ward.dress(actor,actor.overrides)
  for(const k of Object.keys(pick))pick[k].value=x.selected[k]||''
  person.value=actor.profile;apparel.value=actor.outfit;performanceList.value=actor.motion;expressions.value=actor.expression
  for(const k of ['height','width'])$('fit-'+k).value=actor[k]
  const handoff=new URLSearchParams({light:0,dress:JSON.stringify({outfit:actor.outfit,profile:actor.profile,width:actor.width,height:actor.height,overrides:actor.overrides})})
  for(const opt of ['living','sliding','craftRows','distinct','rites','wisps','yoke','locks','stride','showers','complexion','deskLens','parasols','market','quarter','bundle','errands','wares','drapery','apronLap','plant','front','treeLens','passage','panelSpans','fibres','affine','soleAO','wander'])if(paramsK.has(opt))handoff.set(opt,'')
  exit.href='?'+handoff
  const hidden=x.suppressed.map(k=>parts.get(k).name)
  note.textContent=human.n+' 骨　'+x.items.length+' 件配饰　拖动旋转 · 滚轮缩放\n'+(hidden.length?'互斥隐藏　'+hidden.join('、'):'H 隐藏面板　N 切换神情　B 应答')
 }
 const initial=paramsK.get('suit')||'rice'
 preset(initial)
 actor.motion=rig.presets.includes(paramsK.get('motion'))?paramsK.get('motion'):'观察'
 actor.expression=0
 actor.x=-15.9;actor.y=-197.53;actor.z=ground(actor.x,actor.y);actor.angle=PI
 actor.carry=false;actor.cart=false;actor.hat=false;actor.look=actor.eyeLead=0;actor.activity=''
 if(paramsK.has('wares')&&ward.parts.some(p=>p.merchandise&&p.id===paramsK.get('tray'))){
  actor.overrides.tool=paramsK.get('tray');tray()
 }else if(paramsK.has('portrait'))frame(.86,1.542)
 else if(actor.motion==='侧卧')frame(3.88,.72,PI*.5)
 else if(actor.motion==='记账'&&paramsK.has('hands'))writing()
 else if(actor.sliding&&['开门','关门'].includes(actor.motion))frame(3.71,1.105,PI+.52)
 else if(actor.motion==='撑伞')frame(3.86,1.13,.65)
 else if(actor.rites&&actor.motion==='诵念')frame(1.32,1.26,.47,-.35)
 refresh()
 let dragFit=null
 canvas.onpointerdown=e=>{dragFit=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);state.spin=false}
 canvas.onpointermove=e=>{
  if(!dragFit)return
  state.angle-=(e.clientX-dragFit[0])*.009
  state.aim=clamp(state.aim+(e.clientY-dragFit[1])*.002,.05,1.79)
  dragFit=[e.clientX,e.clientY]
 }
 canvas.onpointerup=canvas.onpointercancel=()=>dragFit=null
 canvas.onwheel=e=>state.radius=clamp(state.radius*Math.exp(.001*e.deltaY),.58,5.5)
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='KeyH')controls.hidden=!controls.hidden
  if(e.code==='KeyB')actor.replyTime=0
  if(e.code==='KeyN'){actor.expression=(actor.expression+1)%5;refresh()}
  if(e.code==='KeyP')frame(.86,1.542)
 })
 function tick(dt){
  if(!state.paused){
   state.age+=dt;sim.clock+=dt
   if(state.spin)state.angle+=dt*.54
   if(actor.replyTime>=0)actor.replyTime+=dt
   if(actor.motion==='交谈')actor.replyTime=state.age%2.6
   if(actor.motion==='推车')actor.distance+=dt*.85
  }
  const d=state.radius,q=actor.angle+state.angle,aim=actor.z+state.aim*actor.height
  actor.motionTime=state.age;actor.eyeLead=clamp(state.angle*.42,-.47,.47)
  const cycle=state.age%8
  if(paramsK.has('parasols'))actor.parasol=actor.motion==='撑伞'?rig.parasolDemo(cycle):null
  const reclining=actor.motion==='侧卧',bed=state.age%16
  actor.bedRoll=reclining?rig.bedDemo(state.age):1
  actor.sleep=reclining?clamp(min(bed-5.75,10.25-bed),0,1):actor.motion==='打盹'?max(0,min(1,(cycle-2)/1.2,6-cycle)):0
  const rise=state.above||(d>1.5?.31:.024),forward=state.forward||0
  fixed=null;air=false;eye=[actor.x+cos(actor.angle)*forward+d*cos(q),actor.y+sin(actor.angle)*forward+d*sin(q),aim+rise]
  yaw=q+PI;pitch=-Math.atan2(rise,d);focal=32
  sim.near[0]=actor
  sim.info.logic=sim.info.local=1;sim.info.aiMs=0
  statusLine.hidden=true;card.hidden=true
 }
 function jointsOverlay(m){
  skeleton.hidden=!state.bones
  if(!state.bones||!actor.palette)return
  const w=canvas.width,h=canvas.height
  if(skeleton.width!==w||skeleton.height!==h){skeleton.width=w;skeleton.height=h}
  ctx.clearRect(0,0,w,h)
  const points=[],skin=actor.palette
  for(let j=0;j<human.n;j++){
   const k=j*16,b=human.bind,px=-b[k+12],py=-b[k+13],pz=-b[k+14]
   const at=d=>skin[k+d]*px+skin[k+4+d]*py+skin[k+8+d]*pz+skin[k+12+d]
   const x=actor.x-at(1)*actor.width,y=actor.y+at(0)*actor.width,z=actor.z+at(2)*actor.height
   const ndc=d=>m[d]*x+m[4+d]*y+m[8+d]*z+m[12+d]
   const a=ndc(3)
   points.push(a>.05?[w*.5*(1+ndc(0)/a),h*.5*(1-ndc(1)/a)]:null)
  }
  for(let j=1;j<human.n;j++){
   const a=points[j],b=points[human.parents[j]]
   if(!a||!b||human.names[j].startsWith('ik_'))continue
   ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b)
   ctx.strokeStyle='#141f21';ctx.lineWidth=4;ctx.stroke()
   ctx.strokeStyle=j===sim.joint?'#ff884c':'#ffe4a8';ctx.lineWidth=2;ctx.stroke()
   ctx.beginPath();ctx.arc(...a,j===sim.joint?6:2.8,0,PI*2);ctx.fillStyle='#74eacf';ctx.fill()
  }
 }
 return {state,actor,refresh,tick,jointsOverlay,frame}
}
