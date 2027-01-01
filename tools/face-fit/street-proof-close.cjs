// Verify the review page itself and its paired full-resolution links.
// The overview uses browser layout; the raw comparison frames are never modified.
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const dir=path.join(root,version)
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1640,height:1150}})
  await p.goto(pathToFileURL(path.join(dir,'近景与街道复核.html')).href)
  assert.equal(await p.locator('article').count(),168)
  await p.addStyleTag({content:`
   nav,h1,h2,p{display:none}body{padding:0}section{gap:5px}
   h3{font:12px/18px "Microsoft YaHei";margin:0;white-space:nowrap;overflow:hidden}
   section>div{min-width:0}article{display:block}article a:first-child{display:none}img{object-fit:cover}
   #front+section,#outfit+section{grid-template-columns:repeat(9,minmax(0,1fr))}
   #front+section img{aspect-ratio:1}#outfit+section img{aspect-ratio:.8}
   #detail+section{grid-template-columns:repeat(6,minmax(0,1fr))}#detail+section img{aspect-ratio:1.5}
   #street+section{grid-template-columns:repeat(4,minmax(0,1fr))}
   `})
  for(const name of ['detail','front','outfit','street']){
   const section=p.locator('#'+name+' + section')
   await section.evaluate(async node=>{
    if(node.scrollWidth>node.clientWidth)throw Error('Overview overflow')
    const images=[...node.querySelectorAll('img')]
    for(let i=0;i<images.length;i+=12)await Promise.all(images.slice(i,i+12).map(async x=>{
     x.loading='eager'
     await x.decode()
     if(x.naturalWidth!==1280||x.naturalHeight!==720||x.parentNode.href!==x.src)throw Error(x.src)
    }))
   })
   const file=path.join(dir,'overview-'+name+'.jpg')
   fs.writeFileSync(file,await section.screenshot({type:'jpeg',quality:97}),{flag:'wx'})
   console.log(name,await section.locator('article').count())
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
