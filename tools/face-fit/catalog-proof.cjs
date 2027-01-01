const {chromium}=require(process.env.PW||'playwright-core')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {root}=require('./inputs.cjs')
const {pathToFileURL}=require('node:url')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const dir=path.join(root,version)
async function proof(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:980}})
  p.setDefaultTimeout(120000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(path.join(dir,'全库核查.html')).href)
  const count=async n=>assert.equal(await p.locator('article').count(),n)
  await count(72)
  assert.equal(await p.locator('#person option').count(),35)
  await p.locator('#person').selectOption({value:'丰臣秀吉（藤吉郎）'})
  await count(4)
  await p.locator('#person').selectOption({value:''})
  assert.equal(await p.locator('article .trio img').count(),216)
  await p.locator('#looks').check()
  assert.equal(await p.locator('article .with-look>figure img').count(),72)
  await p.locator('#looks').uncheck()
  await p.locator('#tag').selectOption({label:'面相交'})
  await count(0)
  await p.locator('#tag').selectOption({label:'斜侧下降'})
  await count(2)
  await p.locator('#focus').check()
  assert.equal(await p.locator('.focus .pair img').count(),6)
  await p.locator('#focus').uncheck()
  await p.locator('#tag').selectOption({label:'双眼分图'})
  await count(5)
  await p.locator('#tag').selectOption({label:'眼裂估算'})
  await count(8)
  await p.locator('#tag').selectOption({value:''})
  await p.locator('#query').fill('织田信长')
  await count(5)
  await p.locator('article').first().click()
  await p.locator('[data-angle="耳后"]').click()
  assert.equal(await p.locator('#big img').count(),3)
  await p.locator('#close').click()
  await p.locator('#clear').click()
  await count(248)
  await p.locator('#tag').selectOption({label:'恢复原眼图'})
  await count(47)
  await p.locator('#tag').selectOption({label:'眼缘待查'})
  await count(2)
  await p.locator('#order').selectOption({index:3})
  assert.equal(await p.locator('article code').first().textContent(),'J2-a01_1919 / 01')
  await p.locator('#tag').selectOption({label:'斜侧下降'})
  await count(3)
  await p.locator('#clear').click()
  await p.locator('#tag').selectOption({label:'与历史组共用脸皮'})
  await count(3)
  await p.locator('#query').fill('秀吉')
  await count(1)
  await p.locator('#clear').click()
  await p.locator('#turn').click()
  await p.locator('#looks').check()
  await p.evaluate(async()=>{
   const previews=[...document.querySelectorAll('article .with-look>figure img')]
   if(previews.length!==248)throw Error('Missing original preview')
   for(const img of previews)img.loading='eager'
   await Promise.all(previews.map(i=>i.decode()))
  })
  await p.locator('#related').check()
  await count(300)
  await p.locator('#tag').selectOption({label:'未拟合'})
  await count(9)
  assert.equal(await p.locator('article .pair img').count(),9)
  await p.reload()
  await p.locator('#looks').uncheck()
  await p.evaluate(()=>Promise.all([...document.querySelectorAll('article img')].slice(0,14).map(x=>x.decode())))
  await p.screenshot({path:path.join(dir,'入口.jpg'),quality:94})
  const {rows}=JSON.parse(fs.readFileSync(path.join(dir,'review.json')))
  const groups=[rows.filter(r=>r.slot===1&&r.group==='历史人物'),rows.filter(r=>r.slot===1&&r.group!=='历史人物')]
  const files=new Set()
  async function board(group,slice,name,columns,side,angles,preview=false,compare=false){
   const data=slice.map(r=>{
    const photos=angles.flatMap(a=>(r.photos[a]||[]))
    photos.forEach(f=>files.add(f))
    if(compare)photos.splice(1,0,r.before[angles[0]])
    if(preview)photos.unshift(r.preview)
    return {title:r.num+' '+r.name+' '+r.id+(compare?'　　 原头　/　r142　/　本轮':''),photos:photos.length?photos:[r.preview]}
   })
   await p.setViewportSize({width:columns*(side*(angles.length*2+Number(preview)+Number(compare))+8),height:40})
   await p.evaluate(async({columns,side,data,angles,group})=>{
    document.body.innerHTML=''
    document.body.style.cssText='display:grid;grid-template-columns:repeat('+columns+',1fr);background:#172224'
    for(const r of data){
     const el=document.createElement('div')
     el.style.cssText='margin:3px 4px;overflow:hidden'
     const label=document.createElement('div')
     label.textContent=r.title
     label.style.cssText='white-space:nowrap;overflow:hidden;color:#ecddbf;font:13px/20px Microsoft YaHei'
     el.append(label)
     for(const src of r.photos){
      const im=new Image()
      im.src=src
      im.style.cssText='display:inline-block;vertical-align:top;width:'+side+'px;height:'+side+'px;object-fit:contain'
      el.append(im)
     }
     document.body.append(el)
    }
    await Promise.all(Array.from(document.images,i=>i.decode()))
   },{columns,side,data,angles,group})
   await p.screenshot({path:path.join(dir,name+'.jpg'),fullPage:true,quality:93})
  }
  const byNum=ids=>ids.map(i=>rows[i])
  await board(0,byNum([0,16,77,27,31,52,59,67,69,22,57,88]),'历史组速览',3,168,['正面'],true)
  await board(0,groups[0],'历史组全表',4,160,['正面'],true)
  const examples=byNum([16,77,20,34,97,134,244,254])
  await board(0,examples,'修正对照',2,243,['正面'],false,true)
  await board(0,examples,'斜侧对照',2,243,['斜侧'],false,true)
  await board(0,byNum([3,12,16,36,64,77]),'耳后对照',2,243,['耳后'],false,true)
  await board(0,byNum([20,230,29,173,97,89,59,149]),'问题样本',2,243,['正面'],false,true)
  await board(0,byNum([59,60,149,97]),'斜侧退步与整脸偏差',2,243,['斜侧'],false,true)
  await p.evaluate(async files=>{
   for(let i=0;i<files.length;i+=16)await Promise.all(files.slice(i,i+16).map(src=>{
    const img=new Image()
    img.src=src
    return img.decode()
   }))
  },[...new Set(rows.flatMap(r=>Object.values(r.before)))])
  for(const [g,group] of groups.entries()){
   const batch=g?40:18
   for(let i=0;i<group.length;i+=batch){
    await board(g,group.slice(i,i+batch),'proof-'+g+'-'+i,g?4:2,g?82:78,g?['正面','斜侧']:['正面','斜侧','左侧','右侧','耳后'])
   }
  }
  assert.deepEqual(errors,[])
  console.log('verified frames',files.size)
  assert.equal(files.size,1228)
  assert.equal(files.size,JSON.parse(fs.readFileSync(path.join(dir,'review.json'))).frames)
 }finally{await browser.close()}
}
proof().catch(e=>{console.error(e);process.exitCode=1})
