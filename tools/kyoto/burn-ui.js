const burn=createFire(gl,program,bind,city,fireModules)
const brigade=makeBrigade(gl,program,burn,ground,fireModules.twoBoneIK)
const firstFire=views.length
for(let shot of [
 ['本堂 · 庭前',181,371,197,342,7.5],
 ['南门 · 壕桥',213.5,392.1,198,386,2.9,1.47],
 ['门前 · 町屋',175,394,208,402,4.5,1.88],
 ['下京 · 火场',105,395,205,369,9,41],
 ['四条 · 远烟',192,457,200,365,13,1.9],
 ['二条 · 南望',360,206,197,352,8,33],
 ['井边 · 汲水',200.35,426.7,197.78,428.42,1.06,1.68],
 ['町巷 · 运水',196.1,419.2,200,420.6,1.03,1.39],
 ['屋后 · 泼水',198.4,418.1,202.2,414.5,1.46,1.67],
 ['井巷 · 全景',190,435,198,416,1.9,7.5],
 ['本堂 · 柱廊',190,358,192,349.5,2.61,4.3],
 ['本堂 · 侧望',182,352,193,349.5,2.5,2.4],
 ['本堂 · 阶前',195,357,197,349,2.45,3.2]
]){
 views.push(shot);choose.add(new Option(views.length+'　'+shot[0],views.length-1))
}
if(params.has('west')){
 views.push(['西街 · 町屋',106.2,396,112.4,402.2,1.8,2.2])
 choose.add(new Option(views.length+'　西街 · 町屋',views.length-1))
}
const incidentUI=document.createElement('section')
incidentUI.id='incident'
incidentUI.innerHTML='<style>#incident{position:fixed;left:16px;bottom:64px;pointer-events:auto;background:#171915e8;border:1px solid #a88855;border-radius:4px;padding:10px 12px;color:#ffebc7;font:14px SimSun,serif;max-width:calc(100vw - 62px)}#incident b{font-size:16px;letter-spacing:1px}#incident>div{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#incident button{height:29px;font:14px SimSun,serif;border-radius:2px;padding:4px 9px}#incident button:hover,#incident button[aria-pressed=true]{background:#873720}#incident input{width:100%;display:block;margin:10px 0;accent-color:#df843d;cursor:pointer}#incident output{color:#e6ba78;margin-left:auto}#panel #help,#visitFire{display:none}@media(max-width:760px){#incident{bottom:102px}#incident button{font-size:12px;padding:2px 5px}}</style><div><b>天正十年 · 六月二日</b><output id="reading"></output></div><input aria-label="火势进程" type="range" min="0" max="98" value="0" step=".1" id="fireTime"><div><button id="startFire">从头看</button><button id="stopFire">暂停</button><button id="saveStreet">居民救火</button><button id="showHouses">町屋</button><button id="here">点燃最近建筑</button><button id="defaultFire">本堂起火</button><button id="showGate">看救火</button><button id="showCity">俯瞰</button></div>'
$('panel').append(incidentUI)
document.querySelector('#panel header b').textContent='本能寺之变'
for(let id of ['road','join','shopTour','tour'])$(id).hidden=true
visit.id='visitFire';$('practice').textContent='本堂';$('practice').onclick=()=>go(firstFire)
$('showGate').onclick=()=>{cinema=true;burn.ignite();if(burn.report().waterAt!==0)burn.wet();burn.seek(15)}
$('here').onclick=()=>{cinema=false;burn.ignite(burn.nearest(eye[0]+211,260-eye[1]))}
$('defaultFire').onclick=()=>{cinema=false;burn.ignite();go(firstFire)}
$('showHouses').onclick=()=>go(firstFire+2)
$('showCity').onclick=()=>go(firstFire+3)
$('startFire').onclick=()=>burn.reset()
$('stopFire').onclick=()=>burn.report().time>=98?burn.reset():burn.toggle()
$('fireTime').oninput=()=>burn.seek(+$('fireTime').value)
$('saveStreet').onclick=()=>burn.wet()
if(params.has('ignite')&&burn.sites[+params.get('ignite')])burn.ignite(+params.get('ignite'))
burn.seek(params.has('at')?Number(params.get('at'))||0:31)
if(params.has('still'))burn.toggle()
$('saveStreet').title='开关整段居民救火行动，同一时刻对照火场'
let cinema=params.has('watch')
for(let e of ['pointerdown','keydown'])window.addEventListener(e,ev=>{if(ev.target===canvas||ev.target===choose||ev.type==='keydown'||['practice','showHouses','showCity','tour','fly','startFire','fireTime'].includes(ev.target.id))cinema=false},true)
function fireStep(dt){
 burn.advance(dt,eye)
 let s=burn.report(),t=s.time
 if(cinema){
 const id=firstFire+(t<15?0:t<21.2?6:t<22.8?7:t<24?9:t<33?1:t<44?3:t<52?6:9)
 if(id!==current)go(id)
 }
 const write=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text}
 if(abs(+$('fireTime').value-t)>.08)$('fireTime').value=t
 write('reading',s.label+' #'+s.origin+'　'+Math.floor(t)+' 秒　着火 '+s.burning+' 栋'+'　已泼 '+s.buckets+' 桶　'+(stats.fps||'—')+' FPS')
 const on=s.waterAt===0
 if($('saveStreet').getAttribute('aria-pressed')!==String(on))$('saveStreet').setAttribute('aria-pressed',String(on))
 write('saveStreet',on?'救火 · 开':'救火 · 关')
 write('stopFire',t>=98?'重播':s.playing?'暂停':'继续')
 incidentUI.hidden=!$('guide').hidden
}
window.fireStudy=burn
