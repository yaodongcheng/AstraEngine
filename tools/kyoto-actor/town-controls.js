function townControls(sim,manifest,dock){
 const a=sim.actor,box=document.createElement('section')
 box.id='townClips'
 box.innerHTML=`<style>
 #townClips{position:fixed;z-index:24;top:18px;left:18px;background:#111917eb;color:#f4eddf;border:1px solid #e1ca9638;padding:14px 16px;border-radius:7px;box-shadow:0 5px 24px #0004;font:13px "Microsoft YaHei",sans-serif;width:min(255px,78vw)}
 #townClips header,#townClips footer{position:static;display:flex;align-items:center;justify-content:space-between;gap:4px;padding:0;margin:0;background:none;width:auto;white-space:nowrap}
 #townClips header{font-size:15px;letter-spacing:1px}
 #townClips small{color:#d7b883;font:12px Consolas,monospace}
 #townClips button,#townClips select{background:#24302f;color:inherit;border:1px solid #f0e9d51c;border-radius:4px;font:inherit;padding:6px;cursor:pointer}
 #townClips select{width:100%;margin:12px 0 8px}
 #townClips button:hover{background:#384642}
 #townClips input{width:100%;margin:4px 0 10px;accent-color:#dabc8b}
 #townClips output{color:#dac69f;display:block;margin-top:9px;font-size:12px}
 #townClips button:disabled,#townClips input:disabled{opacity:.4;cursor:default}
 #castDock:has(~#townClips) {bottom:12px}
 @media(max-width:1120px){#castDock:has(~#townClips) button{padding:6px 7px;font-size:12px}}
 </style><header>京之町 · 市井动作<small>共 49 段</small></header>
 <select aria-label="市井动作" id="townSelect"><option value="">随行为播放</option></select>
 <input type="range" min="0" max="1" step=".001" aria-label="动作进度" disabled>
 <footer><button>上一段</button><button>暂停</button><button>下一段</button><button>随行为</button></footer>
 <output></output>`
 document.body.append(box)
 const select=box.querySelector('select'),scrub=box.querySelector('input'),note=box.querySelector('output')
 const [prev,pause,next,auto]=box.querySelectorAll('button')
 const groups=new Map(),byName=new Map()
 for(const clip of manifest.clips){
  if(!groups.has(clip.category)){
   const group=document.createElement('optgroup')
   group.label=clip.category;select.append(group);groups.set(clip.category,group)
  }
  groups.get(clip.category).append(new Option([clip.name,...clip.aliases].join(' / '),clip.name))
  for(const label of [clip.name,...clip.aliases])byName.set(label,clip)
 }
 let clip,paused=false
 function play(label){
  if(clip||label)sim.replyTime=-1
  clip=byName.get(label)
  a.motion=clip?.name;a.motionTime=0;paused=false
  select.value=a.motion||''
  pause.textContent='暂停';scrub.value=0
  pause.disabled=scrub.disabled=auto.disabled=!clip
  if(clip){
   sim.path.length=0;sim.following=false;a.speed=a.strength=0
   sim.frame(['开门','关门'].includes(a.motion)?'rear':'body')
  }
 }
 function shift(d){
  const n=select.options.length-1
  const i=select.selectedIndex|| (d<0?1:n)
  play(select.options[1+(i-1+n+d)%n].value)
 }
 prev.onclick=()=>shift(-1);next.onclick=()=>shift(1)
 auto.onclick=()=>play('')
 dock.addEventListener('click',e=>{
  if(['C','X','B'].includes(e.target.title))play('')
 },true)
 select.onchange=()=>{play(select.value);select.blur()}
 pause.onclick=()=>{paused=!paused;pause.textContent=paused?'继续':'暂停'}
 scrub.oninput=()=>{if(!paused)pause.click();a.motionTime=Math.min(.999999,+scrub.value)*clip.duration}
 const tick=sim.tick
 sim.tick=dt=>{
  if(!clip)tick(dt)
  else{
   sim.clock+=dt
   if(!paused)a.motionTime=(a.motionTime+dt)%clip.duration
   // Fit three existing reply phrases into the 5.2 s take. Pausing or
   // scrubbing the take must also hold or seek the mouth.
   if(clip.name==='交谈')sim.replyTime=a.motionTime%(clip.duration/3)
   scrub.value=a.motionTime/clip.duration
  }
  box.hidden=dock.hidden
  const label=clip?.name||a.libraryClip||'静立'
  const text=clip?label+'　'+a.motionTime.toFixed(2)+' / '+clip.duration.toFixed(2)+' 秒':label+'　·　C 往返米铺　X 行礼'
  if(note.textContent!==text)note.textContent=text
 }
 addEventListener('keydown',e=>{
  if(e.repeat||e.target===select)return
  if(['KeyC','KeyX','KeyB','KeyV','KeyZ'].includes(e.code))play('')
 },true)
 const initial=paramsK.get('motion')||''
 play(initial)
}
