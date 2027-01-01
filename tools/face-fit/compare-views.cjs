// Deterministic contact sheets from unmodified GPU captures, plus full-frame links.
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [version]=process.argv.slice(2)
assert.match(version,/^r\d+[a-z]?$/)
const dir=path.join(root,version)
const people=['成年男','成年女','老年男','老年女','男童','女童','蒂法 · 独立挑战']
const poses=['正面','斜侧','左侧','右侧','耳后','背面','正面灰模','左侧灰模','闭眼','张嘴','微笑']
const records={}
for(const v of ['r128',version]){
 const {frames,errors}=JSON.parse(fs.readFileSync(path.join(root,v,'views/review.json')))
 assert.equal(frames.length,168)
 assert.deepEqual(errors,[])
 records[v]=new Set(frames.filter(f=>!f.gl).map(f=>f.name))
}
function row(i,j){
 const pose=poses[j],mood=j>=8
 const photos=mood?['r128',version]:['r128',version,version]
 const items=photos.map((v,c)=>{
  const mode=c===2?'original':'param'
  const name=[i,pose.slice(0,2),mode,pose.includes('灰模')?'gray':'day'].join('-')+'.jpg'
  if(!mood)assert(records[v].has(name))
  const rel='../'+v+'/'+(mood?'play/'+i+'-mood'+(j-6)+'.jpg':'views/'+name)
  assert(fs.statSync(path.join(dir,rel)).size>0)
  return '<a href="'+rel+'"><img src="'+rel+'" alt="'+people[i]+' '+pose+' '+v+' '+mode+'"></a>'
 })
 return '<div class="'+(mood?'act':'still')+'">'+items.join('')+(mood?'<small>表情为分别触发后的实拍，动作相位可能不同。未拍原件动态。</small>':'')+'</div>'
}
const file=path.join(dir,'新旧对照.html')
const html=`<!doctype html><html lang="zh"><meta charset="utf-8"><title>四条市 · 七人复查</title>
<style>
*{box-sizing:border-box}body{background:#172020;color:#eee4d4;font:15px/1.65 "Microsoft YaHei",sans-serif;margin:0 auto;width:min(96%,1400px)}
h1,h2{font-family:serif;font-weight:500}nav{position:sticky;top:0;z-index:1;background:#172020f7;padding:8px 0}
a{color:#efd4a1;text-decoration:none}nav a{margin-right:18px}a:hover{text-decoration:underline}
div{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:4px 0;text-align:center}
span,small{padding:7px;background:#31403d}small{align-content:center;color:#cac1b0}
img{width:100%;display:block}section{scroll-margin-top:110px}section a{overflow:hidden;aspect-ratio:1/1}
.still img{width:208%;margin:-41% 0 0 -54%}.act img{width:278%;margin:-22% 0 0 -82%}
</style><h1>四条市　/　七人复查</h1>
<p>本机研究 · 尚未通过美术验收　<a href="京之町.html">实时捏脸</a>　<a href="对照.html">原件、精修与参数全帧</a></p>
<p>逐行使用同样的裁切放大脸部，点击任一格查看完整原帧。灰模只关闭脸皮着色。表情组仅比较两版参数脸。</p>
<nav>${poses.map((name,j)=>'<a href="#v'+j+'">'+name+'</a>').join('')}<div><span>r128 · 已退回</span><span>${version} · 参数</span><span>各自原件</span></div></nav>
${poses.map((pose,j)=>'<section id="v'+j+'"><h2>'+pose+'</h2>'+[6,0,1,2,3,4,5].map(i=>'<b>'+people[i]+'</b>'+row(i,j)).join('')+'</section>').join('')}</html>`
if(fs.existsSync(file))assert.equal(fs.readFileSync(file,'utf8'),html)
else fs.writeFileSync(file,html,{flag:'wx'})
async function verify(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:810,height:900}})
  p.setDefaultTimeout(120000)
  await p.goto(pathToFileURL(file).href)
  await p.addStyleTag({content:'body{width:100%}nav{position:static}h1,h2,p,nav a,b{display:none}section a{aspect-ratio:1.42}section .still img{margin-top:-56%}section .act img{margin-top:-35%}'})
  for(let j=0;j<poses.length;j++){
   await p.evaluate(async k=>{
    for(const s of document.querySelectorAll('section'))s.hidden=s.id!=='v'+k
    await Promise.all([...document.querySelectorAll('section:not([hidden]) img')].map(img=>img.decode()))
   },j)
   const image=path.join(dir,'compare-'+j+'.jpg')
   if(!fs.existsSync(image))await p.screenshot({path:image,quality:94,fullPage:true})
  }
 }finally{await browser.close()}
}
verify().catch(e=>{console.error(e);process.exitCode=1})
