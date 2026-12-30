const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [root,target='r36',key='faces']=process.argv.slice(2)
const diagnose=key==='repair'
const options=diagnose?[
 ['R36 · 原例','r36/roots'],
 ['R38 · 失败的分段','r38/tress'],
 ['R39 · 原图全模',target+'/nativeface'],
 ['R39 · 不分段',target+'/complete'],
 ['R39 · 分段与显式编号',target+'/tress']
]:[
 ['R27 · 旧发际','r27/roots'],
 ['R35 · 受光与轮廓','r35/face'],
 ['R35 · 发型首版','r35/locks'],
 ['R35 · 两项合并','r35/both'],
 ['R36 · 细发修订','r36/roots']
]
const faceNames=['壮年男子','青年男子','町中女子','年长男子','年轻女子','中年女子','年长女子','工匠男子']
const marks=[]
const sets=options.map(([name,folder],i)=>{
 const report=JSON.parse(fs.readFileSync(path.join(root,folder,'report.json'),'utf8'))
 assert.deepEqual(report.errors,[])
 assert.equal(report.frames.length,28)
 const src='../'+folder+'/'
 const list=report.frames.map(({id,eye,yaw,pitch,width,height,msaa,device,missing},j)=>{
  const setup={id,eye,yaw,pitch,width,height,msaa,device}
  if(i)assert.deepEqual(setup,marks[j])
  else marks.push(setup)
  assert.equal(msaa,4)
  assert(!missing)
  assert(fs.statSync(path.join(root,folder,id+'.jpg')).size>1000)
  return src+id+'.jpg'
 })
 return {name,list,src,query:report.query}
})
const title=marks.map(({id},j)=>j<24?faceNames[Math.floor(j/3)]+' · '+['正面','左前','右侧'][j%3]:['短须 · 正面','短须 · 左前','霜须 · 正面','霜须 · 左前'][j-24])
let html=fs.readFileSync(path.join(__dirname,'portraits-compare.html'),'utf8').replace('/*INPUT*/',()=>JSON.stringify({sets,title}).replaceAll('<','\\u003c'))
if(diagnose)html=html.replace(/拖动分界线，近看[^<]+/,()=> '两侧默认为同一版标准图输入，左侧完整提交，右侧跳过已隐藏的发须网格并显式传递脸部编号。可切换至 R38 失败版本，检查异常肤色和丢失的纹理。原图全模使用不同的输入精度。')
fs.writeFileSync(path.join(root,target,key+'.html'),html,{flag:'wx'})
console.log(sets.length*marks.length,'matched frames')
