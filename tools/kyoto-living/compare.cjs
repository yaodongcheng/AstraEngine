// Pair two complete fixed-city matrices. No extrapolation from a sparse run.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [root,before='n1',after='r24',tag='compare']=process.argv.slice(2)
const read=(...p)=>JSON.parse(fs.readFileSync(path.join(root,...p),'utf8'))
const modes=['still','pose','walk','life'],levels=['0','1','10','30','50','100','150','200','all']
const rows=[],hardware=new Set()
for(const version of [before,after]){
 const data=read(version,'full.json')
 const sha=read(version,'sources.json').reports[0].sha
 assert.equal(data.length,72)
 for(const mode of modes)for(const w of [1280,1920])for(const n of levels){
  const r=data.find(d=>d.mode===mode&&d.w===w&&d.n===n)
  assert(r,version+' '+[mode,w,n])
  const meta=read(version,r.run,w+'-meta.json')
  assert.equal(meta.msaa,4);assert.equal(meta.sha,sha)
  hardware.add(meta.browser+' '+meta.device)
  const {summary:s}=r,{ms:k}=s
  assert.deepEqual(r.eye,data[0].eye);assert.deepEqual(r.eye,rows[0]?.eye||r.eye)
  const row={version,mode,w,n,eye:r.eye,uri:'../'+version+'/'+r.run+'/'+r.sample,
   logic:k.logic.max,visible:k.visible.max,walk:k.walking.max,seconds:k.dt.mean*k.dt.n/1000,
   frames:k.dt.n,fps:s.fps,low:s.low,p95:k.dt.p95,p99:k.dt.p99,worst:k.dt.max,over:k.dt.over,late:k.dt.over17,
   cpu:k.cpu.p95,gpu:s.gpu.p95,samples:s.gpu.n,gpuMean:s.gpu.mean,ai:k.ai.p95,pose:k.pose.p95,
   draws:k.draws.max,tri:k.peopleTri.max/1e6}
  if(n!=='all')assert.equal(row.logic,Number(n))
  assert(Object.values(row).every(x=>typeof x==='string'||Array.isArray(x)||Number.isFinite(x)))
  rows.push(row)
 }
}
assert.equal(hardware.size,1)
function display(data,old,latest){
 const el=id=>document.getElementById(id)
 const fmt=x=>x.toFixed(2)
 function draw(){
  const mode=el('mode').value,w=+el('size').value,key=el('value').value
  const samples=data.filter(a=>a.mode===mode&&a.w===w)
  const a=samples.slice(0,9),b=samples.slice(9)
  const time=['gpu','cpu','p95','p99','worst','gpuMean'].includes(key)
  const limit=time?1000/60:0,max=1.14*Math.max(limit,...samples.map(q=>q[key]))
  const bar=(v,type)=>'<span class="bar '+type+'"><i style="width:'+100*v/max+'%"></i><strong>'+fmt(v)+'</strong></span>'
  el('chart').innerHTML=b.map((r,i)=>'<section><label>'+(r.n==='all'?'全城':r.n)+'</label><div class="bars">'+(time?'<b style="left:'+100*limit/max+'%"></b>':'')+bar(a[i][key],'old')+bar(r[key],'now')+'</div></section>').join('')
  el('unit').textContent=el('value').selectedOptions[0].textContent+(time?'　虚线标出每帧 16.67 ms':'')
  const line=r=>'<tr class="'+(r.version===latest?'current':'')+'"><td><a href="'+r.uri+'">'+r.version.toUpperCase()+' · '+(r.n==='all'?'全城':r.n)+'</a></td>'+
   [r.logic,r.visible,r.walk,fmt(r.seconds),fmt(r.fps),fmt(r.low),fmt(r.p95),fmt(r.p99),fmt(r.worst),r.over+'/'+r.frames,r.late,fmt(r.cpu),fmt(r.gpu),r.samples,fmt(r.ai),fmt(r.pose),r.draws,fmt(r.tri)].map(x=>'<td>'+x+'</td>').join('')+'</tr>'
  el('num').innerHTML=b.map((v,i)=>line(a[i])+line(v)).join('')
  const last=b.at(-1),prev=a.at(-1),bad=b.reduce((l,r)=>l.worst>r.worst?l:r)
  el('prompt').textContent='全城逻辑人数从 '+prev.logic+' 到 '+last.logic+'，可见峰值从 '+prev.visible+' 到 '+last.visible+'。'+latest.toUpperCase()+' 此组最慢一帧 '+fmt(bad.worst)+' ms，见'+(bad.n==='all'?'全城':bad.n+' 人')+'档。全城 '+last.frames+' 帧中有 '+last.late+' 帧超过 17 ms。'
 }
 for(const node of document.querySelectorAll('select'))node.onchange=draw
 draw()
}
const top=before.toUpperCase(),next=after.toUpperCase()
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>四条市 · 人群负载</title><style>'+
'body{margin:4% auto;width:91%;max-width:1200px;background:#111b1b;color:#c5d3cc;font:15px/1.8 system-ui;font-variant-numeric:tabular-nums}h1,h2{color:#f4e4c4;font-family:SimSun,serif;letter-spacing:.08em}a,.now{color:#efc381}select{font:inherit;background:#263737;border:1px solid #53625d;color:#fff1d4;padding:.25em;margin:3px}section{display:flex;align-items:center;border-top:1px solid #9cb5a023;padding:4px}label{width:3em}.bars{position:relative;flex:1;margin-right:2.2em}.bar{display:flex;align-items:center;gap:.4em;font-size:13px;line-height:16px}.bar i{background:currentColor;height:7px}.old{color:#94b5b7}.bars b{position:absolute;border-left:1px dashed #d1d8ce88;height:100%}article{background:#1b2928;padding:12px 2%;margin:20px 0}aside{overflow:auto;max-height:80vh}table{border-spacing:0;white-space:nowrap;font-size:14px}td,th{text-align:right;padding:6px 10px}th{position:sticky;top:0;background:#374646}td:first-child,th:first-child{position:sticky;left:0;background:#1c2a29;text-align:left}th:first-child{z-index:2}tr.current{background:#f7d3990d;color:#f4e4c4}p{max-width:930px}small{overflow-wrap:anywhere}</style>'+
'<a href="../index.html">← 京之町</a>　 / 　<a href="../'+before+'/full.html">'+top+' 分项</a>　 / 　<a href="full.html">'+next+' 分项</a><h1>四条市 · 人群负载</h1>'+
'<p>同一街口、同一台电脑，4×MSAA。两个版本的模型、居民总数、经营内容、命令提交时机和采样时长可能不同，不能据此单独归因于优化。固定人数档也请核对实际可见峰值。</p>'+
'<select aria-label="分辨率" id="size"><option value="1920">1080p</option><option value="1280">720p</option></select><select aria-label="模式" id="mode"><option value="life">完整生活</option><option value="walk">移动避障</option><option value="pose">原地动作</option><option value="still">静立</option></select>'+
'<select aria-label="指标" id="value">'+Object.entries({gpu:'GPU P95 · ms',cpu:'CPU P95 · ms',gpuMean:'GPU 平均 · ms',low:'1% Low · FPS',fps:'平均 FPS',p95:'帧 P95 · ms',p99:'帧 P99 · ms',worst:'最慢帧 · ms',visible:'可见人数峰值',tri:'人物三角峰值 · 百万'}).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select>'+
'<article><span class="old">上　'+top+'</span>　　 <span class="now">下　'+next+'</span>　　 <span id="unit"></span><p id="prompt" aria-live="polite"></p><div id="chart"></div></article>'+
'<h2>逐档核对</h2><p>点版本名查看逐帧数据。各耗时与 AI、动画、CPU、GPU 的 P95 用毫秒表示。严格超预算按每秒 60 帧计算。GPU 异步查询与屏幕刷新时间分开计量。零人仍加载人物资源。</p>'+
'<aside><table><thead><tr>'+('版本与档位|逻辑|可见峰|行走峰|秒|FPS|1% Low|帧 P95|帧 P99|最慢|超预算/帧|超过 17 ms|CPU|GPU|GPU 样本|AI|动画|调用峰|人物百万三角峰').split('|').map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody id="num"></tbody></table></aside><small>Chrome '+[...hardware][0]+'</small>'+
'<script>('+display.toString()+')('+JSON.stringify(rows)+','+JSON.stringify(before)+','+JSON.stringify(after)+')</script></html>'
fs.writeFileSync(path.join(root,after,tag+'.html'),html,{flag:'wx'})
