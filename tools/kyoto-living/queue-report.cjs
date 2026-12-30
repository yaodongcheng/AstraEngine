const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {page,table}=require('./report.cjs')
const [dir,labels='queue,flush',name='depth']=process.argv.slice(2)
const read=file=>JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'))
const sha=read('sources.json').reports[0].sha
const f=n=>Number.isFinite(n)?n.toFixed(2):'—'
const last=(a,n)=>{assert(n>=0&&n<=a.length,'truncated observation');return n?a.slice(-n):[]}
const percentile=(a,k)=>a.slice().sort((a,b)=>a-b)[Math.ceil(k*a.length)-1]
const list=[],tail=[],env=[]
for(const label of labels.split(',')){
 const files=fs.readdirSync(path.join(dir,label))
 for(const fname of files.filter(x=>x.endsWith('-meta.json'))){
  const m=read(label+'/'+fname),w=m.width
  assert.equal(m.sha,sha);assert.equal(m.msaa,4);assert.match(m.device,/4060 Ti/)
  assert(m.query.includes('observeQueue'))
  assert.deepEqual(read(label+'/'+w+'-errors.json'),[])
  env.push('<p>'+label+' · '+w+'×'+m.height+' · '+m.browser+' · '+m.device+'<br><code>'+m.query+'</code></p>')
  const raw=files.filter(x=>x.startsWith(w+'-')&&!/-(meta|errors)\.json$/.test(x)&&x.endsWith('.json'))
  assert(raw.length)
  for(const file of raw){
   const id=label+'/'+file,d=read(id),{queued:q,queued0:k,summary:s}=d
   assert(q&&k)
   const n=q.ready-k.ready,t=q.frame-k.frame
   assert(n>0&&t>0)
   const waits=last(q.waitFrames,n),age=last(q.age,n),depth=last(q.depth,t)
   const link='<a href="'+id+'">'+label+' · '+file.slice(0,-5)+'</a>'
   list.push([link,f(s.fps),f(s.low),f(s.ms.cpu.p95),f(s.gpu.mean),f(s.gpu.p95),s.gpu.over+'/'+s.gpu.n,s.ms.dt.over17+'/'+s.ms.dt.n,f(s.ms.dt.max)])
   tail.push([link,t,n,waits.filter(x=>x===1).length,waits.filter(x=>x===2).length,waits.filter(x=>x>2).length,
    f(percentile(age,.95)),f(Math.max(...age)),percentile(depth,.95),Math.max(...depth),q.miss-k.miss])
   console.log(id,f(s.gpu.p95),s.ms.dt.over17,tail.at(-1).slice(1).join(' '))
  }
 }
}
assert(list.length)
const html=page('京之町 · GPU 队列观察','<p>4× MSAA。正文各耗时以毫秒计。点击行名打开原始数据。计时查询衡量 GPU 时间区间，CPU 为帧内提交工作，两者不能相加。帧间隔来自动画回调，不能直接代表屏幕呈现。</p>'+
 table('场景|FPS|1% Low|CPU P95|GPU 均时|GPU P95|GPU 超 16.67|帧间隔超 17|帧间隔峰值',list)+
 '<h2>前一帧命令何时被确认完成</h2><p>在提交末尾插入同步对象，后续每帧开头由旧到新非阻塞查询。按观测窗口的完成记录截取，包含开头可能遗留的标记，末尾未确认的标记不计。确认延迟只给出上界，包含等待下次轮询的时间。未确认数为轮询之后、本帧提交之前的存量。达到 8 枚时跳记，不阻塞。</p>'+
 table('场景|轮询|确认|下帧|隔两帧|三帧以上|延迟 P95|最大延迟|未确认 P95|未确认峰|跳记',tail)+
 '<p>flushGPU 仅强制提交，不等待完成。短测会受驱动排队、频率变化及浏览器调度影响，不能用延迟反推某个通道成本，也不能单凭 60 FPS 或单次 P95 判定余量。</p>'+
 '<h2>运行环境</h2>'+env.join('')+'<code>'+sha+'</code>')
fs.writeFileSync(path.join(dir,name+'.html'),html,{flag:'wx'})
