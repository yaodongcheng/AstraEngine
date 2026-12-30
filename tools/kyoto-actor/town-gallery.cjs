// Bundle a static file:// viewer for one verified set of local captures.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const rev=process.argv[2]||'r22a'
assert.match(rev,/^r\d+[a-z]?$/)
const root=path.resolve(__dirname,'../../ResourceLibrary/characters/studies/kyoto-cast-local',rev)
const read=name=>fs.readFileSync(path.join(root,name))
const {library,html}=JSON.parse(read('manifest.json'))
const records=JSON.parse(read('motion/viewer.json'))
const sha=data=>createHash('sha256').update(data).digest('hex')
assert.equal(sha(read('京之町.html')),html)
assert.equal(records.length,49)
assert.equal(library.clips.length,49)
const base='../'+rev+'/'
const entries=library.clips.map(({name,aliases,category,duration,hash},i)=>{
 const stem=String(i+1).padStart(2,'0')
 const rec=records[i]
 assert.deepEqual([rec.file,rec.clip,rec.source,rec.revision,rec.duration],
                  [stem+'.webm',name,hash,html,duration])
 assert.equal(rec.frames,Math.round(duration*30))
 assert.ok(rec.decodedUnique>2&&rec.decodedUnique<=rec.frames)
 assert.equal(sha(read('motion/preview/'+rec.file)),rec.preview)
 assert.equal(sha(read('motion/full/'+stem+'.mp4')),rec.full)
 assert.ok(read('motion/'+stem+'.jpg').length>0)
 let close
 if(rec.close){
  assert.equal(sha(read('motion/close/'+stem+'.mp4')),rec.close)
  close=base+'motion/close/'+stem+'.mp4'
 }
 return {close,title:[name,...aliases].join(' / '),category,duration,url:base+'motion/preview/'+rec.file,full:base+'motion/full/'+stem+'.mp4',
         poster:base+'motion/'+stem+'.jpg',scene:base+'京之町.html?motion='+encodeURIComponent(name)}
})
// Keep the five original groups, leading with moving gait examples.
const first=['行走','小跑','奔跑','侧移']
const categories=[...new Set(entries.map(c=>c.category))]
const rank=c=>first.includes(c.title)?first.indexOf(c.title):first.length+categories.indexOf(c.category)
entries.sort((a,b)=>rank(a)-rank(b))
let template=fs.readFileSync(path.join(__dirname,'town-gallery.html'),'utf8')
if(process.argv.includes('--hands')){
 const audit=JSON.parse(read('review/hands.json').toString().replace(/^\uFEFF/,''))
 assert.deepEqual([audit.rev,audit.html,audit.hash,audit.rows.length],[rev,html,library.hash,records.length])
 const view=entries.map(e=>{
  const i=Number(path.basename(e.full,'.mp4'))-1
  const r=audit.rows[i]
  assert.deepEqual([r.name,r.samples,r.frames],[records[i].clip,library.clips[i].frames,r.samples])
  for(const side of ['left_digits','right_digits'])assert.equal(r.digitHits[side].checked,r.frames)
  return {...e,...r}
 })
 const review=fs.readFileSync(path.join(__dirname,'town-grip-review.html'),'utf8')
  .replace('REVIEW_ROWS',()=>JSON.stringify(view).replaceAll('<','\\u003c')).replace('REVIEW_REV',rev)
 new (require('node:vm').Script)(review.split('<script>')[1].split('</script>')[0])
 fs.writeFileSync(path.join(root,'手部复查.html'),review)
 template=template.replace('<div class="tools">','<div class="tools"><a href="手部复查.html">手部复查 ↗</a>')
}
const page=template.replace('GALLERY_ROOT',base).replace('GALLERY_CLIPS',()=>JSON.stringify(entries).replaceAll('<','\\u003c'))
new (require('node:vm').Script)(page.split('<script>')[1].split('</script>')[0])
fs.writeFileSync(path.join(root,'市井动作图录.html'),page)
console.log('Clips',entries.length,'categories',categories.length,'frames',records.reduce((n,r)=>n+r.frames,0))
