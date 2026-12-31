// Local-only fitting on the actual Shijo stage. No edits to the source library or the crowd pool.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const root=path.resolve(__dirname,'../../ResourceLibrary/reference/studies/kyoto-cast-local')
const [version,geometry,folder]=process.argv.slice(2)
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version),prior=path.join(root,'r90')
assert(!fs.existsSync(out),'Use a fresh revision')
let page=fs.readFileSync(path.join(prior,'京之町.html'),'utf8')
const baseline=sha(page)
assert.equal(baseline,'29e5aeabfe913678cea28e6edc8a6c45fe427d528c702160c9b2050ac6892df4')
const rig=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
const study=JSON.parse(require('node:child_process').execFileSync('python',['-B',path.join(__dirname,'shijo-face-bind.py'),geometry,folder],
 {input:JSON.stringify(rig.names),maxBuffer:64<<20,stdio:['pipe','pipe','inherit']}))
study.occlusion=require('./shijo-occlusion.cjs').bake(study.meshes)
function attach(pool,face){
 if(pool.faces.some(f=>f.model===54))throw Error('Study slot occupied')
 for(const m of face.meshes){
  m.texId+=pool.maps.length
  if(m.detail!=null)m.detail+=pool.normals.length
  pool.meshes.push(m)
 }
 pool.maps.push(...face.maps)
 pool.normals.push(...face.normals)
 pool.occlusion.push(...face.occlusion)
}
const script='('+attach+')(window.shijoPool,'+JSON.stringify(study)+');'
function replace(key,value){
 assert.equal(page.split(key).length,2,key)
 page=page.replace(key,()=>value)
}
replace('<script src="residents.js"></script>','<script src="../r90/residents.js"></script><script src="portrait.js"></script>')
replace("paramsK.get('shot'):'street'","paramsK.get('shot'):'portrait'")
replace('const streetMask=blackCap?', 'const streetMask=model===54?-1:blackCap?')
replace('color+=amb*(.038+1.5*glint);',`
   if(streetMask==-1){
    // The supplied unlit iris has no reflection. Shade the iris under
    // the upper lid and let the cornea catch the actual sky light.
    vec2 eyeUV=uv-.5;
    float r=length(eyeUV);
    float limbus=1.-smoothstep(.22,.28,r);
    float pupil=1.-smoothstep(.071,.102,r);
    float lidShade=smoothstep(-.18,.24,eyeUV.y);
    color*=mix(vec3(.74,.8,.82),vec3(.22,.36,.46),limbus)*(.42+.61*lidShade);
    color*=1.-.84*pupil;
    vec2 cornea=eyeUV-vec2(-.068,-.064);
    float reflection=exp(-dot(cornea,cornea)*960.)+.24*exp(-dot(eyeUV-vec2(.091,-.047),eyeUV-vec2(.091,-.047))*1900.);
    color+=amb*(.011+glint*.45+reflection*1.68)*(.4+.6*openSky);
   }else color+=amb*(.038+1.5*glint);`)
replace('let angle=.26','let angle=-.285')
replace("params.set('hour','10.9')","params.set('hour','10')")
replace('m===4?.53:0','m===4?(a.faceId===54?.275:.53):0')
// Reuse the entire town robe, including folds, lower hem, sash and skinning.
// Reserve negative dye alpha for this local variant only.
replace('...(a.suit[0]===1?(a.streetDye??[1,1,1,0]):a.coat),...a.trousers',`
     ...(a.gear?.[1]==='plum'?[1,1,1,-1]:a.suit[0]===1?(a.streetDye??[1,1,1,0]):a.coat),
     ...(a.gear?.[2]==='plum'?[1,1,1,-1]:a.trousers)`)
replace('if(m.wear)return a.gear[m.wear[0]]===m.wear[1]',`if(m.wear){
  const id=a.gear[m.wear[0]]
  return (id==='plum'?'base1':id)===m.wear[1]
 }`)
replace('c=mix(c,thread*clothDye.rgb,clothDye.a);',`
  if(clothDye.a<0.){
   // Stagger the five-petal motifs in the undeformed cloth coordinates.
   vec3 b=restSurface.xyz;
   vec2 xy=vec2(b.x+.37*b.y,b.z+.19*b.y);
   vec2 lattice=mat2(.966,.259,-.259,.966)*xy/.052;
   lattice.x+=.5*mod(floor(lattice.y),2.);
   float seed=fibreNoise(floor(lattice));
   vec2 stem=fract(lattice)-.5;
   float rad=length(stem);
   float a=atan(stem.y,stem.x)+seed*3.;
   float petals=mod(a+.628319,1.256637)-.628319;
   float aa=clamp(length(fwidth(xy))/.052,.009,.18);
   float falloff=1.-smoothstep(.05,.19,aa);
   float size=.71+.73*seed;
   vec2 bud=rad*vec2(cos(petals),sin(petals))/size;
   float petalDist=length(bud-vec2(.113,0.))-.065;
   float flower=(1.-smoothstep(-aa,aa,petalDist))*(.25+.39*seed);
   float centre=1.-smoothstep(.026,.026+aa,rad/size);
   float stamen=(1.-smoothstep(.002,.002+aa,abs(bud.y)))*(1.-smoothstep(.05,.125,bud.x));
   float ring=1.-smoothstep(.006,.006+aa,abs(rad-.298));
   float lining=1.-smoothstep(.043,.084,c.r-c.b);
   vec3 red=vec3(.475,.079,.114)*(.96+.08*sin(b.z*21.));
   vec3 petalsInk=mix(vec3(.94,.48,.4),vec3(1.,.83,.54),seed);
   vec3 printDye=mix(red,petalsInk,falloff*flower);
   printDye=mix(printDye,vec3(1.,.80,.41),max(centre,.55*stamen)*falloff);
   printDye=mix(printDye,vec3(1.,.927,.81),lining);
   if(b.z<1.086&&b.z>.955&&abs(b.x)<.202)
    printDye=mix(vec3(.23,.136,.119),vec3(.95,.68,.31),.30+(.28*ring+.47*flower)*falloff);
   c=printDye*(.26+.99*thread);
  }else c=mix(c,thread*clothDye.rgb,clothDye.a);`)
replace('const names=sourced?', "add('斜侧',()=>angle=-.39,'orbit')\n const names=sourced?")
replace("const portrait=mode==='portrait'||mode==='talk'",`
   const portrait=mode==='portrait'||mode==='talk'
   const trial=pick.selectedIndex===1&&mode==='portrait'
   const fitWidth=Math.max(1,innerWidth/innerHeight/1.32)`)
replace('a.kind>=4?1.37:1.16',"a.kind>=4?1.37:trial?.87*fitWidth:1.16")
replace('portrait?-.068:-.086',"portrait?trial?-.078/fitWidth:-.068:-.086")
replace('if(input.pool&&(normal?', 'if(input.pool&&index<(normal?images.length-1:input.maps.length-5)&&(normal?')
replace('const result={kind,faceId:model,identity:code,gear,candidates,initialGear:gear.slice()}',`
  const portrait=fixed&&model===1
  if(portrait){
   candidates[0].unshift({code:pool.base[3],label:'拢发'})
   gear[0]=pool.base[3]
   for(const slot of [1,2]){
    candidates[slot].push({code:'plum',label:'绯梅'})
    gear[slot]='plum'
   }
  }
  const result={kind,faceId:portrait?54:model,identity:portrait?'试装':code,gear,candidates,initialGear:gear.slice()}`)
replace('let moodStart=0',`
 mood.selectedIndex=4
 const toggle=document.createElement('button')
 toggle.onclick=()=>{
  const a=actor()
  a.faceId=a.faceId===54?1:54
  a.identity=a.faceId===54?'试装':pool.base[1]
  sync(sim.camera)
 }
 const look=document.createElement('select')
 look.setAttribute('aria-label','试装衣色')
 for(const [label,code] of [['绯梅','plum'],['樱粉','base1'],['浅黄','base3'],['织丰','woven']])look.add(new Option(label,code))
 look.onchange=()=>{
  for(const i of [1,2])shijoWear(actor(),i,look.value)
  look.blur();sync(sim.camera)
 }
 tools.prepend(toggle,look)
 pick.options[1].textContent='成年女 · 试装'
 let moodStart=0`)
replace('  mood.hidden=mode',`
  toggle.hidden=look.hidden=pick.selectedIndex!==1||!fitting()
  toggle.textContent=actor().faceId===54?'看原脸':'看试装'
  look.value=actor().gear[1]
  mood.hidden=mode`)
replace('四条市町人 | Astra','四条市 · 女子试装 | Astra')
fs.mkdirSync(out)
fs.cpSync(path.join(prior,'voice'),path.join(out,'voice'),{recursive:true})
fs.writeFileSync(path.join(out,'portrait.js'),script)
fs.writeFileSync(path.join(out,'京之町.html'),page)
const meta={version,baseline,geometry:sha(fs.readFileSync(geometry)),source:sha(fs.readFileSync(path.join(folder,'Tifa.fbx'))),
 portrait:sha(script),page:sha(page),meshes:study.meshes.map(({sourceMesh,count})=>[sourceMesh,count])}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(meta,null,2))
console.log(meta)
