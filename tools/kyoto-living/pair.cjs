const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto')
const [dir,name='views',label='compare']=process.argv.slice(2)
const root=path.resolve(dir),read=f=>fs.readFileSync(path.join(root,name,f)),load=f=>JSON.parse(read(f))
const summary=load('summary.json'),sides=summary.order.split(',')
assert.deepEqual(sides,['r19e','native','standard'])
const versions=Object.fromEntries(sides.map(id=>{
 const {rows,sha,query,meta,errors}=load(id+'/log.json')
 assert.equal(rows.length,summary.count)
 const middle=rows.map(({i,label,image,eye,light,ready,missing,fetching,nearFallback,people,identities,world})=>{
  assert.equal(createHash('sha256').update(read(id+'/'+i+'.png')).digest('hex'),image)
  return {i,label,eye,light,ready,missing,fetching,nearFallback,visible:people?.visible,identities,world,lods:people?.lods}
 })
 return [id,{sha,query,errors,rows:middle,info:meta.device}]
}))
const source=fs.readFileSync(path.join(__dirname,'pair.html'),'utf8')
const run={name,summary,versions}
const html=source.replace('/* DATA */',()=>JSON.stringify(run).replaceAll('<','\\u003c'))
fs.writeFileSync(path.join(root,label+'.html'),html,{flag:'wx'})
console.log({name,count:summary.count,findings:summary.findings.length})
