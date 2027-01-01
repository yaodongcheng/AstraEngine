// Local comparison sheet. Keep all original pixels in separate PNGs.
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const revision=process.argv[2]
assert.match(revision,/^r\d+[a-z]?$/)
const dir=path.join(root,revision)
const names={street:'街口',shop:'铺前',high:'俯看',follow:'跟拍',market:'逛市',portrait:'近景',wardrobe:'试穿',pair:'谈笑'}
const read=file=>JSON.parse(fs.readFileSync(path.join(dir,file)))
const bytes=x=>(x/1e6).toFixed(2)
const html=['<!doctype html><html lang="zh"><meta charset="utf-8"><title>京之町 · 固定穿戴复查</title><style>body{max-width:1440px;margin:auto;background:#142020;color:#f5e6d2;font:16px/1.6 Microsoft YaHei,sans-serif;padding:12px}h1,h2,h3{margin:10px 0}a{color:#e9ca91}article{display:grid;grid-template-columns:1fr 1fr;gap:14px}img{display:block;width:100%}section{margin-top:16px}strong{color:#ffba92}p{margin:4px 0}small{color:#c6ceca}</style><h1>京之町 · 固定穿戴复查</h1><p>左为完整居民包，右为起始装配包。两列均用 r120 原脸。点击打开原图。</p><p>实验未接换装补载。首批文件不含延后资源，人物占用为几何与贴图估算。</p>']
for(const trial of ['lock-c','lock-b','ab-a']){
 const report=read(trial+'/comparison.json')
 html.push('<h2>'+trial+'　'+(trial==='ab-a'?'首轮环境时间未锁定':'锁定环境时间')+'</h2>')
 for(const [n,r] of Object.entries(report)){
  html.push('<h3 id="'+trial+n+'">'+n+' 人　首批 '+r.bytes.map(bytes).join(' → ')+' MB　人物占用 '+r.combined.map(bytes).join(' → ')+' MB</h3><article>')
  for(const [name,title] of Object.entries(names)){
   const diff=r.diffs[name]
   html.push('<section><p>'+title+'　'+(diff.pixels?'<strong>'+diff.pixels+' 个像素有差异，最大通道差 '+diff.maximum+'</strong>':'RGB 一致')+'</p><article>')
   for(const mode of ['full',n]){
    const src=trial+'/'+n+'-'+mode+'-'+name+'.png'
    html.push('<a href="'+src+'"><img loading="lazy" src="'+src+'" alt="'+title+mode+'"></a>')
   }
   html.push('</article></section>')
  }
  html.push('</article>')
 }
}
const file=path.join(dir,'街道对照.html')
fs.writeFileSync(file,html.join('\n'),{flag:'wx'})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1320,height:960}})
  await p.goto(pathToFileURL(file).href)
  const imgs=p.locator('img')
  assert.equal(await imgs.count(),144)
  for(let i=0;i<144;i+=16)await p.evaluate(async i=>{
   await Promise.all([...document.images].slice(i,i+16).map(async x=>{
    x.loading='eager'
    await x.decode()
    if(x.naturalWidth!==1280||x.naturalHeight!==720)throw Error(x.src)
   }))
  },i)
  for(const n of [18,36,54])await p.locator('#lock-c'+n+' + article').screenshot({path:path.join(dir,'pair-'+n+'.jpg'),quality:94})
  console.log('verified 144 frames')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
