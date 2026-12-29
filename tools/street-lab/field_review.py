"""Offline wipe between synchronized captures. Does not rewrite earlier evidence."""
from metrics import root,log,barrel,perf
from pathlib import Path
import json,sys,hashlib

page=Path(sys.argv[2]).resolve()
modes=['still','route','bay','run','motion']
versions=['r4','r5']
data={v:dict(perf=perf(v+'-perf'),motion=barrel(v+'-motion')) for v in versions}
assert hashlib.sha256(page.read_bytes()).hexdigest()==data['r5']['perf']['sha']
data['extra']=log('r5-perf')['extra']
data['diff']={}
for ref,series in [('r4',modes),('full5',['still','run'])]:
    for m in series:
        for name in (ref,'r5'):
            folder=('sync-' if m=='route' else '')+name+'-'+m
            assert log(folder)['sha']==data['r5' if name=='full5' else name]['perf']['sha']
        key=ref+'-'+m
        data['diff'][key]=json.loads((root/(key+'.json')).read_bytes())
with (root/'r5-metrics.json').open('x',encoding='utf8') as f:
    json.dump(data,f,indent=2)
html="""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>寺前町 · 街面与檐下</title>
<style>
:root{color-scheme:dark;--gold:#e2b880}*{box-sizing:border-box}
body{background:#161817;color:#e6e3d8;font:14px/1.6 system-ui;margin:2vh auto;width:min(96%,1550px)}
nav,footer{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 0}
h1{font-size:19px;margin:0 auto 0 0;font-weight:500;letter-spacing:.08em}
a{color:var(--gold);text-decoration:none}
select,button,nav a{background:#2b302e;border:1px solid #52504a;border-radius:5px;padding:7px 12px;cursor:pointer;font:inherit}
figure{position:relative;margin:0 auto;background:#101110;max-width:calc(105vh);touch-action:none;cursor:ew-resize}
img{width:100%;display:block}#left{position:absolute;inset:0;clip-path:inset(0 50% 0 0)}
i{position:absolute;top:0;bottom:0;width:1px;background:#ffedc0;left:50%}
b{position:absolute;top:12px;background:#101210cf;padding:3px 11px;font-weight:500}
#l{left:12px}#r{right:12px}input{accent-color:var(--gold);flex:1;min-width:140px}
p,small{color:#bab9af}small{font-size:13px}strong{color:#e9d8be}#notes{margin-top:14px}
</style>
<nav><h1>寺前町　/　街面与檐下</h1><select id="series" aria-label="路线">
<option value="still">原机位 · 27</option><option value="route">随行进出 · 20</option>
<option value="bay">平视回望 · 18</option><option value="run">跑街往返 · 14</option>
<option value="motion">木桶运动 · 40</option></select>
<button id="prev">←</button><select id="pose" aria-label="画面"></select><button id="next">→</button>
<a href="LAUNCH">进入 R5 南街 ↗</a></nav>
<figure id="frame"><img id="right" alt="R5"><img id="left" alt="R4"><i></i>
<b id="l">R4</b><b id="r">R5</b></figure>
<footer><a id="old" target="_blank">R4 原图</a><input id="wipe" aria-label="划分比例" type="range" value="50">
<a id="fresh" target="_blank">R5 原图</a>　<a id="diff" target="_blank">绝对差值</a>　<a href="r5-metrics.json">原始指标</a></footer>
<strong id="notes"></strong>
<p>固定机位、太阳和天气输入。R5 调整了云量映射、遮光、空气与湿泥响应，补了可投影的路边细节。花布近看模糊，四号店随行回头被帘柱挡住，一号店寻路失败。平视回望单列。</p>
<small id="cost"></small>
<script>
const data=DATA,$=s=>document.querySelector(s),series=$('#series'),pose=$('#pose'),wipe=$('#wipe')
function render(){
 const m=series.value,k=pose.value,dir=m==='route'?'sync-':''
 $('#left').src=$('#old').href=dir+'r4-'+m+'/'+k+'.png'
 $('#right').src=$('#fresh').href=dir+'r5-'+m+'/'+k+'.png'
 $('#diff').href='r4-diff-'+m+'/'+k+'.png'
 const stats=data.diff['r4-'+m][k],full=data.diff['full5-'+m]?.[k]
 $('#notes').textContent=k+'　·　平均通道差 '+stats.mean+' / 255'+(full?'　·　R5 分页与常驻差异 '+full.changed+' 像素':'')
}
function load(){
 pose.replaceChildren(...Object.keys(data.diff['r4-'+series.value]).map(k=>new Option(k,k)))
 if(series.value==='still')pose.value='walk'
 render()
}
function slide(){
 $('i').style.left=wipe.value+'%'
 $('#left').style.clipPath='inset(0 '+(100-wipe.value)+'% 0 0)'
}
$('#frame').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);move(e)}
function move(e){let b=e.currentTarget.getBoundingClientRect();wipe.value=100*(e.clientX-b.x)/b.width;slide()}
$('#frame').onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))move(e)}
$('#frame').ondragstart=()=>false
wipe.oninput=slide
series.onchange=load;pose.onchange=render
function step(d){pose.selectedIndex=(pose.selectedIndex+d+pose.length)%pose.length;render()}
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1)
const pair=f=>[data.r4,data.r5].map(f).join(' → ')
$('#cost').textContent='独立实时往返　GPU 中位耗时 '+pair(v=>v.perf.gpu?.[0]??"未测")+' ms　·　帧间隔 P95 '+pair(v=>v.perf.frame[1])+' ms　·　木桶上箍 40 帧相邻灰度差 P95 '+pair(v=>v.motion.all.upper.p95)+'　·　新增侧向深度与路边网格约 '+((data.extra.skyDepthBytes+data.extra.verge.bytes)/1e6).toFixed(2)+' MB'
load()
</script></html>"""
with (root/'r5.html').open('x',encoding='utf8') as f:
    f.write(html.replace('LAUNCH',page.with_name('Street.html').as_uri()).replace('DATA',json.dumps(data)))
