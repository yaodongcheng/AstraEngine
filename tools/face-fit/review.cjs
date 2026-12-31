// Hardware WebGL review. Preserve every frame in a fresh subdirectory.
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [revision,session,task='neutral']=process.argv.slice(2)
assert(['neutral','expression'].includes(task))
const paired=task==='expression'
assert.match(revision,/^r\d+[a-z]?$/)
assert.match(session,/^[a-z0-9-]+$/)
const out=path.join(root,revision,session)
fs.mkdirSync(out)
async function main(){
 const b=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
  const p=await b.newPage({viewport:{width:960,height:860}})
  p.setDefaultNavigationTimeout(300000)
  p.setDefaultTimeout(120000)
  p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,280))})
  await p.goto(pathToFileURL(path.join(root,revision,'京之町.html')).href)
  await p.waitForFunction(()=>window.templeStats?.frames>5||document.body.innerText.includes('无法显示场景'),null,{timeout:60000})
  await p.screenshot({path:path.join(out,'initial.jpg')})
  const gpu=await p.evaluate(()=>{
   const g=document.querySelector('#view').getContext('webgl2')
   return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  console.log(gpu)
  await p.evaluate(()=>{
   fitStudy.sim.paused=true
   document.querySelector('#fitting').style.display='none'
   document.querySelector('#streetDock').style.opacity='0'
  })
  const frames=[]
  for(const i of [6,0,1,2,3,4,5]){
   await p.evaluate(k=>fitStudy.choose(k),i)
   for(const angle of paired?['斜侧','正面']:['左侧','右侧','耳后','背面','斜侧','正面']){
    await p.evaluate(name=>[...document.querySelectorAll('#shijoTools button')].find(b=>b.textContent===name).click(),angle)
    for(const mood of paired?[2,3,4]:[1]){
     if(paired)await p.evaluate(index=>{
      const m=document.querySelector('[aria-label="表情"]')
      m.selectedIndex=index;m.onchange()
     },mood)
    for(const mode of paired?['original','param']:['original','free','param']){
     for(const gray of paired?[false]:[false,true]){
      if(gray&&angle!=='正面'&&angle!=='左侧')continue
      const meta=await p.evaluate(async args=>{
       const f=window.fitStudy
       Object.assign(f,args);f.refresh()
       for(let n=0;n<3;n++)await new Promise(r=>requestAnimationFrame(r))
       return {model:f.actor().faceId,index:f.index,frame:templeStats.frames,gl:document.querySelector('#view').getContext('webgl2').getError()}
      },{mode,gray})
      assert.equal(meta.model,i===6?54:i)
      assert.equal(meta.index,i)
      assert.equal(meta.gl,0)
      const name=[i,angle,mode,paired?'mood'+mood:gray?'gray':'day'].join('-')+'.jpg'
      await p.screenshot({path:path.join(out,name),quality:95})
      frames.push({name,...meta})
     }
    }
    }
   }
   console.log(i,frames.length)
   fs.writeFileSync(path.join(out,'review.json'),JSON.stringify({gpu,frames,errors}))
  }
  assert.deepEqual(errors,[])
  assert.equal(frames.length,paired?84:168)
  if(paired){
   const groups=['闭眼','张嘴','微笑'].map((name,k)=>{
    const rows=[6,0,1,2,3,4,5].map(i=>'<div>'+['正面','斜侧'].flatMap(a=>['original','param'].map(m=>{
     const photo=[i,a,m,'mood'+(k+2)].join('-')+'.jpg'
     assert(frames.some(f=>f.name===photo))
     return '<a href="'+photo+'"><img src="'+photo+'"></a>'
    })).join('')+'</div>')
    return '<section><h2>'+name+'</h2>'+rows.join('')+'</section>'
   })
   const file=path.join(out,'表情.html')
   fs.writeFileSync(file,`<!doctype html><meta charset="utf-8"><title>七人表情对照</title>
   <style>body{width:min(98%,1400px);margin:auto;background:#121d1a;color:#f0dcc3;font-family:sans-serif}div,header{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;text-align:center;margin:3px 0}
   header{position:sticky;top:0;background:#293937;padding:10px}a{aspect-ratio:1.28;overflow:hidden}img{display:block;width:216%;margin:-55% 0 0 -58%}h2{font:20px serif;margin:12px}</style>
   <p>依次为独立挑战、成年男女、老年男女和两名儿童。暂停街景，固定表情和机位，点击查看全帧。</p>
   <header>正面原件<span>正面参数</span><span>斜侧原件</span><span>斜侧参数</span></header>${groups.join('')}`,{flag:'wx'})
   await p.goto(pathToFileURL(file).href)
   await p.addStyleTag({content:'p{display:none}header{position:static}'})
   for(let i=0;i<3;i++){
    await p.evaluate(k=>document.querySelectorAll('section').forEach((s,j)=>s.hidden=j!==k),i)
    await p.screenshot({path:path.join(out,'group'+i+'.jpg'),quality:94,fullPage:true})
   }
  }
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
