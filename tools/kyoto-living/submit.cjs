// Verify A B B A in one frozen document and expose every run, not just deltas.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {page,table}=require('./report.cjs')
const [dir,id='submission',order='clear,submit,submitb,clearb',flag='flushGPU']=process.argv.slice(2)
assert(['flushGPU','headRanges','innerLayers','panelSpans','soleAO','affine'].includes(flag))
const clothes=flag==='innerLayers'||flag==='panelSpans',feet=flag==='soleAO'
const ranges=flag==='headRanges',affine=flag==='affine'
const sets=order.split(',')
assert.equal(sets.length,4);assert.equal(new Set(sets).size,4)
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))
const sha=read('sources.json').reports[0].sha
const stats=[],all=[],common=new Set()
const labels={spin:'快转',life:'营业',run:'直行'}
const lists=sets.map((run,i)=>{
 const files=fs.readdirSync(path.join(dir,run)).filter(f=>/^1920-(all|\d+)-(run|life|spin)\.json$/.test(f)).sort()
 const m=read(run+'/1920-meta.json'),q=new URLSearchParams(m.query)
 assert.equal(m.sha,sha);assert.equal(m.msaa,4);assert.equal(m.width,1920);assert.equal(m.height,1080)
 assert.deepEqual(read(run+'/1920-errors.json'),[])
 assert.equal(q.has(flag),i===1||i===2)
 if(clothes){
  assert(q.has('quarter')&&!q.has('panelAudit'))
  assert.equal(!!m.people.layerLists,i===1||i===2)
 }
 if(affine){
  const p=m.people
  assert.equal(p.paletteBytes,((i===1||i===2?3:4)*p.bones+7)*16*1024)
  assert.equal(p.paletteStagingBytes,(p.bones*4+7)*16*1024)
 }
 if(feet)assert.equal(!!m.people.soleBytes,i===1||i===2)
 if(ranges){
  assert(!q.has('market')&&q.has('flushGPU'))
  assert.equal(!!m.people.headRanges,i===1||i===2)
  assert.equal(m.people.explicitRows===468,i===1||i===2)
 }
 q.delete(flag)
 common.add([m.browser,m.device,q.toString()].join(' · '))
 return files
})
assert(lists[0].length);assert.equal(common.size,1)
for(const rows of lists)assert.deepEqual(rows,lists[0])
const f=n=>n.toFixed(2)
for(const file of lists[0]){
 const runs=sets.map(run=>read(run+'/'+file))
 const d=runs[0],label=d.n+' · '+labels[d.mode]
 const pairs=runs.map((x,i)=>{
  assert.equal(x.duration,d.duration);assert.deepEqual(x.climate,d.climate)
  assert.equal(x.summary.ms.logic.max,d.summary.ms.logic.max)
  assert.deepEqual(x.failures,[])
  const {summary:s}=x,k=s.ms
  const r={run:sets[i],fps:s.fps,low:s.low,cpu:k.cpu.p95,gpuMean:s.gpu.mean,gpu95:s.gpu.p95,gpu99:s.gpu.p99,
   gpuExcess:s.gpu.over,gpuN:s.gpu.n,late:k.dt.over17,worst:k.dt.max,screenN:k.dt.n,eye:x.eye,firstYaw:x.frames[0].yaw,
   upload:k.upload.mean,pose:k.pose.p95,tri:k.peopleTri.mean,peak:k.peopleTri.max,draws:k.peopleCalls.mean,turn:x.turn,dist:x.dist,visible:k.visible.max,missing:k.missing.max,blocked:x.info.blocked,fail:x.failedRoutes.length}
  all.push(['<a href="'+r.run+'/'+file+'">'+label+'　'+r.run+'</a>',+((i===1)||(i===2)),k.logic.max,r.visible,f(r.fps),f(r.low),
   f(r.cpu),f(r.gpuMean),f(r.gpu95),f(r.gpu99),r.gpuExcess+'/'+r.gpuN,r.late+'/'+r.screenN,f(r.worst),r.missing,r.fail,r.eye.map(f).join(' / '),f(r.firstYaw),f(r.dist),f(r.turn),f(r.tri/1e6),f(r.peak/1e6),f(r.draws),f(r.upload/1024),f(r.pose)])
  return r
 })
 const diffs=[0,3].map((a,i)=>Object.fromEntries(['low','cpu','gpuMean','gpu95','gpu99','worst'].map(k=>[k,pairs[1+i][k]-pairs[a][k]])))
 stats.push({label,pairs,diffs})
 console.log(label,pairs.map(r=>[f(r.gpu95),f(r.cpu),r.late,f(r.worst)].join('/')).join(' '))
}
const summary=stats.flatMap(({label,diffs})=>diffs.map((d,i)=>[label+(i?' 后两轮':' 前两轮'),...Object.values(d).map(f)]))
const layerBytes=clothes?read(sets[1]+'/1920-meta.json').people.layerLists.reduce((n,r)=>n+r.bytes-r.source,0):0
const html=page(affine?'四条市 · 骨骼矩阵上传':clothes?'四条市 · 内层衣料索引':feet?'四条市 · 近地阴影':ranges?'四条市 · 发须索引分段':'四条市 · 命令提交复测','<p>同一份完整城市，1920 × 1080、4× MSAA，依次关闭、开启、开启、关闭'+(affine?'三列矩阵。每根骨的平移量放在三列末尾，纹理分配量减少 1,114,112 字节，CPU 暂存不变。':clothes?'略过遮蔽布片。开启后索引字节变化 '+layerBytes.toLocaleString('en-US')+' 字节。':feet?'鞋底近地遮蔽。开启后额外使用现有色缓冲和一次实例绘制。':ranges?'隐藏发须分段与面部编号。四轮均启用帧末 gl.flush()。':'帧末 gl.flush()。')+'每轮新开 Chrome。下表为开减关。帧率用 FPS，其余耗时用毫秒。样本少，差值不代表纯绘制收益。</p>'+
 table('场景|1% Low|CPU P95|GPU 均值|GPU P95|GPU P99|最慢帧',summary)+
 '<h2>全部实测</h2><p>点击场景查看原始采样。横向滚动可检查初始位置、首帧朝向、路程、转向量。跑动按住 Shift 与 W，快转由鼠标驱动，输入时间及居民路线有浮动。径向角用弧度。每项另列 GPU 超预算次数与浏览器帧间隔超过 17 ms 的次数。</p>'+
 table('场景|'+(affine?'三列矩阵':clothes?'衣料分段':feet?'近地阴影':ranges?'发须分段':'强制提交')+'|逻辑|可见峰|FPS|1% Low|CPU P95|GPU 均值|GPU P95|GPU P99|GPU 超 16.67|帧间隔超 17|最慢帧|缺件峰|寻路记录|起点|朝向|路程 m|转向 rad|人物三角均值 M|人物三角峰 M|人物调用均值|矩阵及编号上传 KiB|动画准备 P95',all)+
 (ranges?'<p><a href="repair.html">五版面部对照</a>　<a href="samples/report.json">独立图元覆盖复核</a>。镜头快速移动期间可见人数、起点和行进距离会变化，各项三角形包含主画面、阴影及水面反射。</p>':'')+
 '<p>浏览器异步定时查询可能包含调度空档，显示器呈现时间未测量。gl.flush() 只推动已有命令送出，并不等待完成。保留不带同步观察的单独复测，不能将这两组当作相同条件。</p><code>'+[...common][0]+'<br>'+sha+'</code>')
for(const [ext,s] of [['json',JSON.stringify(stats,null,2)],['html',html]])fs.writeFileSync(path.join(dir,id+'.'+ext),s,{flag:'wx'})
