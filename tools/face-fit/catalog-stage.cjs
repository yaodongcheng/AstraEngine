// Isolated neutral head bench. Stream one appearance into the r133 renderer.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {root,read,sha}=require('./inputs.cjs')
const {splitScalp}=require('./catalog-seam.js')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version)
const destination=process.argv[3]||version
assert.match(destination,/^r\d+[a-z]?$/)
const dest=path.join(root,destination)
if(dest!==out)fs.mkdirSync(dest)
const base=path.resolve(__dirname,'../../ResourceLibrary/characters/jp-sengoku/packages/general-1.1.0')
const load=f=>JSON.parse(fs.readFileSync(path.join(out,f)))
const table=fs.readFileSync(path.join(base,'Metadata/角色表.json'))
assert.equal(sha(table),load('inventory.json').catalog)
const rows=load('sources.json')
const looks=JSON.parse(table).characters
const assets=path.join(out,'streams')
fs.mkdirSync(assets,{recursive:true})
const stream=(key,object)=>{
 const filename=path.join(assets,key+'.js')
 if(!fs.existsSync(filename))fs.writeFileSync(filename,'window.receiveHead('+JSON.stringify(object)+')',{flag:'wx'})
}
function map(key){
 if(fs.existsSync(path.join(assets,key+'.js')))return
 const bytes=fs.readFileSync(path.join(out,'maps',key))
 assert.equal(sha(bytes),key)
 const type=bytes[0]===137?'png':bytes[0]===255?'jpeg':'webp'
 stream(key,'data:image/'+type+';base64,'+bytes.toString('base64'))
}
const index=[]
for(const [num,row] of rows.entries()){
 const source=looks.find(r=>r.id===row.id)
 const {id,slot,key,variant,skinTex,eyeTex}=row
 const name=source.person||source.displayName
 const entry={num,id,slot,key,variant,skinTex,eyeTex,name,group:row.group,reason:row.reason}
 // Special NPC textures use the same upper left atlas quadrant as the crowd.
 // These four keep authored [0,1] UVs in their streams. Scale both columns once.
 if(/^ch(002|003|004|023)_/.test(row.skin?.[0]?.name))entry.atlasScale=.5
 if(key){
  const resultFile='output/'+key+'.json'
  if(row.eye&&!fs.existsSync(path.join(out,resultFile))){
   if(process.argv[4]==='probe'&&dest!==out){index.push({num,id,slot,name,group:row.group});continue}
   throw Error('Still fitting '+id)
  }
  const result=row.eye?load(resultFile):{reason:'缺少独立眼球，仅核对原件'}
  entry.component=!row.eye
  Object.assign(entry,{metrics:result.metrics,estimate:!!result.rimWarning,reason:result.reason})
  if(result.aperture)entry.aperture=result.aperture
  if(result.embedded){
   entry.embedded=result.embedded
   stream('src-'+key,load('output/'+key+'.outer'))
   stream('eye-'+variant,load('output/'+key+'.iris'))
  }else{
   stream('src-'+key,load('inputs/'+key+'.json'))
   stream('eye-'+variant,load('inputs/'+variant+'.eye'))
  }
  if(result.metrics)stream('fit-'+key,load('output/'+key+'.mesh'))
  map(skinTex)
  if(row.eye)map(eyeTex)
  if(row.secondEye){
   map(row.secondEye)
   entry.secondEye=row.secondEye
  }
 }
 index.push(entry)
}
function install(gl,meshes,textures,decode,bind,joint,origin,split){
 const head=part=>meshes.find(m=>m.model===0&&m.part===part)
 const skin=head(1),eye=head(7)
 const tex=textures.length
 const cache=new Map()
 function get(key){
  if(cache.has(key))return Promise.resolve(cache.get(key))
  return new Promise((resolve,reject)=>{
   const s=document.createElement('script')
   window.receiveHead=x=>{cache.set(key,x);resolve(x)}
   s.src='../'+origin+'/streams/'+key+'.js'
   s.onerror=()=>reject(Error(s.src))
   s.onload=()=>s.remove()
   document.head.appendChild(s)
  })
 }
 async function image(key){
  const url=await get(key)
  const img=new Image()
  img.src=url
  await img.decode()
  return img
 }
 async function texture(key,slot,other){
  let img=await image(key)
  if(other){
   const right=await image(other),atlas=document.createElement('canvas')
   atlas.width=2*Math.max(img.width,right.width)
   atlas.height=Math.max(img.height,right.height)
   const ctx=atlas.getContext('2d')
   ctx.drawImage(img,0,0,atlas.width/2,atlas.height)
   ctx.drawImage(right,atlas.width/2,0,atlas.width/2,atlas.height)
   img=atlas
  }
  const t=textures[slot]??gl.createTexture()
  textures[slot]=t
  bind(0,gl.TEXTURE_2D,t)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }
 async function upload(mesh,raw,slot,scale=1,scalp=false){
  let [v,i]=await Promise.all([decode(raw.v),decode(raw.i)])
  let count=raw.count
  if(v.byteLength!==48*count||mesh.width!==4)throw Error('Invalid head stream')
  if(scale!==1){
   const stream=new Float32Array(v.buffer??v,v.byteOffset??0,12*count)
   for(let i=0;i<count;i++){
    stream[12*i+6]*=scale
    stream[12*i+7]*=scale
   }
  }
  if(scalp){
   const xyz=new Float32Array(v.buffer??v,v.byteOffset??0,12*count)
   const tri=new Uint16Array(i.buffer??i,i.byteOffset??0,i.byteLength/2)
   ;[v,i]=split(xyz,tri)
   count=v.length/12
  }
  const joints=new Uint8Array(4*count),weights=new Float32Array(4*count)
  for(let j=0;j<count;j++){joints[4*j]=joint;weights[4*j]=1}
  gl.bindVertexArray(mesh.vao)
  for(const [at,bytes] of [[0,v],[4,new Uint8Array(8*count)],[7,new Int8Array(4*count)],[8,joints],[9,weights],[12,new Uint8Array(count).fill(255)]]){
   const buffer=gl.getVertexAttrib(at,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)
   if(!buffer)continue
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.DYNAMIC_DRAW)
  }
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,i,gl.DYNAMIC_DRAW)
  gl.bindVertexArray(null)
  mesh.count=i.byteLength/2
  mesh.normalSlot=-1
  mesh.shape=[.032,.103,1.541,1.465]
  mesh.texId=slot
 }
 let previous=null
 window.inspectHead=async(row,mode)=>{
  if(row.variant!==previous){
   cache.clear()
   skin.streetMask=eye.streetMask=row.id.startsWith('npc')?1:0
   await texture(row.skinTex,tex)
   if(row.component)eye.count=0
   else{
    await texture(row.embedded?row.skinTex:row.eyeTex,tex+1,row.secondEye)
    await upload(eye,await get('eye-'+row.variant),tex+1)
   }
   previous=row.variant
  }
  await upload(skin,await get(mode+'-'+row.key),tex,row.atlasScale,mode==='fit'&&row.id.startsWith('J1-'))
  for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
  if(gl.getError())throw Error('WebGL upload failed')
  return [skin.count/3,eye.count/3]
 }
}
const rig=require('../kyoto-living/rig-order.js').cityRigOrder(require('../kyoto-actor/humanoid.js').humanoid()).human
const joint=rig.names.indexOf('head')
assert(joint>0)
let page=read('r133/京之町.html','9110cc6131843520ff766e6d5476d58e5b16b97fb0fcf2e637af0d7547bf2096')
function patch(key,replacement){
 assert.equal(page.split(key).length,2,key)
 page=page.replace(key,()=>replacement)
}
patch('statsB.faces=meshes.map(m=>m.count/3)',`;(${install})(gl,meshes,textures,decode,bind,${joint},'${version}',${splitScalp})
 statsB.faces=meshes.map(m=>m.count/3)`)
patch('function shijoWorn(m,a){',`function shijoWorn(m,a){
 if(a.faceId===0&&window.catalogActive&&[0,2,6,8].includes(m.part))return false`)
patch('<title>四条市 · 通用捏脸研究 | Astra</title>','<title>日式角色库 · 中性头检查台</title>')
patch('</body>',`<style>#fitting,#streetDock{display:none!important}#bench{position:fixed;z-index:999;left:12px;top:12px;background:#132320ef;color:#ffedcc;font:14px sans-serif;padding:12px;max-width:310px}#bench select,#bench button{padding:6px;margin:4px 0;max-width:100%}</style>
<div id="bench">角色库 · 中性头 · 统一检查身模<br><select></select><br><button>原件</button> <button>参数</button> <button>正面</button> <button>斜侧</button> <button>左侧</button> <button>右侧</button> <button>耳后</button><p>加载中</p></div>
<script>
window.catalogRows=${JSON.stringify(index).replaceAll('<','\\u003c')};
(async()=>{
 const box=document.querySelector('#bench'),pick=box.querySelector('select'),note=box.querySelector('p')
 const list=catalogRows.filter(r=>r.key)
 for(const r of list)pick.add(new Option(r.name+' / '+r.id+' / '+r.slot))
 while(!window.templeStats?.frames)await new Promise(requestAnimationFrame)
 fitStudy.sim.paused=true;fitStudy.mode='original';fitStudy.choose(0);window.catalogActive=true
 const buttons=[...box.querySelectorAll('button')]
 let mode='src'
 window.headView=angle=>[...document.querySelectorAll('#shijoTools button')].find(b=>b.textContent===angle).click()
 async function show(which){
  pick.disabled=true;buttons.forEach(b=>b.disabled=true)
  const r=list[pick.selectedIndex]
  mode=r.metrics?which:'src'
  note.textContent='加载中'
  try{
   await inspectHead(r,mode)
   note.textContent=(mode==='src'?'原件':'统一头模')+' · '+(r.reason?'拟合失败':r.estimate?'眼裂估算':'中性拟合')+' · 非服饰复原'
  }finally{pick.disabled=false;buttons.forEach(b=>b.disabled=false);buttons[1].disabled=!r.metrics}
 }
 pick.onchange=()=>show(mode)
 buttons.forEach((b,i)=>b.onclick=()=>i<2?show(i?'fit':'src'):headView(b.textContent))
 headView('正面')
 const at=list.findIndex(r=>r.num===Number(location.hash.slice(1)))
 pick.selectedIndex=Math.max(0,at)
 await show('src')
 window.benchReady=true
})().catch(e=>{document.querySelector('#bench p').textContent=e.message;throw e})
</script></body>`)
for(const [name,data] of [['bench.json',JSON.stringify(index)],['检查台.html',page]]){
 const file=path.join(dest,name)
 fs.writeFileSync(file,data,{flag:'wx'})
}
console.log(index.length,'slots',index.filter(x=>x.metrics).length,'fitted')
