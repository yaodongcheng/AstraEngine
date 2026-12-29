"""Write a local comparison page next to immutable Chrome captures."""
import json,sys
from pathlib import Path
root=Path(sys.argv[1])
trial=sys.argv[2]
candidate=Path(sys.argv[3]).resolve().as_uri()
base=Path(sys.argv[4]).resolve().as_uri()
def read(p):
    return json.loads((root/(p+'.json')).read_bytes())
data={}
for mode in ['still','route','run','motion','eye','bay']:
    prefix='sync-' if mode=='route' else ''
    name=prefix+trial+'-'+mode
    d=read(name+'/log')
    assert not d['errors'] and d['final']
    row={'names':list(d['shots']),'name':name,'prefix':prefix,'meta':{
        k:[s['frames'],s['resident'],s['actor']['room'],s['tri']] for k,s in d['shots'].items()}}
    if mode not in ('eye','bay'):
        row['diff']=read('resident-'+mode)
        row['before']=read('base-'+mode)
        if mode in ('run','still'): row['fine']=read('fine-'+mode)
    data[mode]=row
perf=read('perf')
html="""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>寺前町 · 整街复核</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#141819;color:#ece7dc;font:15px/1.6 system-ui,'Microsoft YaHei',sans-serif}
main{max-width:1500px;margin:auto;padding:20px 3vw}header,nav,footer{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
h1,h2{font:normal 28px STZhongsong,serif;letter-spacing:2px;margin:0 auto 0 0}
h2{font-size:21px;margin-top:22px}a,button,select{font:inherit;color:#e6c48f;background:#242b2c;border:1px solid #455050;border-radius:4px;padding:5px 11px;text-decoration:none;cursor:pointer}
a:hover,button:hover,select:hover{border-color:#d0af7b}header a:first-of-type{color:#141819;background:#e6c48f}
nav{padding:13px 0}figure{margin:0;position:relative;background:#0f1213;overflow:hidden}img{display:block;width:100%;height:auto}
#left{position:absolute;inset:0}#clip{position:absolute;inset:0;border-right:2px solid white;pointer-events:none}
#scrub{position:absolute;inset:0;opacity:0;width:100%;margin:0;cursor:ew-resize}label{color:#bed0c6}
#leftTag,#rightTag{position:absolute;top:10px;background:#000a;border-radius:3px;padding:3px 10px}
#leftTag{left:10px}#rightTag{right:10px}#note,small{display:block;color:#adc2bc;margin:10px 0}
table{width:100%;text-align:right;border-collapse:collapse;font-variant-numeric:tabular-nums}td,th{padding:6px;border-bottom:1px solid #364340}
td:first-child,th:first-child{text-align:left}section{overflow:auto}footer{margin:15px 0}p{color:#c2cdc9}
</style><main>
<header><h1>寺前町　整街复核</h1><a href="@trial?light=0">进入 R4</a><a href="@base?light=0">原版</a><a href="@trial?light=0&full">R4 全驻留</a></header>
<nav><select id="category" aria-label="路线"><option value="still">原机位 · 27</option><option value="route">进出店 · 20</option><option value="run">南街往返 · 14</option><option value="motion">木桶 · 40</option><option value="eye">平视转身</option><option value="bay">平视望入口</option></select>
<button id="prev">←</button><select id="pick" aria-label="画面"></select><button id="next">→</button>
<select id="pair" aria-label="对照"><option value="base">原版与 R4</option><option value="resident">全驻留与分页</option><option value="fine">材质远近全开与 R4</option></select>
<button id="play">连看</button><label>拖动画面分隔线</label></nav>
<figure><img id="right" alt="候选截图"><img id="left" alt="对照截图"><div id="clip"></div><span id="leftTag"></span><span id="rightTag">R4</span><input id="scrub" aria-label="对比位置" type="range" min="0" max="1000" value="500"></figure>
<small id="note"></small>
<footer><a id="openLeft" target="_blank">左图原尺寸</a><a id="openRight" target="_blank">右图原尺寸</a><a id="diff" target="_blank">绝对差值</a><a id="raw">逐帧记录</a></footer>
<h2>往返实测　4 → 8 → 4</h2>
<section><table><thead><tr><th>版本</th><th>首帧提交 s</th><th>帧时中位 ms</th><th>P95</th><th>P99</th><th>最长</th><th>GPU 中位 ms</th><th>末帧模型 MB</th></tr></thead><tbody id="results"></tbody></table></section>
<p>Chrome 离线运行，RTX 4060 Ti，1280 × 720，4× MSAA。模型只统计静态街景顶点与索引。R4 另有 22.37 MB 材质和分页源数组。截图按固定步长重放，性能独立实测。</p>
<p>按 P 进出，V 切换平视，拖动看回街面，H 隐藏面板，B 查预算。四号店转身有帘柱遮挡，一号店无路。平视为新增视角，单列展示。</p>
<footer><a href="perf.json">性能数据</a><a href="motion.json">木桶跟踪</a><a href="@trial?clean&light=0#walk">南街</a><a href="@trial?clean&light=0#shop">商屋</a><a href="@trial?clean&light=0#barrel">木桶</a></footer></main>
<script>
const data=@data,perf=@perf,$=id=>document.getElementById(id)
const category=$('category'),pick=$('pick'),pair=$('pair'),scrub=$('scrub')
let timer
function split(){
 const v=scrub.value/10
 $('left').style.clipPath='inset(0 '+(100-v)+'% 0 0)'
 $('clip').style.width=v+'%'
}
function update(){
 const m=category.value,d=data[m],key=pick.value,kind=pair.value,single=!d.diff
 const path=d.name+'/'+key+'.png'
 $('right').src=$('openRight').href=path
 $('raw').href=d.name+'/log.json'
 for(const k of ['pair','left','clip','leftTag','openLeft','diff','scrub'])$(k).hidden=single
 $('left').style.display=single?'none':'block'
 $('clip').style.display=single?'none':'block'
 let info=''
 if(!single){
  $('left').src=$('openLeft').href=d.prefix+kind+'-'+m+'/'+key+'.png'
  $('leftTag').textContent=kind==='base'?'原版':kind==='fine'?'R4 全驻留 · 远近全开':'R4 全驻留'
  $('diff').href=kind+'-diff-'+m+'/'+key+'.png'
  const a=(kind==='base'?d.before:kind==='fine'?d.fine:d.diff)[key]
  info='　差异 '+a.changed.toLocaleString()+' 像素　最大通道差 '+a.peak
 }
 const [f,b,r,t]=d.meta[key]
 $('note').textContent=(pick.selectedIndex+1)+' / '+d.names.length+'　帧 '+f+'　'+(r?'店内 '+r:'室外')+'　主视图模型 '+t.toLocaleString()+' 面　模型缓冲 '+(b/1e6).toFixed(2)+' MB'+info
 split()
}
function fill(){
 pair.options[2].disabled=!data[category.value].fine
 if(pair.selectedIndex===2&&pair.options[2].disabled)pair.selectedIndex=0
 pick.replaceChildren(...data[category.value].names.map(k=>new Option(k,k)))
 update()
}
function step(n){pick.selectedIndex=(pick.selectedIndex+n+pick.length)%pick.length;update()}
category.onchange=fill;pick.onchange=pair.onchange=update;scrub.oninput=split
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('play').onclick=()=>{if(timer){clearInterval(timer);timer=null}else timer=setInterval(()=>step(1),category.value==='motion'?140:1300)
 $('play').textContent=timer?'暂停':'连看'}
for(const [k,a] of Object.entries(perf)){
 const tr=$('results').insertRow()
 for(const x of [k==='base'?'原版':k==='resident'?'全驻留':'R4 分页',(a.first/1000).toFixed(2),...a.frame,a.gpu?.[0]??'—',(a.end/1e6).toFixed(2)])tr.insertCell().textContent=x
}
fill();pick.value='shop';update()
</script></html>"""
with (root/'index.html').open('x',encoding='utf8') as f:
    f.write(html.replace('@trial',candidate).replace('@base',base).replace('@data',json.dumps(data)).replace('@perf',json.dumps(perf)))
