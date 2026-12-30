function townRegister(){
 const css=document.createElement('style')
 css.textContent=`
 #residents{position:fixed;left:24px;top:61px;width:min(314px,94vw);max-height:calc(100dvh - 146px);overflow:auto;background:linear-gradient(118deg,#18211fed,#111916f5);border-top:2px solid #d6b378;box-shadow:0 8px 25px #060a0844;padding:15px 17px;z-index:10;color:#ece7d5;font:13px/1.8 "Microsoft Yahei",sans-serif}
 #commissionLog{margin:7px 0 10px;border-block:1px solid #dbc2913d;padding:5px 0;color:#efe3c6}
 #commissionLog summary{cursor:pointer;color:#dfbf83}
 #commissionLog article{padding:6px 2px 8px}
 #commissionLog article+article{border-top:1px solid #dbc29133}
 #commissionLog strong{font:17px/1.5 SimSun,serif}
 #commissionLog .seal{display:inline-block;color:#ffe1ad;font:13px/1.65 SimSun,serif;border:1px solid #be8859;transform:rotate(-4deg);padding:0 6px;margin-left:11px}
 #commissionLog .routeBill{color:#dec394}
 #commissionLog .slip{color:#bbd6c4}
 #commissionLog .row{justify-content:space-between}
 #commissionLog .row button{flex:none}
 #residents .row{display:flex;gap:5px;margin:6px 0;align-items:center}
 #residents select,#residents button{padding:4px 8px;flex:1;min-width:0;font-size:13px}
 #residents input[type=search]{flex:1;min-width:0;font:13px/1.6 "Microsoft Yahei",sans-serif;background:#ffffff0c;color:#ece7d5;border:1px solid #e2cc9450;border-radius:2px;padding:4px 7px}
 #residents input::placeholder{color:#cbbfa5}
 #residents input:focus{outline:1px solid #d6b378}
 #residents b{font-size:21px}#residents .seal{background:#8a3726;border-color:#cc8a68}
 #residents button:hover{background:#675138}
 #residents hr{height:1px;background:#e2cc9440;border:0;margin:12px 0}
 #residents small{color:#d3b37f;font:12px/1.4 Consolas,monospace;letter-spacing:.02em}
 #residents output{display:block;white-space:pre-line}
 #residents details{margin-top:5px;color:#dec18b}
 #residents summary{cursor:pointer}
 #residents #connections button{width:100%;text-align:left;display:block;margin:4px 0;line-height:1.5}
 #residents #who{color:#ffe3a6;font:18px/1.9 SimSun,serif}
 #residents #trailtext{color:#b8dbcc}#residents #receipt{color:#f2c67b}
 #residents #dismiss{margin-left:auto;max-width:32px;border:none;background:transparent;font-size:20px;padding:0}
 #book{pointer-events:auto;font-size:14px;margin-left:10px}
 @media(max-height:810px){#residents{padding:10px 14px;line-height:1.62}#residents hr{margin:8px 0}#residents .row{margin:4px 0}#residents select,#residents button{padding:4px 6px}}
 @media(max-width:920px){#residents{left:8px;max-height:calc(100dvh - 195px)}}
 `
 document.head.append(css)
 const toggle=document.createElement('button')
 toggle.id='book';toggle.textContent='町人录  ·  L'
 document.querySelector('header').append(toggle)
 const panel=document.createElement('section')
 panel.id='residents';panel.hidden=true
 panel.innerHTML=`
 <div class="row"><b>町人录</b><small id="roll"></small><button id="dismiss" aria-label="收起">×</button></div>
 <div class="row"><select id="group" aria-label="查找街区"></select><button id="nearest" style="max-width:84px">附近的人</button></div>
 <div class="row"><input type="search" id="findTown" placeholder="全城搜姓名、编号、职业、铺名" aria-label="全城找人" maxlength="48" autocomplete="off"><small id="matchTown"></small></div>
 <div class="row"><select id="resident" aria-label="选择居民"></select></div>
 <div class="row"><button id="trail" class="seal">跟随</button><button id="observe">旁观</button><button id="locate">接近</button><button id="shopfront">店门</button></div>
 <hr><output id="who"></output><output id="trailtext"></output><output id="coats"></output><output id="routine"></output>
 <button id="workShift" hidden>旁观交班</button><small id="identity"></small>
 <details id="connectionsBox"><summary>走访亲友与往来的人</summary>
 <small>选择一行查看对方。按跟随才会移动镜头。</small>
 <div id="connections"></div><button id="backPerson">回看上一位</button></details>
 <hr>
 <div class="row" id="hours"></div>
 <div class="row"><button id="sky">天气</button><button id="alarm">米铺失火</button><button id="advance">时钟走动</button></div>
 <div class="row"><button id="saveLife">记录居民</button><button id="loadLife">恢复居民</button><button id="roam">自由行走</button></div>
 <output id="receipt"></output>
 <small>WASD 或拖动退出跟随　X 招呼　H 净景</small>`
 $('panel').append(panel)
 const group=$('group'),sel=$('resident'),find=$('findTown'),fmt=h=>[Math.floor(Math.round(h*60)/60)%24,Math.round(h*60)%60].map(x=>String(x).padStart(2,'0')).join(':')
 let refreshBook=()=>{}
 if(life.commissions){
  const c=life.commissions,box=document.createElement('details')
  box.id='commissionLog'
  box.innerHTML='<summary>四条差事与回执</summary><div id="billPages"></div>'
  panel.firstElementChild.after(box)
  let last=''
  const line=(parent,tag,copy,style)=>{
   const el=document.createElement(tag)
   if(style)el.className=style
   el.textContent=copy;parent.append(el);return el
  }
  refreshBook=()=>{
   const jobs=c.list()
   box.hidden=!jobs.length
   const state=JSON.stringify(jobs)
   if(state===last)return
   last=state
   const pages=$('billPages')
   pages.replaceChildren()
   const doing=jobs.find(j=>j.active)
   box.firstElementChild.textContent='四条差事　'+(doing?doing.title+'　'+doing.done+'/'+doing.total:'已盖印 '+jobs.filter(j=>j.seal!=null).length+' / '+jobs.length)
   for(const j of jobs){
    const article=line(pages,'article','')
    const row=line(article,'div','','row')
    const title=line(row,'strong',j.title)
    if(j.seal!=null)line(title,'span','已印','seal')
    const q=j.active?c.status():null
    const visit=line(row,'button',q?'前往'+q.target:'拜访'+j.issuerName)
    visit.id='visit-'+j.id
    visit.onclick=()=>{
     const b=life.byId.get(q?.targetUid||j.issuerUid)?.biz
     if(!b)return
     show(false)
     life.visit(b,3.8)
    }
    line(article,'div',j.route,'routeBill')
    if(q)line(article,'div',q.hint)
    else if(j.seal==null)line(article,'div',j.open+' 至 '+j.close+' 时　先按 X 招呼，再按 B 接下')
    for(const r of j.receipts)line(article,'div',(r.end==null?'在途':'回执 '+r.receipt)+'　'+r.from+' → '+r.to+'　'+r.item,'slip')
   }
   line(pages,'small','拜访会直接到柜前。沿街走可照路标寻店，送完再回话。')
  }
 }
 const filters=[
  ['四条 · 八家',a=>a.rank===0&&a.biz.special>=0],['四条 · 常住',a=>a.rank===1&&a.id<20000],
  ['四条 · 行旅',a=>a.rank===2&&a.id<20000],['桥上与东市',a=>a.rank&&a.id>=21000&&a.id<23000],
  ['马店与邻街',a=>a.biz===life.horse||a.rank&&a.id>=20000&&a.id<21000],
  ['全城 · 经营者',a=>!a.rank],['全城 · 常住',a=>a.rank===1],['全城 · 流动',a=>a.rank===2],
  ['眼前与附近',()=>true],['异街 · 九处',a=>a.zone&&a.id===a.zone.id&&a.id<40000],
  ['街坊 · 探亲访友',a=>!!a.bond],['行商 · 各路货运',a=>!!a.roadBook],['全城 · 搜寻',()=>true]]
 filters.forEach(([name],i)=>group.add(new Option(name,i)))
 let last=-1
 const current=()=>life.byId.get(sel.value)
 let cardKey='',history=[]
 function switchCard(uid,back=false){
  const a=life.byId.get(uid)
  if(!a)return
  if(!back&&current()&&current()!==a)history=history.concat(sel.value).slice(-8)
  note('')
  list(a.rank?5+a.rank:a.biz.special>=0?0:5,uid)
  $('who').scrollIntoView({block:'nearest'})
 }
 $('backPerson').onclick=()=>switchCard(history.pop(),true)
 function connections(a){
  const rows=relatedResidents(life,a)
  $('connectionsBox').hidden=!a||(!rows.length&&!history.length)
  $('backPerson').hidden=!history.length
  const key=JSON.stringify([a?.uid,rows])
  if(key===cardKey)return
  cardKey=key
  $('connections').replaceChildren(...rows.map(r=>{
   const button=document.createElement('button')
   button.dataset.uid=r.uid;button.textContent=encounterLabel(r)
   button.title=r.uid;button.onclick=()=>switchCard(r.uid)
   return button
  }))
 }
 const note=s=>$('receipt').textContent=s
 const print=()=>{
  refreshBook()
  const a=current(),h=weather.s.minutes/60
  $('roll').textContent=fmt(h)+'  /  '+['阴','晴','雨','雪'][weather.index]
  $('sky').textContent=weather.index===2?'放晴':'下雨'
  $('advance').textContent=$('flow').checked?'定住时辰':'时钟走动'
  $('alarm').textContent=life.fire?'扑灭火场':'米铺失火'
  for(const k of ['trail','locate','shopfront','observe'])$(k).disabled=!a
  $('trail').textContent=a&&a===life.trail?'停步':'跟随'
  connections(a)
  $('workShift').hidden=!a?.shift
  $('coats').textContent=''
  if(a){
   const q=a.parasol
   const coat=[q?(q.phase==='open'?'撑伞':q.phase==='opening'?'开伞':q.phase==='closing'?'收伞':q.stowed?'背挂纸伞':q.back?'整理纸伞':'手持纸伞'):'']
   if(paramsK.has('damp')){
    if(a.wetCoat>.17)coat.push(a.wetCoat>.64?'衣衫湿透':'衣衫微湿')
    if(a.wetHem>.31)coat.push('湿衣摆')
    if(a.mudHem>.084)coat.push('沾泥')
   }
   $('coats').textContent=coat.filter(Boolean).join('　')
  }
  if(!a){$('who').textContent='此处暂无居民';for(const k of ['trailtext','routine','identity'])$(k).textContent='';return}
  const b=a.biz,d=a.shelter||a.arriveShop||a.destination||a.inside
  const target=a.target?Math.round(hypot(a.target[0]-a.x,a.target[1]-a.y)):0
  const relation=life.byId.get(a.relation)
  const social=life.social?.(a)
  const freight=life.freight?.(a)
  $('who').textContent=a.name+'　'+a.role
  $('trailtext').textContent=(a===life.trail?'跟随中 · ':'')+(a.bedding&&a.bedRoll<1?'收放卧席':a.lying>.85?'卧睡':a.lying?'起卧':a.activity||a.action||'驻足')+(target>0?'　'+(d?'→ '+d.type:'尚余')+' '+target+' 米':'')
  $('routine').textContent=[a.sex+'　'+a.age+' 岁　'+a.temper+'　'+['店主','常住','行旅'][a.rank],
   ...(freight?[freight.phase+' · '+freight.zone+' → '+freight.to.type+'　送达 '+freight.delivered+' 次',freight.item+'　入市 '+freight.entries+' 次　出市 '+freight.exits+' 次']:
    a.roadBook?[a.roadBook.gate+' · '+(a.action||'候发')]:
    a.journey?[(a.homeward?'回程 · ':'前往 · ')+a.journey.site+'　到访 '+a.siteVisits+' 次']:[]),
   ...(social?.peer?[social.kind+' · '+social.peer.name+'　'+(social.phase||'已见 '+social.count+' 次')+(social.phase&&social.place?' · '+social.place.type:'')]:[]),
   ...(a.pack?[a.pack.item+' · '+({worn:'系在腰前',fasten:'束紧绳带',unfasten:'解开绳带',store:'放入后屋'}[a.pack.phase]||'随身')]:[]),
   ...(a.putAway?['后屋存放 · '+a.putAway.item+' ×'+a.putAway.count]:[]),
   a.schedule.map(([t,s],i)=>(i===2?'\n':'')+fmt(t)+' '+s).join('　'),
   b.type+'　'+(b.shutter&&b.shutter.phase!=='营业'?b.shutter.phase:h>=b.open&&h<b.close?'营业中':'歇业')+'　'+fmt(b.open)+' — '+fmt(b.close),
   '交货存量 '+b.stock+'　售出 '+b.sales+'　候客 '+b.queue.length,
   (relation?'相识 · '+relation.name+'　':'')+(a.rank?'交接 '+(a.exchanges||0)+' 次　':'')+'招呼 '+a.visits+' 次'].join('\n')
  const friends=life.contacts(a).slice(0,2)
  $('identity').textContent=a.uid+'　距你 '+Math.round(hypot(eye[0]-a.x,eye[1]-a.y))+' m'+(friends.length?'　近日往来 · '+friends.map(x=>x.name+' ×'+x.count).join('、'):'')
 }
 const list=(i=+group.value,uid=null)=>{
  group.value=''+i
  if(i!==12)find.value=''
  const terms=find.value.trim().normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean)
  let choices=life.actors.filter(filters[i][1])
  if(i===12&&terms.length){
   choices=choices.filter(a=>{
    const key=[a.uid,a.name,a.role,a.zone?.label,a.journey?.site,a.biz?.id,a.biz?.type,a.sex].join(' ').toLowerCase()
    return terms.every(part=>key.includes(part))
   }).sort((a,b)=>Number(b.uid.toLowerCase()===terms[0]||b.name===terms[0])-Number(a.uid.toLowerCase()===terms[0]||a.name===terms[0]))
  }
  $('matchTown').textContent=i===12?choices.length+' 人':''
  if(i===8){
   const d=a=>hypot(eye[0]-a.x,eye[1]-a.y)
   choices=choices.filter(a=>d(a)<60).sort((a,b)=>d(a)-d(b)).slice(0,32)
  }
  if(i===10)choices.sort((a,b)=>Number(!!b.bond.phase)-Number(!!a.bond.phase)||a.bond.members[0].id-b.bond.members[0].id)
  sel.replaceChildren(...choices.map(a=>new Option((i===9?a.zone.label+' · ':i===10?a.bond.kind+' · ':'')+a.name+'　'+a.role+' · '+a.uid,a.uid)))
  if(uid&&choices.some(a=>a.uid===uid))sel.value=uid
  print()
 }
 const show=(v,who=life.trail||life.closest)=>{
  panel.hidden=!v
  if(v){
   $('panel').hidden=false;$('help').hidden=true;$('guide').hidden=true
   if(who)list(who.rank?5+who.rank:who.biz.special>=0?0:5,who.uid)
   else list()
  }
  toggle.setAttribute('aria-expanded',String(v))
 }
 find.oninput=e=>{if(!e.isComposing){note('');list(12)}}
 find.oncompositionend=()=>list(12)
 find.onkeydown=e=>{
  e.stopPropagation()
  if(e.isComposing)return
  if(e.key==='Enter'&&current()){e.preventDefault();find.blur();follow(current());print()}
  if(e.key==='Escape'){e.preventDefault();find.value='';find.blur();list(8)}
 }
 group.onchange=()=>{list();group.blur()}
 sel.onchange=()=>{note('');print();sel.blur()}
 toggle.onclick=()=>show(panel.hidden);$('dismiss').onclick=()=>show(false)
 $('nearest').onclick=()=>list(8)
 $('trail').onclick=()=>{follow(life.trail===current()?null:current());print()}
 $('workShift').onclick=()=>{if(current()?.shift){life.shiftView(current().uid);show(false)}}
 $('observe').onclick=()=>{life.watch(current());show(false)}
 $('locate').onclick=()=>{const a=current();follow(null);release();fixed=null;air=false;placeNear(a,true);sync()}
 $('shopfront').onclick=()=>{life.visit(current().biz);show(false)}
 $('roam').onclick=()=>{follow(null);show(false)}
 for(const [label,h] of [['清晨',5.5],['白天',10.9],['黄昏',17.5],['入夜',21]]){
  const k=document.createElement('button')
  k.textContent=label;k.onclick=()=>{life.hour(h);print()};$('hours').append(k)
 }
 const climate=i=>{for(let j=0;j<4&&weather.index!==i;j++)weather.next()}
 $('sky').onclick=()=>{climate(weather.index===2?1:2);print()}
 $('advance').onclick=()=>{$('flow').click();print()}
 $('alarm').onclick=()=>{life.alarm();print()}
 const key='astra.kyoto.r21:'+location.pathname+(paramsK.has('craftRows')?':craftRows':'')+(paramsK.has('sliding')?':sliding':'')+(paramsK.has('yoke')?':yoke':'')+(paramsK.has('showers')?':showers':'')+(paramsK.has('parasols')?':parasols':'')+(paramsK.has('shift')?':shift':'')+(paramsK.has('damp')?':damp':'')+(paramsK.has('bundle')?':bundle':'')
 function record(save){
  if(life.fire||life.incident.state())return note('火场仍在运行，请等烟雾散去。')
  try{
   if(save){
    localStorage.setItem(key,JSON.stringify({town:life.snapshot(),weather:weather.index,who:sel.value}))
    note('已记录居民与店铺状态。')
   }else{
    const data=JSON.parse(localStorage.getItem(key))
    if(!data)return note('当前版本还没有记录。')
    follow(null);life.hour(life.restore(data.town));history=[];cardKey='';climate(data.weather)
    life.wheels.clear();wake.clearCrowd();show(true,life.byId.get(data.who))
    note('已恢复居民与店铺。地面痕迹不随记录回溯。')
   }
  }catch(err){note('记录不可用 · '+err.message)}
 }
 $('saveLife').onclick=()=>record(true);$('loadLife').onclick=()=>record(false)
 addEventListener('keydown',e=>{
  if(e.repeat||life.fitting)return
  if(e.code==='KeyL')show(panel.hidden||$('panel').hidden)
  if(e.code==='Escape')show(false)
 })
 if(paramsK.has('book'))show(true)
 return {show,print,get open(){return !panel.hidden&&!$('panel').hidden},tick(){
  if(!this.open||stats.frames-last<12)return
  print();last=stats.frames
 }}
}
