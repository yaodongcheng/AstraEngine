const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [root,label='knees',before='seated',after='lap']=process.argv.slice(2)
const read=(...parts)=>fs.readFileSync(path.join(root,...parts),'utf8')
let ref=null
const title=[],marks=[]
const names={ume:'梅染',ai:'藍染',asagi:'浅葱'}
const earlier=process.argv[6]
const sets=[before,after,earlier].filter(Boolean).map((folder,i)=>{
 const data=JSON.parse(read(folder,'report.json'))
 assert(!data.checkFailure)
 assert.deepEqual(data.errors,[])
 assert.equal(data.frames.length,48)
 assert.deepEqual(data.seams.length,48)
 const query=new URLSearchParams(data.query)
 assert.equal(query.has('lap'),!!i)
 query.delete('lap')
 if(i)assert.equal(ref,query.toString())
 else ref=query.toString()
 const list=data.frames.map(({id,eye,yaw,pitch,width,height,msaa,device,missing,failures},j)=>{
  const pose=data.seams[j],image=folder+'/'+id+'.jpg'
  assert(fs.statSync(path.join(root,image)).size>1000)
  assert(!missing&&!failures.length)
  assert.equal(msaa,4)
  const mark={id,eye,yaw,pitch,width,height,msaa,device,pose}
  if(i)assert.deepEqual(mark,marks[j])
  else{
   marks.push(mark)
   title.push([names[pose.id],pose.action,pose.age+' 秒',['屈膝一','屈膝二','屈膝三','屈膝四','斜前','侧面','掌下','右膝'][j%8]].join(' · '))
  }
  return image
 })
 return {list,query:data.query,src:folder+'/',name:i===2?'第一版 · 膝前延展':i===1?(earlier?'第二版 · 托住足背':'坐姿受压与延展'):'原版长裾'}
})
const note=earlier?'原版和第一版来自 R40，第二版来自 R41，两版之间另有城市调度和转头改动，工坊未启用后二者。':'两个选项只差 lap 开关。'
const html=fs.readFileSync(path.join(__dirname,'portraits-compare.html'),'utf8')
 .replaceAll('町人面貌','落座时的衣裾').replace('五组实机对照','六组实机对照')
 .replace('a.value=3;b.value=4;angle.value=9','a.value=0;b.value=1;angle.value=6')
 .replace(/<p>拖动分界线[^<]+/,'<p>拖动比较衣裾在膝盖和手掌下方的变化。三套衣装各试正坐和盘坐，保留四个屈膝时刻、两个原机位和两个局部角度。')
 .replace(/<p>保留每版[^<]+/,'<p>同一完整城市内工坊。'+note+'核对了机位、动作、时间、网格层级、装配、设备和抗锯齿。这里按动作时钟逐姿势取样，未锁定街道背景与光影。不能据此单独判断动作在连续播放时是否稳定。')
 .replace('/*INPUT*/',()=>JSON.stringify({sets,title}).replaceAll('<','\\u003c'))
fs.writeFileSync(path.join(root,label+'.html'),html,{flag:'wx'})
console.log('matched',marks.length,'poses at',marks[0].device)
