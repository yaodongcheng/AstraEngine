// Read archived files independently of the live builder. Detect a changed
// district module even if each file separately matches its own stored hash.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path')
const [root,first,last,out]=process.argv.slice(2)
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const rows=[],skipped=[]
for(let i=Number(first);i<=Number(last);i++){
 const label='r'+i,dir=path.join(root,label),manifest=path.join(dir,'sources.json')
 if(!fs.existsSync(manifest)){skipped.push(label);continue}
 const {reports,modules}=JSON.parse(fs.readFileSync(manifest,'utf8'))
 const pages=reports.map(({name,sha,bytes})=>{
  const raw=fs.readFileSync(path.join(dir,name)),s=raw.toString('utf8')
  const begin=s.indexOf('function marketLife(lots'),end=s.indexOf(' return sim\n}',begin)
  const body=begin<0||end<0?null:s.slice(begin,end+13)
  return {name,bytes:raw.length,sha:hash(raw),matches:raw.length===bytes&&hash(raw)===sha,district:body&&hash(body)}
 })
 const delta=pages.length===2?pages[1].bytes-pages[0].bytes:null
 const same=pages.length===2&&pages[0].district&&pages[0].district===pages[1].district
 const ok=!!(same&&pages.every(p=>p.matches))
 rows.push({label,pages,delta,declared:modules['district.js'],ok})
}
const mismatches=rows.filter(r=>!r.ok).map(r=>r.label)
const result={scope:'Each page hash and size, pair marketLife source only. No claim of pixel equivalence.',skipped,rows,mismatches}
console.log({pairs:rows.length,skipped,mismatches,deltas:[...new Set(rows.map(r=>r.delta))]})
if(out)fs.writeFileSync(path.join(root,out),JSON.stringify(result,null,2),{flag:'wx'})
if(mismatches.length)process.exitCode=1
