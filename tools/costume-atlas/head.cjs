const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [pw,three,folder,version]=process.argv.slice(2)
const out=path.join(folder,version)
const full=fs.readFileSync(path.join(folder,'head.glb'))
require('../kyoto-actor/legacy-head.cjs').checkUpstream(path.resolve(folder),full)
fs.mkdirSync(out)
const write=(n,b)=>fs.writeFileSync(path.join(out,n),b,{flag:'wx'})
function compile(label,model){
 const modules={
  'three-core':'build/three.core.js',three:'build/three.module.js',
  geometry:'examples/jsm/utils/BufferGeometryUtils.js',skeleton:'examples/jsm/utils/SkeletonUtils.js',
  loader:'examples/jsm/loaders/GLTFLoader.js'
 }
 const imports={}
 for(const [key,file] of Object.entries(modules)){
  const src=fs.readFileSync(path.join(three,file),'utf8')
   .replaceAll("'./three.core.js'","'three-core'")
   .replaceAll("'../utils/BufferGeometryUtils.js'","'geometry'")
   .replaceAll("'../utils/SkeletonUtils.js'","'skeleton'")
  imports[key]='data:text/javascript;base64,'+Buffer.from(src).toString('base64')
 }
 const template=fs.readFileSync(path.join(__dirname,'head.html'),'utf8')
 const html=template.replace('<!--LICENSE-->',()=>'<'+'!--'+fs.readFileSync(path.join(three,'LICENSE'),'utf8')+'-->')
  .replace('/*IMPORTS*/',()=>JSON.stringify({imports})).replace('/*GLB*/',model.toString('base64')).replace('/*LABEL*/',label)
 write(label+'.html',html)
 return Buffer.byteLength(html)
}
function integer(x){const b=Buffer.alloc(4);b.writeUInt32LE(x);return b}
function pack(data,pad=0){return Buffer.concat([data,Buffer.alloc((4-data.length%4)%4,pad)])}
async function optimize(page,src){
 const len=src.readUInt32LE(12),g=JSON.parse(src.toString('utf8',20,20+len))
 const binary=src.subarray(28+len),chunks=[]
 assert.equal(g.buffers.length,1)
 let offset=0
 for(const [index,v] of g.bufferViews.entries()){
  let bytes=binary.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)
  const image=g.images.find(a=>a.bufferView===index)
  if(image){
   assert.equal(image.mimeType,'image/png')
   const result=await page.evaluate(async encoded=>{
    const png=new Image()
    png.src='data:image/png;base64,'+encoded
    await png.decode()
    const c=document.createElement('canvas')
    c.width=png.width;c.height=png.height
    c.getContext('2d').drawImage(png,0,0)
    const webp=c.toDataURL('image/webp',.95)
    if(!webp.startsWith('data:image/webp'))throw Error('WebP unavailable')
    return webp.split(',')[1]
   },bytes.toString('base64'))
   bytes=Buffer.from(result,'base64')
   image.mimeType='image/webp'
  }
  v.byteOffset=offset
  v.byteLength=bytes.length
  const data=pack(bytes)
  chunks.push(data)
  offset+=data.length
 }
 g.buffers[0].byteLength=offset
 for(const t of g.textures){
  t.extensions={...t.extensions,EXT_texture_webp:{source:t.source}}
  delete t.source
 }
 for(const name of ['extensionsRequired','extensionsUsed'])g[name]=[...g[name]||[],'EXT_texture_webp']
 const json=pack(Buffer.from(JSON.stringify(g)),32)
 return Buffer.concat([Buffer.from('glTF'),integer(2),integer(28+json.length+offset),integer(json.length),Buffer.from('JSON'),json,integer(offset),Buffer.from('BIN\0'),...chunks])
}
async function main(){
 const browser=await require(pw).chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({offline:true})
  const small=await optimize(page,full)
  write('head-webp.glb',small)
  const bytes={full:full.length,webp:small.length,originalPage:compile('原图',full),webpPage:compile('压缩',small)}
  console.log(bytes)
  write('bytes.json',JSON.stringify(bytes,null,2))
 }finally{await browser.close()}
}
main()
