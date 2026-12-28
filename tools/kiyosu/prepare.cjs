const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),z=require('node:zlib')
const hash=x=>crypto.createHash('sha256').update(x).digest('hex')
module.exports=function prepare(dir){
const read=name=>fs.readFileSync(path.join(dir,name))
const html=read('清洲桥市.html'),map=read('清洲城町入口.html')
if(hash(map)!=='88138d7e387d1937eaeabcbe9e3de9bc73e9923e485d97f72966210779724600')throw Error('Check the source map')
if(hash(html)!=='9a4e87b0e4ecd314e7303e40b8cd572488c86398f9816e6fe583536ef743394c')throw Error('Check the source study before updating the pack')
const assets=[]
const template=Buffer.from(html.toString().replace(/[A-Za-z0-9+/=]{16000,}/g,s=>{
 const bytes=Buffer.from(s,'base64')
 if(bytes.toString('base64')!==s)throw Error('Not canonical base64')
 assets.push(bytes)
 return '@@K'+assets.length+'@@'
}))
if(assets.length!==3)throw Error('Asset count')
const [recipe,branch,swatch]=assets
const parts=[]
for(let j=0,i=20;j<5;j++){
 const n=recipe.readUInt32LE(4*j)
 parts.push(recipe.subarray(i,i+n));i+=n
 if(j===4&&i!==recipe.length)throw Error('Recipe size')
}
return {hash,z,html,map,template,recipe,branch,swatch,parts}
}
