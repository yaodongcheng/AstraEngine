// Extend the real R19e document in memory. No writes to source studies or releases.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const legacyHead=require('../kyoto-actor/legacy-head.cjs')
const [folder,label,op]=legacyHead.regressionArgs(process.argv.slice(2))
assert(/^[a-z0-9-]+$/.test(label))
const root=path.resolve(folder),town=path.dirname(root),prev=path.join(town,'kyoto-life-r20')
const out=path.join(root,label),n=path.join(prev,'actor-01/n')
const hash=b=>createHash('sha256').update(b).digest('hex')
const read=f=>fs.readFileSync(f,'utf8')
const modules={},pending=[]
function source(f){
 const str=read(path.resolve(__dirname,f)).replaceAll('\r','')
 const digest=hash(str)
 if(Object.hasOwn(modules,f))assert.equal(modules[f],digest,'Changed while building the pair: '+f)
 modules[f]=digest
 return str.replaceAll('export function','function').replace("import {humanoid} from '../kyoto-actor/humanoid.js'","")
}
const write=(file,data)=>fs.writeFileSync(path.join(out,file),data,{flag:'wx'})
const csv=JSON.parse(read(path.join(n,'inputs.json')))
const binding=require('../kyoto-actor/bind.cjs')
const archived=JSON.parse(read(path.join(n,'skeleton.json')))
binding.verify(archived)
const ordered=require('./rig-order.js').cityRigOrder(require('../kyoto-actor/humanoid.js').humanoid()).human
const rig={order:'UE4',reference:'Astra-N',source:archived.hash,hash:binding.manifest(ordered).hash}
const profiles=['profiles.json','faces/profiles.json'].flatMap(f=>JSON.parse(read(path.join(root,f))))
assert(profiles.length===8&&profiles.every(x=>x.length===468))
const reports=[]
const walk=op==='town-walk'?require('../kyoto-actor/town-walk.cjs')(ordered):null
const library=op==='town-library'?require('../kyoto-actor/town-library.cjs')(ordered):null
function build(native){
 const ref=csv.reports[+native]
 const headPolicy=legacyHead.record(ref.head,native)
 const previous=read(path.join(n,ref.file))
 assert.equal(hash(previous),ref.hash)
 // Decode only the payload, never execute an archived page at build time.
 const tag='const people=await actorRenderer('
 const offset=previous.indexOf(tag)+tag.length
 const payload=JSON.parse(previous.slice(offset,previous.indexOf(',anim)',offset)))
 const file=path.join(town,'kyoto-soil-r19e'+(native?'-native':''),'京之町高清.html')
 let text=read(file)
 assert.equal(hash(text),ref.base)
 text=text.replaceAll('京之町　·　二条新御所','京之町　·　市井百景')
 text=legacyHead.markPage(text)
 const atlas=fs.readFileSync(path.join(prev,native?'atlas.png':'atlas-81.webp'))
 const extra=fs.readFileSync(path.join(root,'faces',native?'atlas.png':'atlas-81.webp'))
 for(const map of [atlas,extra])payload.maps.push('data:image/'+(native?'png':'webp')+';base64,'+map.toString('base64'))
 payload.profiles=profiles
 payload.pieces=csv.pieces
 payload.native=native
 if(walk)payload.walk={...walk.track,data:walk.cycle.toString('base64')}
 if(library)payload.library=library
 const change=(a,b)=>{assert.equal(text.split(a).length,2,a);text=text.replace(a,()=>b)}
 const before=(a,b)=>change(a,b+'\n'+a)
 // Keep every sky consumer on the same interpolated sample, including NPCs,
 // precipitation, reflections and the existing melt / wetness calculation.
 before('function climate(params){',source('sky-blend.js'))
 before(" const labels=['阴','晴','雨','雪'],keys=['cloud','sun','rain','snow']"," const easing=params.has('front')&&skyBlend()")
 change('const rain=s.mode===2?s.rain:0,warm=Math.max(0,s.temp)','const rain=s.rainRate??(s.mode===2?s.rain:0),warm=Math.max(0,s.temp)')
 const sample='return {...q,fall:Math.round(q.fall*intensity),haze:q.haze*(.68+.32*intensity)}'
 change('get rain(){return s.mode===2?s.rain:0},\n  get preset(){',`get rain(){return easing?.current?.rain??(s.mode===2?s.rain:0)},
  get preset(){return easing?.current??this.targetWeather},
  get targetWeather(){`)
 change(sample,`const p={...q,fall:Math.round(q.fall*intensity),haze:q.haze*(.68+.32*intensity)}
   if(easing)Object.assign(p,{mode:s.mode,rain:s.mode===2?s.rain:0,fog:p.haze*(s.mode===1?.65:s.mode===2?1.05:.82)})
   return p`)
 change('fog:q.haze*(s.mode===1?.65:s.mode===2?1.05:.82)','fog:q.fog??q.haze*(s.mode===1?.65:s.mode===2?1.05:.82)')
 before("   evolve(s,dt*+$('speed').value)",`   if(easing){
    easing.update(this.targetWeather,dt,sequence>=0);s.rainRate=easing.current.rain
   }`)
 const parameters='const paramsK=new URLSearchParams(location.search)'
 change(parameters,parameters+`
 if(paramsK.has('quarter')){
  for(const flag of ['market','lap','damp','splash','shift','focusPose','aisles'])paramsK.set(flag,'')
 }
 if(paramsK.has('market')){
  for(const flag of ['streets','parasols','textiles','headRanges','flushGPU'])paramsK.set(flag,'')
 }
 if(paramsK.has('streets')){
  for(const flag of ['living','yoke','deskLens','locks','complexion','stride','showers'])paramsK.set(flag,'')
 }
 if(paramsK.has('living')){
  for(const flag of ['sliding','craftRows','distinct','rites','wisps'])paramsK.set(flag,'')
 }`)
 before('function page(data,extraIndices=null,models){',source('batch.js'))
 before('  const pool=new Set(),lookup=new Uint32Array(nv)',`  const pack=paramsK.has('weld'),verify=paramsK.has('auditWeld'),catalog=stats.cityBuffers={before:0,after:0,checked:0,parts:0,kinds:0}
  const asFloat=new Float32Array(v.buffer,v.byteOffset,v.length)
  for(let i=8;i<asFloat.length;i+=9){
   const tag=asFloat[i]
   const kind=Math.trunc(tag/1024)
   if(!Number.isFinite(kind)||Math.abs(tag)>=2147483647)catalog.kinds|=320
   else catalog.kinds|=kind>=0&&kind<31?1<<kind:1<<30
  }`)
 change(`   r.type=out.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT
   r.v=a;r.e=out
   host+=a.byteLength+out.byteLength`,`   const packed=pack?weldExact(a,out):{v:a,e:out}
   if(verify)catalog.checked+=auditTriangles(a,out,packed)
   r.v=packed.v;r.e=packed.e
   r.type=r.e.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT
   host+=r.v.byteLength+r.e.byteLength
   catalog.parts++;catalog.before+=a.byteLength+out.byteLength;catalog.after=host`)
 change('const pass=program(source.vertex,source.fragment),cast=program(source.vertex,source.depth)',`const specialize=paramsK.has('buildingShader')&&!(stats.cityBuffers.kinds&320)
 stats.cityBuffers.specialize=specialize
 const houseVertex=specialize?source.vertex.replace('if(soil){','if(false){').replace('track=soil?material:0.;','track=0.;'):source.vertex
 const houseFragment=specialize?source.fragment.replaceAll('kind==6','false').replaceAll('kind==8','false'):source.fragment
 const pass=program(houseVertex,houseFragment),cast=program(houseVertex,source.depth)`)
 require('./surface-pack.cjs')(change,before,source)
 source('surface-pack.cjs')
 const roomScan=` function room(x,y,margin=0){
   for(const r of shops)if(Math.abs(U(r,x,y))<5.5+margin&&Math.abs(V(r,x,y)-1)<5.6+margin)return r
 }`
 change(roomScan,source('../kyoto-actor/floors.js')+'\n'+roomScan.replace('function room','function linearRoom')+
  '\n const room=paramsK.has("linear")?linearRoom:indexedRooms(shops,modules["/astra/navigation.js"].createSpatialGrid,U,V).room')
 change('const data=pages.get(i+j*4096)?.grit.traces,k=', 'const data=life.wheels.composite(i+j*4096,pages.get(i+j*4096)?.grit.traces),k=')
 before('const collisionKy=new Map()','const shopSites=[],streetLights=[]\n'+source('shops.js'))
 before(' marketModels(make,w);marginModels(make,w);',' storeCraft(make,w)')
 before(" local('placard'+type,",` shopSites.push({x:x-211,y:260-y,c,v,s,n,type,set,floorZ:base+.49*s-.045,lamp:fitStore(n,type,set,x,y,a,s,base,put)})`)
 // Counters and display racks were decorative in R19e. Keep their exact transformed footprints.
 before(' for(let u of [-4.65,4.65])blockKy',` if(market)blockKy(x+(c*1.42-v*4.51)*s,y+(v*1.42+c*4.51)*s,a,1.46*s,.38*s)`)
 before(' put(item,x-s*(u*c+q*v)',`
 if(item==='lantern'||+item===54){
   streetLights.push([x-s*(u*c+q*v)-211,260-y-s*(q*c-u*v),base+h*s-.045-.316*s*f,-v,-c,s*f])
 }
 // Preserve all R19e objects. Move only the obstructing assemblies, including objects sitting on them.
 if(market&&set===1){
   if([125,98,108].includes(+item)&&q>3.5&&q<4.2)u-=1.71
   if(+item===62){u=2.57;if(n==='米铺'){q=-.62;u=3.13}}
   if(+item===130&&q<4&&q>3)u=3.37
   if(+item===92&&q<3.2)u=-2.34
   if(+item===228&&q<2.2)u=-2.76
 }
 if(market&&set===8&&+item===79)u+=.41
 // Keep both the hanging curtain and the kimono rack intact. Clear the
 // handover side of the counter, including the customer's shoulder height.
 if(market&&set===28&&+item===79&&['绢铺','大商家','纸扇铺'].includes(n)){
   u=-2.46;q=-.75
 }
 if(market&&set===56&&q>6&&q<7){
   if([125,'bowl','leaves','fruit'].includes(item)||+item===125)u-=1.28
   if(+item===80)q+=.49
 }
 if(market&&!(+item===62&&h>3)&&[125,130,228,80,92,79,60,62].includes(+item)){
   const [w,d]=({125:[1.77,.92],130:[1,1],228:[1,2],80:[.78,.9],92:[.88,.9],79:[2.74,.68],60:[2.74,.68],62:[1.78,.44]})[item]
   blockKy(x-s*(u*c+q*v),y+s*(q*c-u*v),a-b,w*s*f,d*s*f)
 }`)
 before(' if(isShop)key=plan.fronts[set][1][0]',` if(isShop&&!market&&['铁匠铺','南路马店'].includes(n))shopSites.push({x:x-211,y:260-y,c,v,s,n,type:null,set,floorZ:base+.49*s-.045,lamp:fitStore(n,null,set,x,y,a,s,base,put)})`)
 const lib='const anim=(()=>{'+source('../../src/animation.js')+'\nreturn {animationLOD,animationGraph,compileAnimationController,compilePoseTransitions,mixPose,samplePose,createPoseWriter,createLimbIK}})()'
 const skin=source('../kyoto-actor/render.js')
 const light=skin.slice(skin.indexOf('in vec3 P,N,dyed;'),skin.indexOf('`),depth=program'))
 assert(light.endsWith(' }'))
 const original=require('./complexion.cjs')(require('./material.cjs')(light))
 const cloth=require('./wardrobe-material.cjs')(original,2)
 const draw=source('rig-order.js')+'\n'+source('affine.js')+'\n'+source('render.js').replace('`/* LIGHT */`',()=>'(paramsK.has("plainCloth")?'+JSON.stringify(original)+':'+JSON.stringify(cloth)+')')
 change('if(air||free(a,eye[1]))eye[0]',`if(!air&&life.shoulder){
      const next=life.shoulder(eye,a,b,life.near,ground,free,(x,y)=>shutterClear(life.shutters,x,y))
      if(next){eye[0]=clamp(next[0],-3449,1747);eye[1]=clamp(next[1],-2118,2278);continue}
     }
     if(air||free(a,eye[1])&&shutterClear(life.shutters,a,eye[1]))eye[0]`)
 change('if(air||free(eye[0],b))eye[1]','if(air||free(eye[0],b)&&shutterClear(life.shutters,eye[0],b))eye[1]')
 change('if(!free(eye[0]+dx*k,eye[1]+dy*k)){tour=false;', 'if(!free(eye[0]+dx*k,eye[1]+dy*k)||!shutterClear(life.shutters,eye[0]+dx*k,eye[1]+dy*k)){tour=false;')
 for(const key of ['material','wardrobe-material','complexion','incident','district-wake','build'])source(key+'.cjs')
 const cart=source('../kyoto-life/tailor.js')
 const utility=cart.slice(0,cart.indexOf('return {v:new Float32Array(V),i:new Uint16Array(I)}'))+'return {v:new Float32Array(V),i:new Uint16Array(I)}\n }\n}'
 const incident=require('./incident.cjs')(f=>source(path.join(town,'kyoto-elements',f)),source,change,before)
 change('uniform vec4 localEmber;','uniform vec4 localEmber,oilLamp,nightLamp;uniform mat4 streetFire,streetFace,walkLight;')
 before(' if(localEmber.w>0.){',` if(walkLight[0].w>0.){
  for(int j=0;j<4;j++){
   vec4 l=walkLight[j];
   if(l.w<=0.)break;
   vec3 d=world-l.xyz;
   float r=dot(d,d);
   rgb+=vec3(1.,.52,.168)*l.w*(vec3(.048)+rgb*1.5)*4.6*(1.-smoothstep(4.,22.,r))/(1.13+r);
  }
 }`)
 before(' if(localEmber.w>0.){',` if(streetFire[0].w>0.){
  for(int j=0;j<4;j++){
   vec4 l=streetFire[j];
   if(l.w<=0.)break;
   vec3 d=world-l.xyz;
   float r=dot(d,d);
   if(r>=47.)continue;
   float spill=smoothstep(-2.3,-.35,dot(streetFace[j].xy,d.xy));
   float paper=(1.-smoothstep(.18,.228,length(d.xy)/streetFace[j].z))*(1.-smoothstep(.187,.234,abs(d.z)/streetFace[j].z));
   rgb+=vec3(1.,.41,.118)*l.w*spill*((vec3(.051)+rgb*2.2)*5.9*(1.-smoothstep(16.,47.,r))/(1.55+r)+paper*1.56);
  }
 }`)
 before(' if(localEmber.w>0.){',` if(oilLamp.w>0.){
   vec3 d=world-oilLamp.xyz;
   float s=dot(d,d);
   float paper=(1.-smoothstep(.158,.215,length(d.xy)))*(1.-smoothstep(.193,.24,abs(d.z)));
   rgb+=oilLamp.w*vec3(1.,.57,.22)*((vec3(.068)+rgb*1.4)*3.3*(1.-smoothstep(5.,20.,s))/(s+1.12)+1.24*paper);
 }`)
 before(' if(localEmber.w>0.){',` if(nightLamp.w>0.){
   vec3 d=world-nightLamp.xyz;
   float r=dot(d,d);
   float paper=(1.-smoothstep(.135,.19,length(d.xy)))*(1.-smoothstep(.167,.22,abs(d.z)));
   float irradiance=(1.-smoothstep(7.5,19.,r))/(1.15+r);
   rgb+=vec3(1.,.59,.25)*nightLamp.w*((vec3(.085)+rgb*2.3)*irradiance*5.7+1.65*paper);
 }`)
 before('  if(u.localEmber)gl.uniform4fv(u.localEmber,life.ember)','  if(u.oilLamp)gl.uniform4fv(u.oilLamp,life.lamp);if(u.nightLamp)gl.uniform4fv(u.nightLamp,life.nightLamp)')
 before('  if(u.localEmber)gl.uniform4fv(u.localEmber,life.ember)','  if(u.streetFire){gl.uniformMatrix4fv(u.streetFire,false,life.streetFire);gl.uniformMatrix4fv(u.streetFace,false,life.streetFace)}')
 before('  if(u.localEmber)gl.uniform4fv(u.localEmber,life.ember)','  if(u.walkLight&&life.walkLight)gl.uniformMatrix4fv(u.walkLight,false,life.walkLight)')
 before('   waves(dt*.001,weather.rain*+(state.water>.001),wake)','   life.lamplight()')
 const sequence=[lib,...['columns','humanoid','expression','eyes','portrait-fit'].map(f=>source('../kyoto-actor/'+f+'.js')),utility,source('waybill.js'),
  source('levels.js'),source('head-ranges.js'),source('underdress.js'),source('textiles.js'),source('weathering.js'),source('drapery.js'),source('plant-step.js'),source('plant-cart.js'),source('motion.js').replace(/^import \{plant(?:Step|Cart)\} from '\.\/plant-(?:step|cart)\.js'$/gm,''),source('wares.js'),source('wardrobe.js'),source('collar.js'),source('shutters.js'),source('prayer-follow.js'),source('desk-lens.js').replace(/^import .*$/m,()=>`const createMeshQuery=(()=>{${source('../../src/mesh-query.js')};return createMeshQuery})()`),source('shift-lens.js'),source('sole-occlusion.js'),draw,source('district.js'),source('follow.js'),source('pair-follow.js'),source('inside-follow.js'),source('wander.js'),source('bundle-follow.js'),source('trunk-camera.js'),source('passage.js'),source('walk.js'),source('fitting.js'),source('tracks.js'),incident,
  source('errand-book.js'),source('counter.js'),source('expression-life.js'),source('visitors.js'),source('register.js'),source('metrics.js'),source('passers.js'),source('berth.js'),source('street.js').replace('ACTOR_DATA',()=>JSON.stringify(payload))]
 if(walk)sequence.unshift(source('../kyoto-actor/cast-walk.js'))
 if(library)sequence.unshift(source('../kyoto-actor/town-player.js').replace('export async function','async function'))
 before(' window.review={views,go,move,walking:',sequence.join('\n'))
 require('./district-wake.cjs')(change,before)
 before(" setTimeout(()=>$('help').hidden=true,7000)"," launchReview()")
 before('   if(dt>0){timings.push([dt,tri,full,missing,stats.resident,stats.waiting,nearFallback]);if(timings.length>2400)timings.shift()}','   if(life.monitor?.active)life.monitor.update(dt)')
 change('  gl.uniform1i(u.personDepth,3)\n  gl.uniformMatrix4fv(u.personVP,false,[0,0,0,0,0,0,0,0,0,0,0,0,8,8,8,1])',`  bind(9,tex2,people.shadow.texture);gl.uniform1i(u.personDepth,9)
  gl.uniformMatrix4fv(u.personVP,false,people.shade)`)
 before('   contact(Math.min(.08,dt*.001))',`   const elapsed=Math.min(.08,dt*.001)
   if(life.fitting){life.fitting.tick(elapsed);if(paramsK.has('damp'))dampen(life.fitting.actor,elapsed,weather.rain>.15)}
   else{life.tick(elapsed,eye,weather.s.minutes/60,weather.rain>.15);lifeUI(elapsed)}`)
 before('   for(const c of clusters)if(visible(mf,c))for(const obj of c.items){',`   people.prepare(life,fr,pixels,{conditions,localMatrix,lightMatrix,roof,solid,mask,mf,mirrored})
   life.incident.work(eye)`)
 change('stats.reflectionTriangles=draw(silhouettes,u)[0];gl.disable(gl.SCISSOR_TEST)','stats.reflectionTriangles=draw(silhouettes,u)[0];people.show(mirrored,reflectedEye,water);gl.disable(gl.SCISSOR_TEST)')
 change('   target.aa?.resolve(target.fb)','   target.aa?.resolve(target.fb)\n   people.soles?.draw(target,camera.matrix)')
 before('   drawSpray(camera.matrix,level,daylight,w)','   life.fitting?.jointsOverlay(camera.matrix);people.show(camera.matrix,eye,-500)')
 change('if(hk!==historyKey||hero.moving>.02)','if(hk!==historyKey||hero.moving>.02||stats.people.visible>0)')
 require('../kyoto-life/timers.cjs')(change,(a,b)=>before(a.startsWith('const mask=surveyTiles')?'for(const c of clusters)if(visible(mf,c))for(const obj of c.items){':a,b))
 before('gl.disable(gl.SCISSOR_TEST)\n   if(state.water>.01)void 0','life.incident.draw(mirrored,reflectedEye,viewYaw,pitch,true);')
 before('drawSpray(camera.matrix,level,daylight,w)','life.incident.draw(camera.matrix,eye,viewYaw,pitch)')

 // A query result may arrive late or several at once. Count completed queries only once.
 before('p.gpuMs=values.reduce','stats.gpuSerial=(stats.gpuSerial||0)+1;(stats.gpuResults??=[]).push([stats.gpuSerial,values.reduce((a,b)=>a+b,0)]);if(stats.gpuResults.length>128)stats.gpuResults.shift();')
 require('./timing.cjs')(change,before)
 source('timing.cjs')
 // Reproject the existing wall occluders from below the water plane.
 // Do not share prepared ranges between the main and mirrored cameras.
 before(' const solid=makeKeepCover()',` const below=paramsK.has("below")?makeKeepCover():null
 const countShapes=paramsK.has("shapeCost")`)
 change('function draw(list,u,occlude=false){',`function draw(list,u,occlude=false,solidTest=solid,budget=null){`)
 change('hidden=solid.blocked(x+s*','hidden=solidTest.blocked(x+s*')
 change('}else hidden=solid.blocked(a[0]', '}else hidden=solidTest.blocked(a[0]')
 before('    const offset=n++*8',`    if(budget){
     const key=obj.k+" / "+range[1]/3
     const v=budget[key]??={n:0,tris:0,near:Infinity,far:0}
     const d=hypot(obj.center[0]-eye[0],obj.center[1]-eye[1])
     v.n++;v.tris+=range[1]/3;v.near=min(v.near,d);v.far=max(v.far,d)
    }`)
 before('   stats.reflectionTriangles=draw(silhouettes,u)[0]',`   if(countShapes)stats.shapeCost={wet:{},main:{}}
   if(below)below.collect(silhouettes,reflectedEye,viewYaw)`)
 change('draw(silhouettes,u)[0]','draw(silhouettes,u,!!below,below,stats.shapeCost?.wet)[0]')
 change('draw(list,u,true)','draw(list,u,true,solid,stats.shapeCost?.main)')
 before(' const solid=makeKeepCover()',source('reach.js')+'\n const reachable=paramsK.has("linearView")?()=>clusters:cityReach(clusters,reachLimit)')
 change('   for(const c of clusters){\n    if(!visible(fr,c))continue',`   const sightRows=reachable(eye)
   stats.clusters=clusters.length;stats.candidates=sightRows.length
   for(const c of sightRows){
    if(!visible(fr,c))continue`)
 change('for(const c of clusters)if(visible(mf,c))for(const obj of c.items){','for(const c of sightRows)if(visible(mf,c))for(const obj of c.items){')
 before('function surveyTiles(bed,fr,m,level,state,eye,cover,solid){',source('wet-projection.js')+'\nconst wetExperiment=paramsK.has("clipWet")')
 change('if(w<.02){left=bottom=0;right=top=1;return}',`if(w<.02){
    if(wetExperiment&&v===m&&eye[2]>.45){
     ;[left,right,bottom,top]=frontPatch(v,a,b,c,d,e,f)
    }else{left=bottom=0;right=top=1}
    return
   }`)
 // Include the full ripple displacement, tangent shift and filtering margin.
 change('let l=max(0,left-.026),h=min(1,right+.026),u=max(0,bottom-.056),v=min(1,top+.056)',`const padX=wetExperiment?.037:.026,padY=wetExperiment?.066:.056
   let l=max(0,left-padX),h=min(1,right+padX),u=max(0,bottom-padY),v=min(1,top+padY)`)
 require('./bolt.cjs').inject(change,before,source)
 for(let i=0;i<3;i++)text=text.replace(/installBytes=\d+/,'installBytes='+Buffer.byteLength(text))
 for(const m of text.matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(m[1])
 const name=native?'原图全模.html':'京之町.html'
 pending.push([name,text])
 reports.push({name,sha:hash(text),bytes:Buffer.byteLength(text),base:ref.base,baseBytes:ref.town,actor:ref.hash,atlas:hash(atlas),atlasBytes:atlas.length,maps:payload.maps.map(m=>m.length),parts:payload.meshes.map(m=>m.i.length+m.v.length),inputs:{clothing:ref.clothingInput,head:ref.headInput}})
 Object.assign(reports.at(-1),{headPolicy,extra:hash(extra),extraBytes:extra.length,profiles:hash(JSON.stringify(profiles))})
}
build(false)
if(op==='both')build(true)
fs.mkdirSync(out)
for(const [file,data] of pending)write(file,data)
write('sources.json',JSON.stringify({reports,modules,rig,walk:walk?.track,library:library?.manifest},null,2))
console.log(label,reports.map(({name,sha,bytes})=>({name,sha,bytes})),Object.keys(modules))
