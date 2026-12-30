// Conversations draw from simulated trips, queues, stock and acquaintances.
// No dialogue creates or completes a trade. Only one passer-by can stop for the player.
export function streetEncounter(sim,clear){
 const can=a=>a&&a.rank&&(!a.pack||a.pack.phase==='worn')&&!a.cart&&!a.parked&&!a.yoke?.goal&&!a.restPhase&&!a.transaction&&!a.rescue&&!a.inside&&!a.displaced&&
   (a.state==='out'||a.state==='rain'||a.state==='patrol')&&!(a.chatUntil>sim.clock)&&!sim.fire&&!sim.talk&&!sim.closest&&!sim.observer&&!sim.trail&&sim.mode==='life'
 function choose(eye,yaw){
  let best=null,score=Infinity
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(const a of sim.near){
   const u=a.x-eye[0],v=a.y-eye[1],dot=u*c+v*s
   if(dot<.22||dot>3.11||Math.abs(a.z+1.47-eye[2])>1.32)continue
   const d=Math.hypot(u,v),side=Math.abs(u*s-v*c),cost=side*2.9+d
   if(cost<score&&d<3.12&&dot>d*.88&&can(a)&&clear(a,eye[0],eye[1])){score=cost;best=a}
  }
  return best
 }
 const name=b=>b?.owner?b.owner.name+'的'+b.type:b?.type
 const going=a=>{
  const meeting=sim.social?.(a)
  return a.shelter||(['赴约','等候'].includes(meeting?.phase)&&meeting.place)||a.arriveShop||a.destination||sim.freight?.(a)?.to||a.biz
 }
 const bearing=(a,b)=>{
  const [x,y]=b.front
  return ['东','东北','北','西北','西','西南','南','东南'][(Math.round(Math.atan2(y-a.y,x-a.x)*4/Math.PI)+8)%8]
 }
 const trip=a=>{
  const dest=going(a)
  if(a.state==='patrol'){
   const place=a.postName||a.watchDuty?.label||'这一带'
   return sim.rain?'夜里雨大，去'+place+'看看屋檐下有没有人。':'今夜我值更，正要去'+place+'查一趟。天黑了，留神脚下。'
  }
  if(a.underCover)return '先在这儿躲躲雨。等雨小了再走。'
  if(a.shelter)return '雨又下起来了，我去'+name(a.shelter)+'檐下避一避。'
  if(a.pack?.phase==='worn')return '这捆'+a.pack.item+'刚买回来。'+(sim.rain?'雨还没停，可别淋湿了。':'等回去就收好。')
  const meeting=sim.social?.(a)
  if(meeting?.phase&&meeting.line)return meeting.line
  const freight=sim.freight?.(a)
  if(freight)return freight.line
  if(a.journey&&!a.destination)return a.homeward?'刚从'+a.journey.site+'回来，准备去'+a.biz.type+'歇脚。':'我从'+a.biz.type+'那边来，正往'+a.journey.site+'去。'
  if(a.carry&&a.destination)return '这批'+(a.cargo||'货')+'得送到'+name(dest)+'，耽搁不得。'
  if(a.carry)return '我得先把这批'+(a.cargo||'货')+'送到。借过。'
  if(a.destination){
   if(a.destination.queue.indexOf(a.uid)>0)return '我在等'+name(dest)+'。前面还有人，得按顺序来。'
   return '去'+name(dest)+'，看看还有没有'+dest.item+'。'
  }
  if(a.lastItem)return '刚经手了一批'+a.lastItem+'，正好歇口气。'
  if(a.bridge)return '我得过桥，劳驾让一让。'
  if(a.role==='僧侣')return '我在这条街托钵，入夜前要回去。'
  if(a.role==='足轻'||a.role==='武士')return '今日走这一带。十字路口人多，留神车马。'
  const known=sim.byId.get(a.relation)
  if(known)return '我和'+known.name+'相识。你也认识吗？'
  return '常在'+name(dest)+'附近走动。'
 }
 function begin(a,eye,yaw){
  if(!can(a)||choose(eye,yaw)!==a)return false
  a.visits=Math.min(9999,(a.visits||0)+1)
  const hello=a.visits>1?'又见面了。':a.temper==='和气'?'您好，我叫'+a.name+'。':a.temper==='谨慎'?'找我？':'有事？'
  sim.chat={person:a,since:sim.clock,end:sim.clock+9,text:hello+trip(a),next:going(a),topic:'greet'}
  return true
 }
 function ask(topic){
  const q=sim.chat
  if(!q)return
  const a=q.person,b=q.next
  q.since=sim.clock;q.end=sim.clock+9;q.topic=topic
  if(topic==='road'){
   const d=Math.round(Math.hypot(a.x-b.front[0],a.y-b.front[1]))
   const when=b.owner.open?'这会儿还开着。':'要等到'+b.open+'时开门。'
   q.text=(d<=6?name(b)+'就在这儿。':name(b)+'在'+bearing(a,b)+'边，离这里约'+d+'米。')+when
   return b
  }
  if(topic==='friend'){
   const meeting=sim.social?.(a)
   if(meeting?.peer&&meeting.line){
    q.friend=meeting.peer
    q.text=meeting.line
    return
   }
   const link=sim.contacts(a).find(x=>sim.byId.get(x.uid))
   const other=sim.byId.get(link?.uid||a.relation)
   q.friend=other
   q.text=other?(link?'近来和'+other.name+'打过'+link.count+'次交道。':'我认识'+other.name+'。')+
    (other.rank?'我们都常来这条街。':'你去'+other.biz.type+'找'+(other.sex==='女'?'她':'他')+'就好。'):'在这儿还没碰到熟人。'
  }
 }
 function overhear(a){
  if(!a||!(a.chatUntil>sim.clock))return
  const b=sim.byId.get(a.partner||a.relation)
  if(!b||!(b.chatUntil>sim.clock)||Math.hypot(a.x-b.x,a.y-b.y)>3.8)return
  const first=a.id<b.id?a:b,second=a===first?b:a
  const lead=first.speech>=0&&first.speech<1.7,topic=first.destination||second.destination||first.biz
  const m=sim.social?.(first)
  const pair=m?.peer===second&&m.dialogue?.length===2?m.dialogue:
    sim.rain?['檐下还有空处，去吗？','好，别让衣裳湿透了。']:
    first.pairUntil>sim.clock?['一道走吧？','好，我跟着你。']:
    topic&&topic.queue.length>1?[name(topic)+'又排起队了。','那就晚些再去。']:
    (first.connection||0)%2?['今天也来这条街？','是啊，难得碰见你。']:['脚下湿滑，小心。','多谢，你也慢走。']
  return {speaker:lead?first:second,text:pair[+!lead]}
 }
 return {choose,begin,ask,overhear,end:()=>{sim.chat=null}}
}

function peopleInEarshot(sim){
 const actions=streetEncounter(sim,sightline)
 const box=document.createElement('section'),hint=document.createElement('div')
 box.id='inEarshot';box.hidden=hint.hidden=true;hint.id='waypost'
 box.innerHTML='<small id="speaker"></small><output id="remarks"></output><div id="inquiry"><button id="askRoad">问路　N</button> <button id="askFriend">问熟人　U</button> <button id="thanks">告辞　X</button></div>'
 const style=document.createElement('style')
 style.textContent=`
 #inEarshot,#waypost{position:absolute;left:50%;transform:translateX(-50%);bottom:86px;max-width:82vw;width:max-content;color:#f3e9d1;z-index:7;text-align:center;pointer-events:none;text-shadow:0 2px 4px #040609}
 #inEarshot{background:linear-gradient(90deg,transparent,#101918de 14%,#101918ed 86%,transparent);padding:10px 55px;font:16px/1.65 "Microsoft Yahei",sans-serif}
 #inEarshot small{color:#e2bf79;letter-spacing:.12em}
 #remarks{display:block;max-width:28em;font:18px/1.7 SimSun,serif}
 #inquiry{pointer-events:auto;padding-top:7px}
 #waypost{top:20px;bottom:auto;background:#131812df;color:#efdbb0;padding:6px 18px;border-bottom:1px solid #d4b77b}
 @media(max-width:830px){#inEarshot{padding:6px 20px;bottom:130px}#remarks{font-size:16px}#waypost{top:88px}}
 `
 document.head.append(style);$('panel').append(box,hint)
 let pinned,until=0,last=0,lastLine='',candidate=null,job=null,route=null,hiddenJob=null,hiddenLetter=null
 const hidden=()=>air||$('panel').hidden||!$('guide').hidden||sim.book?.open||sim.mode!=='life'
 function ask(topic){
  if(!sim.chat)return
  if(topic==='road'){pinned=actions.ask(topic);until=sim.clock+55}
  else actions.ask(topic)
  last=0
 }
 $('askRoad').onclick=()=>ask('road')
 $('askFriend').onclick=()=>ask('friend')
 $('thanks').onclick=actions.end
 addEventListener('keydown',e=>{
  if(e.repeat||sim.fitting||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return
  if(e.code==='Escape'){actions.end();pinned=null;hiddenJob=sim.basket?.parcel;hiddenLetter=sim.commissions?.status().targetUid}
  if(hidden()||sim.closest||sim.talk)return
  if(e.code==='KeyX'){
   if(sim.chat)actions.end()
   else{
    const a=actions.choose(eye,yaw)
    if(actions.begin(a,eye,yaw))$('help').hidden=true
   }
  }else if(e.code==='KeyN')ask('road')
  else if(e.code==='KeyU')ask('friend')
  last=0
 })
 function tick(){
  if(hidden()||sim.talk||sim.closest||sim.fire){
   if(sim.chat)actions.end()
   box.hidden=hint.hidden=true
   candidate=null
   return
  }
  if(stats.frames>last&&stats.frames-last<6)return
  last=stats.frames
  if(sim.clock>=until)pinned=null
  const parcel=sim.basket?.parcel
  if(job!==parcel){
   job=parcel
   const end=parcel&&sim.byId.get(parcel.targetUid)
   route=end&&walkingBill(sim.byId.get(parcel.fromUid)?.biz,end.biz)
  }
  const active=parcel&&route&&hiddenJob!==parcel&&!sim.trail
  const back=!parcel&&!sim.trail&&sim.commissions?.guide(eye,yaw)
  if(!back)hiddenLetter=null
  const report=back&&back.targetUid!==hiddenLetter
  hint.hidden=!pinned&&!active&&!report
  if(pinned){
   const dx=pinned.front[0]-eye[0],dy=pinned.front[1]-eye[1],d=hypot(dx,dy)
   const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(8+Math.round((Math.atan2(dy,dx)-yaw)*4/Math.PI))%8]
   const line=(d<3?'已到门前':arrow+'　'+Math.round(d)+' m')+'　'+pinned.type+' · '+pinned.owner.name+'　Esc 撤销'
   if(hint.textContent!==line)hint.textContent=line
  }else if(report){
   const act=sim.commissions.status().phase==='report'?'回话':'取货'
   const line=act+' → '+back.target+' · '+back.name+'　'+(back.arrived?'入内找掌柜':back.arrow+' '+back.stage+' · 约 '+Math.round(back.distance)+' m')+'　Esc 收起'
   if(hint.textContent!==line)hint.textContent=line
  }else if(active){
   const q=route.guide(eye,yaw)
   const line=parcel.item+' → '+parcel.target+' · '+sim.byId.get(parcel.targetUid).name+'　'+
    (q.arrived?'入内找掌柜':q.arrow+' '+q.stage+' · 约 '+Math.round(q.distance)+' m')+'　Esc 收起'
   if(hint.textContent!==line)hint.textContent=line
  }
  const q=sim.chat
  let heard
  candidate=q?.person||actions.choose(eye,yaw)
  if(!candidate){
   let best=5.2
   for(const a of sim.near){
    if(!(a.chatUntil>sim.clock))continue
    const distance=hypot(a.x-eye[0],a.y-eye[1])
    if(distance>=best||!sightline(a,...eye))continue
    const item=actions.overhear(a)
    if(item){heard=item;best=distance}
   }
  }
  box.hidden=!(candidate||heard)
  if(box.hidden)return
  if(!$('help').hidden)$('help').hidden=true
  const a=candidate||heard.speaker
  const title=a.name+'　·　'+a.role+(q?'　相遇 '+a.visits+' 次':'')
  const line=q?.text??heard?.text??'X　搭话'
  if(title+line!==lastLine){
   lastLine=title+line
   $('speaker').textContent=title;$('remarks').textContent=line
  }
  $('inquiry').hidden=!q
 }
 return {tick,actions,get candidate(){return candidate},get pinned(){return pinned},get parcelRoute(){return route}}
}
