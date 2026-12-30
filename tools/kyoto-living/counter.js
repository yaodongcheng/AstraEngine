// The trade clock owns stock and cancellation. This read-only pose follows
// the same clock and hands a single visible load across the camera boundary.
function playerParcel(sim,eye,ward){
 const j=sim.basket?.pending,a=sim.talk
 if(!j||!a||a.uid!==j.uid||a.exchange||sim.fitting)return null
 const {atan2,hypot,max,min,sin,cos,PI}=Math
 const dx=eye[0]-a.x,dy=eye[1]-a.y,dist=hypot(dx,dy)
 const angle=dist>.001?atan2(dy,dx):a.angle,c=cos(angle),s=sin(angle)
 const {base,prop}=ward.exchange(j.item),give=j.kind!=='deliver'
 const u=max(0,min(1,(sim.clock-j.start)/j.seconds))
 const elapsed=1.78*u
 const span=min(.68,max(.38,dist-.66))
 const anchor=[a.x+c*span,a.y+s*span,a.z+1.08*(a.height||1)-base]
 const hands=give?elapsed<1.12:elapsed>=.74
 const e={id:'player/'+j.start,item:j.item,kind:give?'采购':'送货',direct:true,player:true,anchor,elapsed,
  yaw:angle+PI,giver:give,holder:give===hands?'give':'receive'}
 const t=max(0,min(1,give?(elapsed-1.12)/.66:1-elapsed/.74)),p=t*t*(3-2*t)
 const near=min(.53,max(.32,dist-span)),side=.235*p
 const x=anchor[0]+(dist-span-near)*p*c-s*side,y=anchor[1]+(dist-span-near)*p*s+c*side
 const z=anchor[2]+(eye[2]-.84-base-anchor[2])*p+.125*sin(p*PI)
 return {uid:a.uid,e,prop,hands,x,y,z}
}
function duringTrade(a,e,fn){
 if(!e?.player)return fn()
 const prior=a.exchange
 try{a.exchange=e;return fn()}finally{a.exchange=prior}
}
function tradingPost(sim,card){
 const strip=document.createElement('section')
 strip.id='business';strip.hidden=true
 const style=document.createElement('style')
 style.textContent=`
 #business{position:fixed;bottom:78px;left:50%;transform:translateX(-50%);width:min(610px,95vw);text-align:center;background:linear-gradient(100deg,#101916e8,#192422ef);border-top:2px solid #d2b078;box-shadow:0 6px 25px #070d0a4f;color:#e9dfc6;padding:10px 22px 14px;z-index:8;font-size:14px}
 #business output{display:block}#business #speech{font:19px/1.9 SimSun,serif;color:#fff2d0}
 #business .jobs{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:6px}
 #business button{padding:5px 10px}#business button:disabled{opacity:.55;cursor:default}
 #business #parcel{font-size:13px;color:#baa98b}
 #business #job{color:#c2debe}
 #business progress{height:3px;display:block;margin:8px 0 0}
 #business #goThere{background:#843b28}
 @media(min-width:1100px){#business{width:370px;left:24px;transform:none;padding:13px 15px;text-align:left}#business .jobs{justify-content:flex-start}#business #speech{font-size:17px}}
 @media(max-width:840px){#business{bottom:133px;padding:6px 11px}#business #speech{font-size:16px}}
 `
 document.head.append(style)
 strip.innerHTML=`<small id="merchant"></small><output id="speech"></output><output id="parcel"></output>
 <div class="jobs"><button id="buy"></button><button id="take"></button><button id="deliver"></button><button id="goThere">前往收货处　Z</button><button id="farewell">告辞　X</button></div>
 <progress id="transfer" max="1" value="0" hidden></progress><output id="job"></output>`
 document.body.append(strip)
 const letters=sim.commissions
 let verify=null
 if(letters){
  const button=document.createElement('button')
  button.id='letter';button.hidden=true
  $('buy').before(button)
  button.onclick=()=>{
   if(strip.hidden||!sim.talk||button.disabled)return
   const r=letters.act()
   warning=r.reason;until=sim.clock+2.8
  }
  const cancel=document.createElement('button')
  cancel.id='releaseErrand';cancel.hidden=true
  cancel.textContent='撤下差事'
  cancel.onclick=()=>{
   const order=letters.status()
   if(cancel.hidden||strip.hidden||!order.canRelease||!sim.talk){verify=null;return}
   if(!verify||verify.id!==order.id||verify.who!==sim.talk||verify.time>sim.clock||verify.time+5<=sim.clock){
    verify={id:order.id,who:sim.talk,time:sim.clock}
    warning='已交付不退，在手托物仍须送达。再次点击撤下差事。'
    until=sim.clock+5
   }else{
    verify=null;warning=letters.release().reason;until=sim.clock+4
   }
  }
  $('farewell').before(cancel)
  style.textContent+=`
   #business #letter{background:#6c3228;border-color:#ceaa77;color:#fff4dc}
   #business #ledger{font:14px/1.6 "Microsoft YaHei",sans-serif;color:#dec18e}
   #business #job{min-height:1.45em}
   #business .jobs button[hidden]{display:none}
  `
  const row=document.createElement('div')
  row.id='ledger';$('speech').after(row)
 }
 const content=(key,msg)=>{const e=$(key);if(e.textContent!==msg)e.textContent=msg}
 let warning='',until=-1,previous=null
 const end=()=>{verify=null;if(sim.talk)sim.talk.replyTime=undefined;sim.talk=null;warning=''}
 function start(kind){
  if(!sim.talk)return
  const res=sim.trade(kind)
  if(res.ok){warning='';sim.talk.replyTime=0}
  else{warning=res.reason;until=sim.clock+2}
 }
 function go(){
  const p=sim.basket.parcel
  if(sim.basket.pending)return
  if(!p){
   const q=letters?.status()
   if(q?.active&&q.targetUid&&q.targetUid!==sim.closest?.uid){
    end();sim.visit(sim.byId.get(q.targetUid).biz)
   }
   return
  }
  const a=sim.byId.get(p.targetUid)
  if(a){end();sim.visit(a.biz)}
 }
 for(const k of ['buy','take','deliver'])$(k).onclick=()=>start(k)
 $('goThere').onclick=go
 $('farewell').onclick=end
 addEventListener('keydown',e=>{
  if(e.repeat||sim.fitting||$('panel').hidden)return
  if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return
  if(e.code==='KeyZ')go()
  if(e.code==='KeyB'&&letters&&sim.talk){
   // X and B may arrive before the next rendered frame. Re-read the
   // current owner, dialogue, availability and eligibility synchronously.
   update()
   if(!strip.hidden&&!$('letter').hidden)$('letter').click()
  }
  if(!sim.talk)return
  const job=({KeyC:'buy',KeyU:'take',KeyO:'deliver'})[e.code]
  if(job)start(job)
 })
 function update(){
  const a=sim.closest,b=a?.biz,h=weather.s.minutes/60,{pending,items,parcel,last}=sim.basket
  const active=a&&!air&&!$('panel').hidden&&$('guide').hidden&&!sim.book?.open
  const show=active&&sim.talk===a
  const label=active&&!show?(b.type+'  ·  '+a.name+'    '+b.open+' — '+b.close+' 时　'+(h<b.open||h>=b.close?'今日歇业':'X  招呼')):''
  if(card.textContent!==label)card.textContent=label
  card.hidden=!label;strip.hidden=!show
  if(!show){verify=null;previous=null;return}
  if(a!==previous){warning='';previous=a}
  const q=sim.offer(a)
  content('merchant',b.type+'　/　'+a.name+'　　相识 '+q.visits+' 次　往来 '+q.trust+'　　'+q.item+' 余 '+q.available)
  content('speech',q.line)
  if(letters){
   const order=letters.status(a),button=$('letter')
   button.hidden=!order.button
   if(order.button){
    content('letter',order.button+'　B')
    button.disabled=!order.ok
    if(button.title!==order.reason)button.title=order.reason
   }
   if(verify&&(!order.canRelease||order.id!==verify.id||a!==verify.who||sim.clock<verify.time))verify=null
   $('releaseErrand').hidden=!order.canRelease
   const onTask=order.phase!=='idle'
   const leg=order.phase==='offer'?order.route:order.phase==='done'?'已盖印':order.hint
   const tail=order.reason&&!pending&&order.reason!==q.reason?'　'+order.reason:''
   content('ledger',onTask?order.title+'　'+order.done+' / '+order.total+'　·　'+leg+tail:'')
  }
  content('parcel',(items.length?'行囊 · '+items.map(it=>it.item+' ×'+it.qty).join('　'):'')+
   (parcel?'　托物 · '+parcel.item+'　'+parcel.from+' → '+parcel.target:''))
  content('buy','购入'+q.item+'　C')
  content('take','捎货到'+q.target+'　U')
  content('deliver','交付'+(parcel?.item||'')+'　O')
  const here=parcel?.targetUid===a.uid
  $('take').hidden=!!parcel||!q.target
  $('deliver').hidden=!here
  $('goThere').hidden=!parcel||here
  for(const k of ['buy','take','deliver']){
   $(k).disabled=!q[k].ok
   if($(k).title!==q[k].reason)$(k).title=q[k].reason
  }
  $('transfer').hidden=!pending
  if(pending)$('transfer').value=(sim.clock-pending.start)/pending.seconds
  content('job',warning&&until>sim.clock?warning:pending?'交接中　'+pending.item:
   last?.uid===a.uid&&sim.clock-last.time<3?last.reason:q.busy?q.reason:'')
 }
 return {update,end}
}
function lightShops(sim){
 const lamps=sim.shops.filter(b=>b.lamp)
 const light=sim.lamp=new Float32Array(4)
 const rear=sim.nightLamp=new Float32Array(4)
 const street=sim.streetFire=new Float32Array(16),face=sim.streetFace=new Float32Array(16)
 const local=[],all=streetLights.map(([x,y,z,u,v,r],i)=>({x,y,z,u,v,r,i,d:0}))
 sim.lightCount=all.length
 let px=Infinity,py=Infinity
 return ()=>{
  light[3]=rear[3]=0
  street.fill(0)
  if(air||sim.fitting||daylight>.98||paramsK.has('unlit'))return
  if(!paramsK.has('noStreetLight')){
   if(hypot(px-eye[0],py-eye[1])>.6){
    px=eye[0];py=eye[1];local.length=0
    for(const v of all){
     if(abs(v.x-px)>19||abs(v.y-py)>19)continue
     v.d=hypot(v.x-px,v.y-py)
     if(v.d<19)local.push(v)
    }
    local.sort((a,b)=>a.d-b.d)
   }
   let count=0
   const threshold=min(18,local[4]?.d??18)
   for(let i=0;i<min(4,local.length);i++){
    const {x,y,z,u,v,r}=local[i],d=hypot(x-eye[0],y-eye[1])
    const glow=clamp((threshold-d)/3,0,1)*(1-daylight)**2
    if(glow<=0)continue
    street.set([x,y,z,glow*(1.12+.031*sin(sim.clock*4.81+x)+.022*sin(sim.clock*8.1-y))],4*count)
    face.set([u,v,r,0],4*count++)
   }
  }
  for(const b of lamps){
   const [x,y,z]=b.lamp
   if(abs(x-eye[0])>15||abs(y-eye[1])>15)continue
   const f=hypot(x-eye[0],y-eye[1],z-eye[2])
   const h=weather.s.minutes/60
   if(f>=14)continue
   const glow=min(1,(14-f)/4)*(1-daylight)*(.94+.022*sin(sim.clock*5.8+b.i)+.015*sin(sim.clock*11.9))
   const shop=clamp(min(h-b.open+2.05,max(b.close+1.5,21.5)-h)*3,0,1)
   if(glow*shop>light[3]){light.set(b.lamp.slice(0,3));light[3]=glow*shop}
   const atHome=glow*(.36+.32*(1-shop))
   if(atHome>rear[3]){rear.set(b.lamp.slice(3));rear[3]=atHome}
  }
 }
}
