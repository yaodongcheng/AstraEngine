const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [version,run]=process.argv.slice(2)
assert.match(version,/^r\d+[a-z]?$/)
assert.match(run,/^[a-z0-9-]+$/)
const dir=path.join(root,version)
const results=JSON.parse(fs.readFileSync(path.join(dir,'results.json')))
const views=JSON.parse(fs.readFileSync(path.join(dir,run,'review.json')))
assert.equal(views.frames.length,168)
assert.deepEqual(views.errors,[])
const titles=['成年男','成年女','老年男','老年女','男童','女童','蒂法 · 独立挑战']
const angles=['左侧','右侧','耳后','背面','斜侧','正面','左侧灰模','正面灰模']
const modes=['original','free','param']
const photos=(i,angle)=>modes.map(mode=>{
 const name=[i,angle.slice(0,2),mode,angle.includes('灰模')?'gray':'day'].join('-')+'.jpg'
 assert(views.frames.some(f=>f.name===name&&f.gl===0))
 return '<a href="'+run+'/'+name+'"><img alt="'+titles[i]+' '+angle+' '+mode+'" src="'+run+'/'+name+'"></a>'
}).join('')
const file=path.join(dir,'对照.html')
const html=`<!DOCTYPE html><html lang="zh"><meta charset="utf-8"><title>四条市 · 七人拟合对照</title>
<style>
*{box-sizing:border-box}body{background:#141c1c;color:#f4eee3;font:15px/1.6 "Microsoft YaHei",sans-serif;margin:0 auto;width:min(96%,1440px)}
h1,h2{font-family:serif}a{color:#f1cb88;text-decoration:none}a:hover{text-decoration:underline}
header{padding:18px 0}nav{position:sticky;top:0;z-index:1;background:#141c1cf7;padding:10px 0}
nav a{margin-right:22px}article{scroll-margin-top:108px}div{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center}
span{color:#e7cb99;background:#2b3734;padding:7px}img{width:100%;display:block}small{font:14px sans-serif;color:#bcb8a9}
h3{margin:14px 0 5px;font-weight:400;color:#cbb794}p{max-width:65em}article{border-top:1px solid #554d41;padding-bottom:28px}
</style>
<header><h1>四条市　/　七人拟合对照</h1>
<p>本机研究 · 尚未通过美术验收　<a href="京之町.html">进入实时捏脸 →</a></p>
<p>每行是同一人、日光、中性、同一镜位。点击可看原始帧。精修从参数网格继续贴合，保留每人的独立修正。参数列仅几何由控制量重建，肤图、眼球、牙齿与服装仍来自各自样本。灰模仅关闭脸皮肤着色。</p>
<p>重点看下颌与衣领、耳缘、眼睑及嘴角。距离为面部区域双向采样中较高的 P95，单位毫米。精修可能增加尾部误差。蒂法独立留出，禁用随机。</p></header>
<nav>${titles.map((name,i)=>'<a href="#p'+i+'">'+name+'</a>').join('')}<div><span>原件</span><span>精修</span><span>参数</span></div></nav>
${[6,0,1,2,3,4,5].map(i=>{
 const row=results.results[i],error=m=>Math.max(row[m].toFit[2],row[m].toTarget[2]).toFixed(2)
 return '<article id="p'+i+'"><h2>'+titles[i]+'　<small>'+row.id+'　精修 '+error('free')+' mm　参数 '+error('param')+' mm</small></h2>'+
 angles.map(a=>'<h3>'+a+'</h3><div>'+photos(i,a)+'</div>').join('')+'</article>'
}).join('')}</html>`
if(fs.existsSync(file))assert.equal(fs.readFileSync(file,'utf8'),html)
else fs.writeFileSync(file,html,{flag:'wx'})
async function sheets(){
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1140,height:940}})
  await p.goto(pathToFileURL(file).href,{timeout:120000,waitUntil:'domcontentloaded'})
  await p.addStyleTag({content:'body{width:100%}header,h3,nav a{display:none}nav{position:static}article{padding:0}article div{gap:2px;margin:2px 0}article a{overflow:hidden;height:224px}article img{width:124%;margin:-83px 0 0 -12%}h2{margin:4px} '})
  for(let i=0;i<7;i++){
   await p.evaluate(async k=>{
    for(const node of document.querySelectorAll('article'))node.hidden=node.id!=='p'+k
    await Promise.all([...document.querySelectorAll('#p'+k+' img')].map(img=>img.decode()))
   },i)
   const sheet=path.join(dir,'sheet'+i+'.jpg')
   if(!fs.existsSync(sheet))await p.screenshot({path:sheet,fullPage:true,quality:93,timeout:90000})
  }
 }finally{await b.close()}
}
sheets().catch(e=>{console.error(e);process.exitCode=1})
