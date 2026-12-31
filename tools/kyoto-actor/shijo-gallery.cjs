// Assemble the review only from the actual 54-person inspection captures.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [, ,revision,shots]=process.argv
assert.match(revision,/^r\d+[a-z]?$/)
const root=path.resolve(__dirname,'../../ResourceLibrary/reference/studies/kyoto-cast-local',revision)
const records=JSON.parse(fs.readFileSync(path.join(shots,revision+'roster.json')))
const people=records.find(x=>x.n===54).actors
const order=people.slice(36).concat(people.slice(0,36))
assert.equal(new Set(order.map(a=>a.code)).size,54)
const views=path.join(root,'views')
fs.mkdirSync(views)
function copy(file,to){
 fs.copyFileSync(path.join(shots,revision+file),to,fs.constants.COPYFILE_EXCL)
}
for(const file of fs.readdirSync(shots)){
 if(file.startsWith(revision+'-')&&file.endsWith('.jpg'))
  copy(file.slice(revision.length),path.join(views,file.slice(revision.length+1)))
}
for(let i=0;i<54;i++)for(const k of ['f','w'])assert(fs.statSync(path.join(views,k+i+'.jpg')).size>2048)
for(const file of ['bench.json','roster.json','angles.jpg','mix.jpg','f0grid.jpg','f1grid.jpg','f2grid.jpg','w0grid.jpg','w1grid.jpg','w2grid.jpg'])
 copy(file,path.join(root,file))
const html=fs.readFileSync(path.join(__dirname,'shijo-gallery.html'),'utf8')
fs.writeFileSync(path.join(root,'町人图鉴.html'),html.replace('ROSTER_DATA',JSON.stringify(order)),{flag:'wx'})
