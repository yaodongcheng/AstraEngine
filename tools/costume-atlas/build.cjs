const fs=require('node:fs'),path=require('node:path')
const [folder,name='衣装图鉴.html']=process.argv.slice(2)
const read=f=>fs.readFileSync(path.join(folder,f),'utf8')
const {groups,files}=JSON.parse(read('sources.json'))
const records=JSON.parse(read('records.json'))
const plates=JSON.parse(read('plates.json')),images={}
const dir=path.basename(name,'.html')+'-plates'
fs.mkdirSync(path.join(folder,dir))
let bytes=0
for(const [id,views] of Object.entries(plates)){
 const seq=Object.keys(images).length
 const script='receive('+seq+','+JSON.stringify(views)+')'
 bytes+=Buffer.byteLength(script)
 fs.writeFileSync(path.join(folder,dir,seq+'.js'),script,{flag:'wx'})
 images[id]={seq}
}
for(const row of records.items)if(row.parts.length&&!images[row.mod+'/'+row.mesh])throw Error(row.id)
for(const set of records.sets)if(!images[set.image])throw Error(set.image)
const data={...records,groups,files,images,dir,bytes}
const template=fs.readFileSync(path.join(__dirname,'viewer.html'),'utf8')
const text=template.replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
fs.writeFileSync(path.join(folder,name),text,{flag:'wx'})
console.log(name,Buffer.byteLength(text),bytes,Buffer.byteLength(text)+bytes)
