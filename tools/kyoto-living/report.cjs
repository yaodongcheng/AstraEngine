const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [dir,name='report',runs='matrix']=process.argv.slice(2)
const root=path.resolve(dir)
const read=x=>JSON.parse(fs.readFileSync(path.join(root,x),'utf8'))
const save=(f,s)=>fs.writeFileSync(path.join(root,f),s,{flag:'wx'})
const correct=read('sources.json').reports[0].sha
const row=items=>'<tr>'+items.map(x=>'<td>'+x+'</td>').join('')+'</tr>'
const header=s=>'<thead><tr>'+s.split('|').map(x=>'<th>'+x+'</th>').join('')+'</tr></thead>'
const table=(s,body)=>'<div><table>'+header(s)+'<tbody>'+body.map(row).join('')+'</tbody></table></div>'
const style='body{margin:3% 5%;font:15px/1.85 system-ui;color:#e2dccb;background:#111a19;max-width:1500px}h1,h2{font-family:SimSun,serif;letter-spacing:.07em;color:#ead6ae}h2{margin-top:42px}a,th{color:#dbb77d}div{overflow:auto;max-height:78vh;margin:20px auto}table{width:100%;border-spacing:0;font-variant-numeric:tabular-nums;font-size:14px;white-space:nowrap}th,td{text-align:right;padding:6px 10px;border-bottom:1px solid #cdbe922c}td:first-child,th:first-child{text-align:left;position:sticky;left:0;background:#111a19}th{position:sticky;top:0;background:#273330}th:first-child{z-index:2}tr:hover td{background:#253933}p{max-width:880px;color:#b4c0b9}small{color:#cabda0}b{color:#ffa787}code{overflow-wrap:anywhere}'
const page=(title,body)=>'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>'+style+'</style><a href="../index.html">← 京之町</a><h1>'+title+'</h1>'+body+'</html>'
module.exports={page,table}
if(require.main===module){
 const entries=[],summary=[]
 const g=x=>x==null?'—':Number(x).toFixed(2)
 const modeNames={life:'生活',pose:'骨骼',still:'静立',walk:'移动',alarm:'火灾',spin:'快速环顾',run:'直行跑动',port:'跟随送货人',cross:'跨区巡行'}
 for(const run of runs.split(','))for(const w of [1280,1920]){
  if(!fs.existsSync(path.join(dir,run,w+'-meta.json')))continue
  const meta=read(run+'/'+w+'-meta.json')
  assert.equal(meta.sha,correct);assert.equal(meta.msaa,4)
  assert.deepEqual(read(run+'/'+w+'-errors.json'),[])
  const flat=[],cpu=[],gpu=[],pieces=[],journey=[],sections=[]
  const list=fs.readdirSync(path.join(root,run)).filter(f=>new RegExp('^'+w+'-(all|[0-9]+)-[a-z]+[.]json$').test(f)).map(f=>({f,d:read(run+'/'+f)}))
  list.sort((a,b)=>a.d.mode.localeCompare(b.d.mode)||a.d.info.logic-b.d.info.logic)
  for(const {f,d} of list){
   const {summary:s}=d,k=s.ms
   assert.deepEqual(d.failures,[]);assert(k.dt.n>=60&&s.gpu?.n)
   const title='<a href="'+run+'/'+f+'">'+(modeNames[d.mode]||d.mode)+' '+(d.n==='all'?'全城':d.n)+'</a>'
   const slow=k.dt.max>24?'<b>'+g(k.dt.max)+'</b>':g(k.dt.max)
   flat.push([title,k.logic.max,k.visible.max,k.walking.max,g(s.fps),g(s.low),g(k.dt.p95),g(k.dt.p99),slow,k.dt.over+'/'+k.dt.n,k.dt.over17,g(k.cpu.p95),g(s.gpu.p95),s.gpu.over+'/'+s.gpu.n])
   cpu.push([title,...['cpu','ai','route','avoid','contact','ground','pose','face'].map(t=>g(k[t]?.p95)),k.updated.max,k.expressions.max,k.offTicks.max,g(k.heap.max/1048576),k.missing.max])
   gpu.push([title,g(s.gpu.mean),g(s.gpu.p95),g(s.gpu.p99),g(s.gpu.max),k.draws.max,k.peopleCalls.max,...['tri','peopleTri','viewTri','mirrorTri','shadowTri'].map(t=>g(k[t]?.max/1e6)),k.bones.max,g(k.upload.max/1024)])
   if(s.split)pieces.push([title,...['prepare','skinShadow','reflect','skinMirror','environment','skinMain','finish'].map(t=>g(s.split[t]?.p95))])
   if(k.trace_world)sections.push([title,...['readback','simulation','climate','partSelection','grass','world','soil','characterPrep','mirrorSelect','mirrorSubmit','mirrorActors','mainBuildings','groundDraw','mainActors','resolve','clusters','candidates','buildings','reflections','mirrorArea','mirrorTriangles'].map(t=>g(k['trace_'+t]?.p95))])
   if(d.measures)journey.push([title,g(k.dt.mean*k.dt.n/1000),g(d.dist),g(d.turn*180/Math.PI),d.route?.seg??'—',g(k.resident.max/1048576),g(k.resident.mean/1048576),g(k.fire?.max),k.fleeing?.max??'—',k.smoke?.max??'—',k.deliveries?.max??'—',k.ruts?.max??'—',d.failedRoutes?.length??'—'])
   summary.push({run,w,query:meta.query,sample:f,mode:d.mode,n:d.n,eye:d.eye,info:d.info,summary:s})
  }
  entries.push('<h2>'+w+' × '+meta.height+'　/　'+run+'</h2><p><a href="'+run+'/'+w+'-meta.json">启动记录</a>　至 55 帧约 '+g(meta.startupMs/1000)+' s，首帧计时 '+g(meta.performance.firstMs/1000)+' s，Chrome '+meta.browser+'。'+meta.device+'<br><code>'+String(meta.query||'').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</code></p>'+
    table('逐帧数据|逻辑|可见峰|在走峰|均帧|1% Low|帧 P95|帧 P99|最慢|超预算/总|>17 ms|CPU P95|GPU P95|GPU 超/总',flat)+
    '<details><summary>CPU、行为、骨骼、JS 堆</summary>'+table('场景|CPU|AI|规划|避让|脚步|高度|动画提交|表情|更新峰|表情峰|离屏步峰|堆峰 MiB|缺件峰',cpu)+'</details>'+
    '<details><summary>GPU、绘制次数、三角形及上传</summary>'+table('场景|GPU 均|P95|P99|最大|总调用峰|人调用峰|总 M|人 M|主视 M|倒影 M|阴影 M|标准骨|上传 KiB',gpu)+'</details>'+
    (journey.length?table('动态区间|时长 s|镜头路程 m|累计转向 °|末段|场景峰 MiB|均值 MiB|火势峰|避险峰|粒子峰|送达|车辙页峰|寻路失败记录',journey):'')+
    (pieces.length?table('GPU 分段|准备|人物深度|环境反射|人镜像|环境主景|人物主景|收尾',pieces):'')+
    (sections.length?'<p>下表为主线程墙钟时间 P95，包含渲染驱动等待。环境段含阴影与场景更新。早期样本未拆开相机、主筛选与草木，三者均并入环境。最后六列为数量、覆盖比例及三角形数。</p>'+table('CPU 分段|读回|模拟|气候与相机|主筛选|草木|环境|地表|人物准备|倒影筛选|倒影提交|人镜像|主建筑|地面|人物|收尾|总簇|入选簇|主件|反射件|反射面积|反射三角',sections):''))
 }
 assert(summary.length>0)
 const title='四条市　/　'+path.basename(dir)+' 实机基准'
 save(name+'.json',JSON.stringify(summary))
 save(name+'.html',page(title,'<p>完整 R19e 环境，4×MSAA。常规样本固定四条街口，动态场景另列镜头实际累计位移与转向，卡在障碍物上也计入采集时间。选择场景名可查原始逐帧数据。清单中的人数为参与模拟的上限，可见峰为主相机实际筛入的人物，行走峰统计附近有速度的角色，包含镜外。全城保留远处低频调度。零人仍含同一套角色引擎和共享资源。</p>'+
 '<p>耗时单位为毫秒。1% Low 为最慢 1% 帧时间均值的倒数换算为 FPS。严格超预算按 1000/60 ms 统计，另列超过 17 ms 的帧，便于分辨时钟量化。CPU 分项采用 P95，AI 含规划与避让，动画提交含近景表情和上传。GPU 使用异步查询去重，收尾跨采样窗，不能逐行对齐 CPU。分项查询独立运行，各段 P95 不可相加。人物绘制已包含在总调用中，M 表示百万三角形，峰值可能来自不同帧。</p>'+
 '<p>浏览器使用垂直同步。短时间平均达 60 FPS 不代表能长期稳定，单个 GPU 读数可能含调度等待。无截图、无录制，切换样本后预热 2.7 秒。冷启动、显存和长程运行单独计算。</p><small>SHA-256　<code>'+correct+'</code>　<a href="'+name+'.json">汇总数据</a></small>'+entries.join('')))
}
