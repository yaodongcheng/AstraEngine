// Enter the ordinary street view directly. The original tour, diagnostics,
// guide, map and resident ledger remain available without reloading.
function streetHUD(sim){
 const panel=$('panel'),style=document.createElement('style')
 statusLine.id='cityStatus'
 card.id='shopPrompt'
 style.textContent=`
 body.walkKyoto #bar,body.walkKyoto #panel>header,body.walkKyoto #help,body.walkKyoto #cityStatus{display:none!important}
 #wayfarer{position:absolute;top:0;left:0;color:#f6ecd2;text-shadow:0 2px 4px #100b06,0 0 15px #18140fec;padding:22px 104px 40px 30px;background:radial-gradient(ellipse at 10% 2%,#0e1416a6 0%,transparent 70%);z-index:4;pointer-events:none}
 #wayfarer .name{display:flex;align-items:center;gap:13px;font:20px/1.25 SimSun,serif;letter-spacing:.13em}
 #wayfarer .seal{background:#843626ed;border:1px solid #dfc194;color:#ffe9be;display:inline-block;font:16px/23px SimSun,serif;text-align:center;width:23px;letter-spacing:0;box-shadow:0 0 0 2px #843626b5;transform:rotate(-3deg)}
 #journeyHour{display:block;margin:7px 0 0 38px;font:13px/1.6 'Microsoft YaHei',sans-serif;color:#edddbb;letter-spacing:.09em}
 #journeyTrack{display:block;white-space:pre-line;margin:7px 0 0 38px;font:15px/1.62 SimSun,serif}
 #footBar{position:absolute;display:flex;align-items:center;left:23px;bottom:19px;gap:10px;z-index:7}
 #footBar[hidden]{display:none}
 #footBar button{background:linear-gradient(90deg,#141613a8,#16181354);border:0;border-bottom:1px solid #ceb88b99;border-radius:0;color:#fff1d1;font:13px/1.8 'Microsoft YaHei',sans-serif;text-shadow:0 1px 4px #000;padding:4px 10px}
 #footBar button:hover,#footBar button:focus-visible{background:#40241cdd;border-color:#f7cb8b}
 #footBar kbd{color:#f7d496;margin-right:7px;font:14px Consolas,monospace}
 body.walkKyoto #locator{transform-origin:right top;transform:scale(.78);opacity:.92;right:22px!important;top:20px!important}
 body.walkKyoto #inEarshot{bottom:58px}
 body.walkKyoto #business{bottom:60px}
 body.walkKyoto #shopPrompt{bottom:59px!important}
 body.walkKyoto #profile{bottom:65px}
 body.walkKyoto #residents{top:22px;max-height:calc(100dvh - 104px)}
 body.walkKyoto #waypost{max-width:46vw;font-size:14px}
 #walkBack{position:absolute;right:18px;bottom:80px;z-index:8}
 #tripIntro{pointer-events:none;position:absolute;max-width:80vw;bottom:74px;left:50%;transform:translateX(-50%);padding:11px 42px;background:linear-gradient(90deg,transparent,#151712cf 14%,#151712cf 86%,transparent);text-shadow:0 2px 3px #000;color:#fff1d6;font:15px/1.6 SimSun,serif;text-align:center;white-space:nowrap;transition:opacity .42s}
 @media(max-width:860px){
  #wayfarer{padding:12px 30px 12px 13px}
  #wayfarer .name{font-size:16px}
  #journeyHour,#journeyTrack{margin:5px 0 0 0;font-size:13px}
  #footBar{gap:5px;bottom:10px;left:9px}
  #footBar button{padding:3px 5px;font-size:12px}
  #footBar kbd{font-size:12px;margin-right:3px}
  #tripIntro{font-size:13px;padding:7px 19px;bottom:53px;white-space:normal}
  body.walkKyoto #locator{top:10px!important;right:9px!important;transform:scale(.7)}
  body.walkKyoto #waypost{top:104px;max-width:85vw}
  body.walkKyoto #inEarshot{bottom:48px}
  body.walkKyoto #business{bottom:49px}
  body.walkKyoto #residents{max-height:calc(100dvh - 82px)}
 }`
 document.head.append(style)
 const ui=document.createElement('div')
 ui.innerHTML=`<div id="wayfarer"><div class="name"><span class="seal">京</span><span id="journeyZone"></span></div><span id="journeyHour"></span><span id="journeyTrack"></span></div>
 <div id="footBar"><button id="journeyBook"><kbd>L</kbd>町人录</button><button id="journeyShop"><kbd>J</kbd>访店</button><button id="journeyMap"><kbd>M</kbd>舆图</button><button id="journeyMore"><kbd>F2</kbd>更多</button></div>
 <button id="walkBack">回到街景　F2</button>
 <div id="tripIntro">WASD 行走　拖动环视　X 招呼　H 净景</div>`
 panel.append(ui)
 let simple=false,init=sim.clock
 const mode=on=>{
  simple=on
  document.body.classList.toggle('walkKyoto',simple)
  $('walkBack').hidden=simple
  $('footBar').hidden=!simple
  $('wayfarer').hidden=!simple
  $('tripIntro').hidden=!simple||init<0
 }
 $('journeyBook').onclick=()=>$('book').click()
 $('journeyShop').onclick=()=>{sim.book?.show(false);$('guide').hidden=true;sim.counter.end();sim.visit(shopIdx=(shopIdx+1)%sim.eight.length)}
 $('journeyMap').onclick=()=>{sim.book?.show(false);$('atlas').click()}
 $('journeyMore').onclick=()=>mode(false)
 $('walkBack').onclick=()=>mode(true)
 addEventListener('keydown',e=>{
  if(e.code==='F2'&&!e.repeat){e.preventDefault();panel.hidden=false;mode(!simple)}
 },true)
 mode(true)
 const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text}
 return ()=>{
  if(!simple||panel.hidden||stats.frames%6)return
  const guide=!$('guide').hidden,book=sim.book.open
  $('wayfarer').hidden=book||guide
  $('footBar').hidden=guide
  const focus=sim.trail||sim.observer
  const m=weather.s.minutes
  const hour=String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0')
  const where=$('locator')?.lastElementChild?.textContent
  set('journeyZone',where||'京之町')
  set('journeyHour',hour+'　'+['阴','晴','雨','雪'][weather.index])
  const row=focus?[focus.name,focus.activity||focus.action].filter(Boolean).join('　'):''
  const parcel=sim.basket?.parcel
  const job=sim.commissions?.status()
  const tracking=job?.active?job.title+'　'+job.done+' / '+job.total+'\n'+job.hint:parcel?parcel.item+'　送往'+parcel.target:''
  set('journeyTrack',row+(row&&tracking?'\n':'')+tracking)
  if(init>=0&&(book||guide||focus||sim.talk||sim.closest||!$('inEarshot').hidden||sim.clock-init>6)){
   $('tripIntro').style.opacity='0';init=-1
  }
 }
}
