const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto'),{gzipSync}=require('node:zlib')
const {manifest}=require('./bind.cjs')
const {skinStream}=require('../kyoto-living/skin-pack.cjs')
const rig=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
const {hash:binding}=manifest(rig)
assert.equal(binding,'51a1d7dc143d3bbbd4a904027a32cb6d40071f48932b8f6ee31f882409b063ff')
const root=path.resolve(__dirname,'../../ResourceLibrary/characters/studies/kyoto-cast-local')
const city=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version)
const read=n=>fs.readFileSync(path.resolve(root,n))
const source=n=>fs.readFileSync(path.join(__dirname,n),'utf8').replaceAll('\r','').replaceAll('export function','function').replace(/^import .*$/gm,'')
const sha=b=>createHash('sha256').update(b).digest('hex')
const zip=x=>gzipSync(x).toString('base64')
const input='source/npc_11_14.glb',model=read(input),digest=sha(model)
assert.equal(digest,'573c3a4a247b1efefd966a95aea5f3c1a5680f4cffd53b7cd8c5f78873375f13')
const size=model.readUInt32LE(12),glb=JSON.parse(model.subarray(20,20+size))
const maps=glb.materials.map(m=>{
 const t=glb.textures[m.pbrMetallicRoughness.baseColorTexture.index]
 const img=glb.images[t.source],v=glb.bufferViews[img.bufferView],offset=size+28+(v.byteOffset||0)
 return 'data:'+img.mimeType+';base64,'+model.subarray(offset,offset+v.byteLength).toString('base64')
})
const restJoints=rig.names.map((_,i)=>[0,1,2].map(k=>-rig.bind[i*16+12+k]))
const {parts,jawPivot}=JSON.parse(require('node:child_process').execFileSync('python',['-B',path.join(__dirname,'cast-transfer.py'),path.join(root,input),process.argv[3]||''],{input:JSON.stringify({names:rig.names,restJoints}),maxBuffer:16<<20}))
assert(jawPivot.length===2&&jawPivot.every(Number.isFinite))
let outfit
if(process.argv[3]==='--shokuho'){
 const folder='sho_peasant_outfit_a',file=path.join(root,folder,'parts.json')
 const rows=JSON.parse(fs.readFileSync(file,'utf8'))
 outfit=rows.map(({mat,maps})=>({mat,maps:maps.map(spec=>{
  assert.match(spec.file,/^sho_[a-z0-9_]+\.bin$/)
  const buf=read(path.join(folder,spec.file))
  return {...spec,sha:sha(buf),bytes:buf.toString('base64')}
 })}))
 const layers=JSON.parse(require('node:child_process').execFileSync('python',['-B',path.join(__dirname,'cast-outfit.py'),file],{input:JSON.stringify(rig.names),maxBuffer:4<<20}))
 for(const id of [6,4]){parts.splice(id,1);maps[id]=null}
 parts.push(...layers)
}
const report=[]
const meshes=parts.map(({v,i,joints,weights,part,count})=>{
 const j=Buffer.from(joints,'base64'),w=Buffer.from(weights,'base64')
 const sets=[0,4].map(offset=>{
  const joints=new Uint8Array(count*4),weights=new Float32Array(count*4)
  for(let k=0;k<joints.length;k++){
   const at=(k>>2)*8+offset+(k&3)
   joints[k]=j[at];weights[k]=w.readFloatLE(at*4)
  }
  return {joints,weights}
 })
 const s=skinStream(rig,{hash:binding,jointNames:rig.names,sets},binding)
 const verts=Buffer.from(v,'base64'),indices=Buffer.from(i,'base64')
 assert.equal(verts.length,count*48)
 report.push({part,count,triangles:indices.length/6,width:s.width,over4:s.over4})
 return {part,count,width:s.width,v:zip(verts),i:zip(indices),j:zip(s.joints),w:zip(s.weights)}
})
assert.equal(report.reduce((sum,m)=>sum+m.triangles,0),outfit?52862:64961)
const timing=process.argv[4]==='--cadence'
const crowd=process.argv[4]==='--crowd'
const contacts=crowd||process.argv[4]==='--contacts'
if(crowd)assert(outfit,'Street company needs the Shokuho outfit')
assert(!process.argv[4]||timing||contacts||['--cmu','--walk-only'].includes(process.argv[4]))
function referenceWalk(){
 const take=timing?'02_02':'02_01'
 const track={name:'CMU Graphics Lab '+take,frames:133,hz:120,stride:1.24}
 if(timing){
  const folder=path.resolve(__dirname,'../../ResourceLibrary/animation/jp-sengoku')
  const raw=fs.readFileSync(path.join(folder,'catalog.json'))
  const lock=JSON.parse(fs.readFileSync(path.join(folder,'pedestrians.lock.json')))
  assert.equal(sha(raw),lock.resources.find(x=>x.id.endsWith('/index/pedestrians')).sha256)
  const {fps,nioh1}=JSON.parse(raw)
  const {id,frames}=nioh1.clips.find(x=>x.id==='animation/jp-sengoku/nioh1/walk_f')
  track.frames=track.hz*frames/fps
  assert(Number.isInteger(track.frames))
  track.cadenceOnly={id,frames,fps,catalog:sha(raw)}
  track.stride=1.21*frames/fps
 }
 const cycle=require('node:child_process').execFileSync('python',['-B',path.join(__dirname,'cast-walk.py'),path.join(root,'source/'+take+'.bvh')],{input:JSON.stringify({names:rig.names,rest:Array.from(rig.rest),frames:track.frames,stride:track.stride})})
 assert.equal(cycle.length,track.frames*rig.n*7*4)
 track.hash=sha(cycle)
 return {track,cycle}
}
const library=contacts||!process.argv[4]?require('./town-library.cjs')(rig):null
const {track,cycle}=library?{}:process.argv[4]==='--walk-only'?require('./town-walk.cjs')(rig):referenceWalk()
const data={meshes,maps,outfit,jawPivot,jawAngle:-.105}
if(library){
 data.library=library
 if(crowd)data.crowd=true
 data.props=require('./town-props.cjs')(rig,library.manifest,zip,crowd)
 if(contacts){
  library.contacts=require('./town-contact.cjs').bake(rig,data)
 }else{
 // Fit the skin and export arm adaptations separately from the original keys.
 const anim=require('../../src/animation.js'),writer=anim.createPoseWriter(rig.parents,rig.bind)
 const raw=require('node:zlib').gunzipSync(Buffer.from(library.data,'base64'))
 const pose=rig.rest.slice(),palette=new Float32Array(rig.bind.length),poses={},strike=[],rice=[]
 let offset=0
 for(const c of library.manifest.clips){
  const keys=new Float32Array(raw.buffer,raw.byteOffset+offset,c.frames*pose.length)
  offset+=keys.byteLength
  anim.samplePose(pose,keys,c.frames,.49*(c.frames-1))
  writer.write(palette,0,pose)
  poses[c.name]=Array.from(palette)
  if(c.name==='锻打')for(let f=0;f<c.frames;f++){
   writer.write(palette,0,keys.subarray(f*pose.length,(f+1)*pose.length))
   strike.push(Array.from(palette.slice(16*rig.index.clavicle_r,16*(rig.index.hand_r+1))))
  }
  if(c.name==='称米')for(let f=0;f<c.frames;f++){
   writer.write(palette,0,keys.subarray(f*pose.length,(f+1)*pose.length))
   rice.push(['l','r'].map(s=>Array.from(palette.slice(16*rig.index['clavicle_'+s],16*(rig.index['hand_'+s]+1)))))
  }
 }
 assert.equal(offset,raw.length)
 const mesh=meshes.find(m=>m.part===3)
 const hammer=data.props.find(p=>p.id==='hammer')
 const masu=data.props.find(p=>p.id==='masu')
 const fit=JSON.parse(require('node:child_process').execFileSync('python',['-B',path.join(__dirname,'cast-grips.py')],{
  input:JSON.stringify({mesh,names:rig.names,poses,hammer:hammer.v,masu:masu.v,restJoints,strike,rice}),maxBuffer:16<<20
 }))
 mesh.grips=fit.grips
 hammer.v=fit.hammer
 library.strike=fit.strike
 masu.v=fit.masu
 library.rice=fit.rice
 }
}else data.walk={...track,data:cycle.toString('base64')}
function livingModule(name){
 return source('../kyoto-living/'+name+'.js')
}
function build(native){
 const src=path.join(city,'kyoto-soil-r19e'+(native?'-native':''),'京之町高清.html')
 const raw=read(src),hash=sha(raw)
 assert.equal(hash,native?'99eb6f2ea9685bb53c164021f76a44bcc732a4a11504de48668b17d63f0748b5':'39ddbc012b0cddf07972bc38926379ac28c9f30ffc1a684cd995b3765c11904b')
 let text=raw.toString('utf8')
 const change=(a,b)=>{assert.equal(text.split(a).length,2,a);text=text.replace(a,()=>b)}
 const before=(a,b)=>change(a,b+'\n'+a)
 change('京之町　·　二条新御所 · Astra 实时街景',crowd?'京之町 · 四条市人群 | Astra':outfit?'京之町 · 织丰町人 11/14 | Astra':'京之町 · 蓝衣町人 11/14 | Astra')
 change("if(/^[1-9]$/.test(e.key))go(+e.key-1)","if(e.altKey&&/^[1-9]$/.test(e.key))go(+e.key-1)")
 before(" let solar=params.has('light')?Number(params.get('light')):1", " params.set('clean','');if(!params.has('light'))params.set('light','0')")
 // Reuse the measured clearance correction only at the tested counter.
 before(' put(item,x-s*(u*c+q*v)',`
 if(market&&set===1&&Math.abs(x-211+5)<5&&Math.abs(260-y+185)<5){
   if([125,98,108].includes(+item)&&q>3.5&&q<4.2)u-=1.71
   if(+item===62)u=2.57
   if(+item===130&&q<4&&q>3)u=3.37
   if(+item===92&&q<3.2)u=-2.34
   if(+item===228&&q<2.2)u=-2.76
 }`)
 const lib='const anim=(()=>{'+source('../../src/animation.js')+'\nreturn {mixPose,samplePose,createPoseWriter,createLimbIK,animationGraph,compileAnimationController,compilePoseTransitions}})()'
 const solo=source(crowd?'street.js':'solo.js').replace('near=d<2.1','near=!sim.inspect&&d<2.1').replace('near||stop?', 'near||(stop&&!sim.inspect)?').replace('ACTOR_DATA',()=>JSON.stringify(data)).replace('ACTOR_SITE',()=>read(path.join(city,'kyoto-life-r20/actor-01/site.json')).toString())
 before(' window.review={views,go,move,walking:',[lib,source('humanoid.js').split('function townRig')[0],
  source('expression.js').slice(source('expression.js').indexOf('function expressionController')),
  ...['rig-order','skin-stream'].map(livingModule),
  ...(library?[source('town-player.js').replace('export async function','async function'),source('town-controls.js'),
    require('../kyoto-living/wardrobe.js').wardrobeParasolGLSL.toString()]:
    [livingModule('plant-step'),livingModule('plant-cart'),livingModule('motion'),source('cast-walk.js')]),
  ...(crowd?[livingModule('affine'),source('street-render.js'),source('street-people.js')]:[]),
  source('cast-render.js'),solo,crowd?'':source('cast-views.js')].join('\n'))
 if(track)text=text.replaceAll("'真人步行'",JSON.stringify(track.clip?track.name:timing?'CMU 02_02 · 步频试验':'CMU 02_01'))
 if(crowd){
  before(" setTimeout(()=>$('help').hidden=true,7000)"," life.open()")
 }else if(library){
  change('a.stride=1.24+max(0,a.speed-1.25)*.34','a.stride=1.235')
  change('if(hypot(a.x-eye[0],a.y-eye[1])>3.3||!clear','if(!sim.inspect&&hypot(a.x-eye[0],a.y-eye[1])>3.3||!sim.inspect&&!clear')
 }
 else if(track.stride!==1.24){
  change('a.phase+=dist/a.stride',`a.stride+=(a.streetWalk===false?0:${track.stride-1.24})*max(0,min(1,(2.02-a.speed)/.75))
   a.phase+=dist/a.stride`)
 }
 if(!crowd)before(" setTimeout(()=>$('help').hidden=true,7000)"," if(!life.actor.motion&&!paramsK.has('view')&&!paramsK.has('entry'))life.frame(paramsK.get('shot')||"+(library?"'body'":"'portrait'")+")")
 change('  gl.uniform1i(u.personDepth,3)\n  gl.uniformMatrix4fv(u.personVP,false,[0,0,0,0,0,0,0,0,0,0,0,0,8,8,8,1])',
 '  bind(9,tex2,people.shadow.texture);gl.uniform1i(u.personDepth,9)\n  gl.uniformMatrix4fv(u.personVP,false,people.shade)')
 before('   contact(Math.min(.08,dt*.001))','   life.tick(Math.min(.08,dt*.001));life.updateFrame()')
 before('   const mask=surveyTiles(bed,fr,camera.matrix,level,state,eye,keepCover,solid)','   people.prepare(life,fr,pixels,{conditions,localMatrix,lightMatrix,roof,solid})')
 change('stats.reflectionTriangles=draw(silhouettes,u)[0];gl.disable(gl.SCISSOR_TEST)','stats.reflectionTriangles=draw(silhouettes,u)[0];people.show(mirrored,reflectedEye,water);gl.disable(gl.SCISSOR_TEST)')
 before('   drawSpray(camera.matrix,level,daylight,w)','   people.show(camera.matrix,eye,-500)')
 change('if(hk!==historyKey||hero.moving>.02)','if(hk!==historyKey||hero.moving>.02||stats.people.visible>0)')
 require('../kyoto-life/timers.cjs')(change,before)
 for(let i=0;i<3;i++)text=text.replace(/installBytes=\d+/,'installBytes='+Buffer.byteLength(text))
 for(const m of text.matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(m[1])
 fs.mkdirSync(out)
 fs.writeFileSync(path.join(out,'京之町.html'),text)
 const result={version,input,digest,base:hash,binding,track,library:library?.manifest,outfit:outfit?.map(x=>x.mat),
  ...(crowd?{crowd:{default:36,sizes:[18,36,54],views:['street','shop','high','follow']}}:{}),
  report,bytes:Buffer.byteLength(text),html:sha(text)}
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(result,null,2))
 console.log(result)
}
build(false)
