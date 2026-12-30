// Two same-build comparisons in the full city. Display whole frames and all
// sample times. The NPC and camera positions may differ as the world advances.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {page,table}=require('./report.cjs')
const [dir,id]=process.argv.slice(2)
function section(group,caption,folders,legend,cols,stats,flag){
 const runs=folders.map(f=>JSON.parse(fs.readFileSync(path.join(dir,f,'report.json'))))
 const timings=runs.map(r=>r.frames.map(q=>q.id))
 assert.deepEqual(...timings)
 assert.equal(runs[0].query+'&'+flag,runs[1].query)
 const photos=folders.map((f,i)=>timings[i].map(name=>{
  const file=f+'/'+name+'.jpg'
  assert(fs.statSync(path.join(dir,file)).size>3000)
  return file
 }))
 const data=runs.map((r,i)=>{
  assert(!r.checkFailure&&!r.errors.length)
  return ['<a href="'+folders[i]+'/report.json">'+legend[i]+'</a>',...stats(r)]
 })
 return '<h2>'+group+'</h2><p>'+caption+'</p>'+table('原始数据|'+cols,data)+
  '<section><article>'+legend.map((s,i)=>'<figure><figcaption>'+s+'</figcaption><a href="'+photos[i][0]+'"><img src="'+photos[i][0]+'" alt="'+s+'"></a></figure>').join('')+'</article>'+
  '<label>目标时间　<output></output><input type="range" min="0" value="0" step="1" max="'+(timings[0].length-1)+'"></label><nav>'+timings[0].map((n,j)=>'<button data-files="'+photos.map(p=>p[j]).join(',')+'">'+n.slice(1)+' s</button>').join('')+'</nav></section>'
}
const sky=section('从阴云到落雨','跟随 R60800 走向木桥。第 6 秒请求落雨，第 24 秒请求放晴。亮度是天气系统里的日光系数。两次实拍独立计时。',['steady','cloud'],['即时切换','云雨渐变'],'记录帧|单帧亮度变化最大值|开伞起 s|完全展开 s|收伞起 s|收好 s',r=>[
 r.sky.length,r.maxStep.toFixed(5),...['opening','open','closing','folded'].map(k=>r.changes.findLast(q=>q.parasol===k).time.toFixed(2))
],'front')
const orbit=section('跟送货人进染布铺','同一居民 R10020。树干遮挡按镜头至人物平面线段是否穿过树干圆柱计时，不涵盖树叶、行人或墙体。最近距离为镜头与居民的平面距离。',['regular','orbit'],['跟随原版','跟随避树'],'记录帧|树干相交 s|额外偏移 s|最近距离 m|入铺 s|成交 s',r=>{
 const q=r.summary
 return [q.count,...[q.tree,q.shift,q.minimum,q.first,q.paid].map(x=>x.toFixed(3))]
},'treeLens')
const ui=`<style>article{display:grid;grid-template-columns:1fr 1fr;gap:8px}figure{margin:0}img,input{width:100%}input{accent-color:#c49d5a}button{color:#f0e1c7;border:1px solid #8c785758;background:#202321;padding:6px;margin:2px;cursor:pointer}button[aria-pressed=true]{color:#15201e;background:#ddb87c}@media(max-width:680px){article{grid-template-columns:1fr}}</style><script>
for(const part of document.querySelectorAll('section')){
 const bar=part.querySelector('input'),links=[...part.querySelectorAll('a')],btns=[...part.querySelectorAll('button')]
 const update=n=>{
  const b=btns[n]
  bar.value=n
  part.querySelector('output').textContent=b.innerText
  btns.forEach(x=>x.setAttribute('aria-pressed',x===b))
  b.dataset.files.split(',').forEach((src,i)=>{links[i].href=src;links[i].firstChild.src=src})
 }
 btns.forEach((b,j)=>b.onclick=()=>update(j))
 bar.oninput=()=>update(+bar.value)
 update(0)
}
</script>`
const html=page('京之町 · 同一路段，两次实拍','<p>拖动时间条或点击秒数对照。点击画面可打开原图。各时间为请求拍摄的场景秒数，实际截图和模拟更新有少量先后差异。</p>'+sky+orbit+ui)
fs.writeFileSync(path.join(dir,id+'.html'),html,{flag:'wx'})
