const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gzipSync,gunzipSync}=require('node:zlib'),{createHash}=require('node:crypto')
const [dir,key='size',label='memory']=process.argv.slice(2)
const {page,table}=require('./report.cjs')
const root=path.resolve(dir),studies=path.resolve(root,'../..'),r20=path.join(studies,'kyoto-life-r20')
const read=f=>fs.readFileSync(path.resolve(root,f)),json=f=>JSON.parse(read(f))
const hash=b=>createHash('sha256').update(b).digest('hex')
const write=(s,v)=>fs.writeFileSync(path.join(root,key+'.'+s),v,{flag:'wx'})
const bytes=x=>Buffer.byteLength(x),num=x=>x.toLocaleString('en-US'),mib=x=>x==null?'—':(x/1048576).toFixed(2)
const inventory=['face-01/v5/head.glb','actor-01/workwear.png','actor-01/cut-m.cjs','atlas.png','../kyoto-living-r21/faces/atlas.png','../kyoto-living-r21/profiles.json','../kyoto-living-r21/faces/profiles.json'].map(f=>{
 const b=read(path.join(r20,f));return {f,bytes:b.length,sha:hash(b)}
})
const reports=json('sources.json').reports
const detail=reports.map(r=>{
 const content=read(r.name),page=content.toString()
 assert.equal(hash(content),r.sha)
 const anchor='const people=await livingRenderer(',offset=page.indexOf(anchor)+anchor.length
 const text=page.slice(offset,page.indexOf(',anim)',offset))
 const data=JSON.parse(text)
 const gx=data.meshes.map(({v,i,stride})=>{
  const V=Buffer.from(v,'base64'),I=Buffer.from(i,'base64')
  return {stride,chars:v.length+i.length,compressed:V.length+I.length,decoded:gunzipSync(V).length+gunzipSync(I).length}
 })
 const tx=data.maps.map(m=>({chars:m.length,compressed:Buffer.from(m.split(',')[1],'base64').length}))
 const sum=(a,k)=>a.reduce((n,b)=>n+b[k],0)
 const base=read(path.join(studies,'kyoto-soil-r19e'+(data.native?'-native':''),'京之町高清.html'))
 assert.equal(hash(base),r.base)
 return {name:r.name,sha:r.sha,bytes:content.length,gzip:gzipSync(content,{level:9}).length,base:base.length,increment:content.length-base.length,
   codeDelta:content.length-base.length-bytes(text),json:bytes(text),extra:bytes(text)-sum(tx,'chars')-sum(gx,'chars'),gx,tx,
   compressedMesh:sum(gx,'compressed'),compressedMaps:sum(tx,'compressed'),mapText:sum(tx,'chars'),meshText:sum(gx,'chars'),decoded:sum(gx,'decoded')}
})
let body='<p>本机封装，基准为完整京之町 R19e 的同档输入。优化版与原图版均自包含建筑、道路、地表、气候、人群、动作、工坊与源数据。运行不需外置文件或网络；报告、视频及开发工具未打进程序。依赖本机浏览器 WebGL 2、解压、图片解码能力。原图版以原图和 L0 人物网格运行，仍采用原城分级和可见性规则。</p>'
body+=table('项目（字节）|'+detail.map(t=>t.name).join('|'),Object.entries({bytes:'完整 HTML',base:'原整城文件',increment:'本次净增',codeDelta:'脚本、界面与替换净额',json:'内嵌人物 JSON',meshText:'　其中网格 Base64',mapText:'　五张纹理 Data URI',extra:'　拟合、裁片索引与结构',compressedMesh:'网格二进制压缩流',compressedMaps:'纹理编码二进制',decoded:'解码基础网格（眼口修正前）',gzip:'整文件另做 gzip 试算'}).map(([k,t])=>[t,...detail.map(v=>num(v[k]))]))
body+='<p>表内存在包含关系。网格先按列重排再 gzip，属于无损压缩。部件、发型之外的新增配饰和动作主要由内嵌脚本生成。两版基础人形源自上一代归档，沿用已校验哈希的 N 输入。下列原始资料和脚本用于追溯，部分是上游派生关系，不重复加进安装大小。</p>'
body+=table('原始与拟合输入|字节|SHA-256',inventory.map(t=>[t.f,num(t.bytes),t.sha]))
const files=fs.readdirSync(root).filter(x=>x.startsWith(label+'-')&&x.endsWith('.json'))
const raw=[]
for(const file of files){
 const r=json(file),item=detail.find(x=>x.sha===r.sha)
 if(!item)continue
 const mem=[],inc=[]
 for(const {stage,stats:s,perf:p,extra:e} of r.rows){
  const a=p?.people
  mem.push([stage,...[s.dedicated,s.shared,s.privateBytes,s.working,p?.heap,a&&a.geometryBytes+a.textureBytes+a.paletteBytes+a.morphBytes+a.shadowBytes,e?.costume,e?.arrays].map(mib)])
  if(stage.startsWith('crowd-'))inc.push([e.logic,num(item.bytes),0,num(e.recordBytes),num(e.recordGzip),num(e.snapshot),num(e.first)])
 }
 raw.push(file)
 if(r.query)body+='<p>启动参数 <code>'+r.query.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</code>　'+r.release+'</p>'
 body+='<h2>'+r.w+' × '+r.w*9/16+'　/　'+item.name+'</h2><p><a href="'+file+'">Windows WDDM 与进程组原始记录</a>　'+r.browser+'。一页递增人数，切换后采样，避免多个浏览器同时占用显卡。不是单项资产的独占显存。专用与共享显存、私有字节及工作集有交集，各列不能相加。</p>'
 body+=table('阶段（MiB）|专用显存|共享显存|进程私有|工作集|JS 堆|人 GPU 申请估计|配件 CPU 数组|个体姿态数组',mem)
 body+='<p>人物 GPU 申请按已上传几何、纹理含 mip、姿态、形变和深度缓冲估算，不等同于物理驻留。空人仍保留共享资源。afterGC 仅在独立内存测试触发，closed 为关闭城市场景后留下空白标签页。每个阶段均为采样点，不代表峰值。</p>'
 body+=table('人数|整包 B|新增安装 B|人物表 B|人物表 gzip B|存档 B|表内首人 B',inc)
 body+='<p>当前用稳定编号、店址和规则生成身份。沿用现有脸型、服饰和动作时，人数由参数选择，新增一人或多人的安装增量为 0 B。另将姓名、年龄、身份、职业、日程、关系、衣装等逐人导出为 JSON 试算，人数表不是随包重复内嵌的数据。记录新的独立美术需另计。存档包括全城铺面账目和队列；空表首人记为 null 的 4 B。</p>'
}
write('json',JSON.stringify({inventory,detail,raw},null,2))
write('html',page('整城包体与驻留　/　'+path.basename(root),body))
console.log(raw,detail.map(({bytes,base,increment,decoded})=>({bytes,base,increment,decoded})))
