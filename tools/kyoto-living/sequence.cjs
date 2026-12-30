// Keep the whole run. Include obstructed or failed frames in recorder order.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [dir,output='details',...groups]=process.argv.slice(2)
assert(/^[a-z0-9-]+$/.test(output))
const read=f=>fs.readFileSync(path.join(dir,f),'utf8')
const files=groups.map(arg=>{
 const [folder,title,detail]=arg.split('|')
 assert(/^[a-z0-9-]+$/.test(folder))
 const raw=JSON.parse(read(folder+'/report.json'))
 const list=raw.frames.map(({id,frames,people,info,trail},index)=>{
  const src=folder+'/'+id+'.jpg'
  assert(fs.statSync(path.join(dir,src)).size>0)
  const state=raw.items?.[index]
  return {src,id,frames,visible:people.visible,state:state?.task||trail?.[3]||'',stock:state?.stock,drops:info.drops}
 })
 assert(list.length)
 return {folder,title,detail,list,errors:raw.errors.length+Number(!!raw.checkFailure),query:raw.query,filename:raw.filename}
})
const html=fs.readFileSync(path.join(__dirname,'sequence.html'),'utf8')
 .replace('/*SHOTS*/',()=>JSON.stringify(files).replaceAll('<','\\u003c'))
 .replace('/*VERSION*/',()=>path.basename(dir).toUpperCase())
fs.writeFileSync(path.join(dir,output+'.html'),html,{flag:'wx'})
console.log('sequence',groups.length,files.reduce((n,x)=>n+x.list.length,0))
