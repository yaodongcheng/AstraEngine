const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto'),{gzipSync}=require('node:zlib')
const {manifest,link,verify}=require('./bind.cjs')
const human=require('./humanoid.js').humanoid()
const legacyHead=require('./legacy-head.cjs')
const [dir,version,op,lookup]=legacyHead.regressionArgs(process.argv.slice(2))
const root=path.resolve(dir),out=path.join(root,version),city=path.dirname(path.dirname(root))
const read=n=>fs.readFileSync(path.resolve(root,n))
const source=n=>fs.readFileSync(path.join(__dirname,n),'utf8').replaceAll('\r','').replaceAll('export function','function')
const sha=b=>createHash('sha256').update(b).digest('hex')
const write=(n,b)=>fs.writeFileSync(path.join(out,n),b,{flag:'wx'})
const image=(mime,b)=>'data:'+mime+';base64,'+b.toString('base64')
const encode=buf=>gzipSync(buf,{level:7}).toString('base64')
const {columns}=require('./columns.js')
const packed=(v,i,stride)=>({v:encode(columns(v,stride)),i:encode(columns(i,1)),stride})
const suit=read('workwear.png')
const cloth=require('./cloth.cjs').compile(require(path.join(root,'cut-m.cjs')),suit.readUInt32BE(16),suit.readUInt32BE(20))
const joints=link(cloth.v,12,human,cloth.pieces)
function head(buf,native){
 const len=buf.readUInt32LE(12),g=JSON.parse(buf.toString('utf8',20,20+len))
 assert.deepEqual(g.nodes.filter(n=>n.mesh!=null).map(n=>n.name),['Hair_fibres','Hair_volume','Hair_tie','Chin_fibres','Left_ear','Right_ear','Head_and_neck'])
 function block(i){
  const v=g.bufferViews[i],offset=28+len+v.byteOffset
  return buf.subarray(offset,offset+v.byteLength)
 }
 function accessor(i){
  if(i==null)return
  const a=g.accessors[i],b=block(a.bufferView)
  const T=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType]
  const size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]
  const stride=g.bufferViews[a.bufferView].byteStride
  assert(size&&(!stride||stride===size*T.BYTES_PER_ELEMENT))
  return new T(b.buffer,b.byteOffset+(a.byteOffset||0),a.count*size)
 }
 const v=[],indices=[]
 for(const [index,m] of g.meshes.entries()){
  const p=m.primitives[0],{POSITION,NORMAL,TEXCOORD_0,COLOR_0,WEIGHTS_0}=p.attributes
  const pos=accessor(POSITION),n=accessor(NORMAL),uv=accessor(TEXCOORD_0),color=accessor(COLOR_0)
  const delta=accessor(p.targets?.[0].POSITION),weight=accessor(WEIGHTS_0)
  const base=v.length/18
  for(let i=0;i<pos.length/3;i++){
   const k=i*3
   let u=uv?.[i*2]||0,t=uv?.[i*2+1]||0
   if(!native&&index>=4){
    u*=1334;t*=1254
    if(index===6&&i>=468){assert(u>=1254);u-=627;t*=.5}
    else assert(u<=627&&t<=627,'UV outside portrait')
    u/=707;t/=627
   }
   v.push(-pos[k]*.01,pos[k+2]*.01+.035,pos[k+1]*.01+1.551,
    -n[k],n[k+2],n[k+1],u,t,10+index,1,2,weight?weight[i*4+1]:1,
    color?.[k]??1,color?.[k+1]??1,color?.[k+2]??1,
    delta?-delta[k]*.01:0,delta?delta[k+2]*.01:0,delta?delta[k+1]*.01:0)
  }
  for(const i of accessor(p.indices))indices.push(base+i)
 }
 assert(v.every(Number.isFinite))
 const verts=Buffer.from(new Float32Array(v).buffer)
 const headJoints=link(verts,18,human)
 return {maps:g.images.map(i=>image(i.mimeType,block(i.bufferView))),head:packed(verts,Buffer.from(new Uint32Array(indices).buffer),18),headJoints}
}
function build(native){
 const src=path.join(city,'kyoto-soil-r19e'+(native?'-native':''),'京之町高清.html')
 const raw=read(src),hash=sha(raw)
 assert.equal(hash,native?'99eb6f2ea9685bb53c164021f76a44bcc732a4a11504de48668b17d63f0748b5':'39ddbc012b0cddf07972bc38926379ac28c9f30ffc1a684cd995b3765c11904b')
 const headFile=read('../face-01/v5/'+(native?'head.glb':'view02/head-webp.glb'))
 const headPolicy=legacyHead.record(sha(headFile),native)
 const {head:mesh,maps,headJoints}=head(headFile,native)
 if(!native)maps[1]=image('image/webp',read('maps01/portrait.webp'))
 const fabric=native?image('image/png',suit):image('image/webp',read('maps01/fabric.webp'))
 const data={maps:[fabric,...maps],meshes:[packed(cloth.v,cloth.i,12),mesh]}
 let text=legacyHead.markPage(raw.toString('utf8'))
 const change=(a,b)=>{assert.equal(text.split(a).length,2,a);text=text.replace(a,()=>b)}
 const before=(a,b)=>change(a,b+'\n'+a)
 if(lookup==='indexed'){
  const scan=` function room(x,y,margin=0){
   for(const r of shops)if(Math.abs(U(r,x,y))<5.5+margin&&Math.abs(V(r,x,y)-1)<5.6+margin)return r
 }`
  change(scan,source('floors.js')+'\n const {room}=indexedRooms(shops,modules["/astra/navigation.js"].createSpatialGrid,U,V)')
 }
 // Reuse the measured clearance correction only at the tested counter.
 before(' put(item,x-s*(u*c+q*v)',`
 if(market&&set===1&&Math.abs(x-211+5)<5&&Math.abs(260-y+185)<5){
   if([125,98,108].includes(+item)&&q>3.5&&q<4.2)u-=1.71
   if(+item===62)u=2.57
   if(+item===130&&q<4&&q>3)u=3.37
   if(+item===92&&q<3.2)u=-2.34
   if(+item===228&&q<2.2)u=-2.76
 }`)
 const lib='const anim=(()=>{'+source('../../src/animation.js')+'\nreturn {mixPose,createPoseWriter,createLimbIK}})()'
 const solo=source('solo.js').replace('ACTOR_DATA',()=>JSON.stringify(data)).replace('ACTOR_SITE',()=>read('site.json').toString())
 before(' window.review={views,go,move,walking:',[lib,source('columns.js'),source('humanoid.js'),source('expression.js'),source('eyes.js'),source('portrait-fit.js'),source('render.js'),solo].join('\n'))
 before(" setTimeout(()=>$('help').hidden=true,7000)"," if(!paramsK.has('view')&&!paramsK.has('entry'))life.focus()")
 change('  gl.uniform1i(u.personDepth,3)\n  gl.uniformMatrix4fv(u.personVP,false,[0,0,0,0,0,0,0,0,0,0,0,0,8,8,8,1])',
 '  bind(9,tex2,people.shadow.texture);gl.uniform1i(u.personDepth,9)\n  gl.uniformMatrix4fv(u.personVP,false,people.shade)')
 before('   contact(Math.min(.08,dt*.001))','   life.tick(Math.min(.08,dt*.001))')
 before('   const mask=surveyTiles(bed,fr,camera.matrix,level,state,eye,keepCover,solid)','   people.prepare(life,fr,pixels,{conditions,localMatrix,lightMatrix,roof,solid})')
 change('stats.reflectionTriangles=draw(silhouettes,u)[0];gl.disable(gl.SCISSOR_TEST)','stats.reflectionTriangles=draw(silhouettes,u)[0];people.show(mirrored,reflectedEye,water);gl.disable(gl.SCISSOR_TEST)')
 before('   drawSpray(camera.matrix,level,daylight,w)','   people.show(camera.matrix,eye,-500)')
 change('if(hk!==historyKey||hero.moving>.02)','if(hk!==historyKey||hero.moving>.02||stats.people.visible>0)')
 require('../kyoto-life/timers.cjs')(change,before)
 for(let i=0;i<3;i++)text=text.replace(/installBytes=\d+/,'installBytes='+Buffer.byteLength(text))
 for(const m of text.matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(m[1])
 const file=native?'町人原图.html':'四条町人.html'
 write(file,text)
 return {file,hash:sha(text),base:hash,head:headPolicy.sha256,headPolicy,headJoints,joints,embedded:{maps:data.maps.map(m=>m.length),head:mesh.v.length+mesh.i.length,outfit:data.meshes[0].v.length+data.meshes[0].i.length},total:Buffer.byteLength(text),town:raw.length,headInput:headFile.length,clothingInput:suit.length,increment:Buffer.byteLength(text)-raw.length}
}
fs.mkdirSync(out)
const shared=manifest(human)
verify(JSON.parse(read('skeleton.json')))
write('skeleton.json',JSON.stringify(shared,null,2))
const reports=[build(false)]
if(op==='both')reports.push(build(true))
write('inputs.json',JSON.stringify({reports,lookup:lookup||'linear',pieces:cloth.pieces,source:sha(suit),cut:sha(read('cut-m.cjs'))},null,2))
console.log(reports)
