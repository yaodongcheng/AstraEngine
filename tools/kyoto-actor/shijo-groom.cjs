// Build a local trial, keeping the r106 actor, controls and street intact.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const root=path.resolve(__dirname,'../../ResourceLibrary/reference/studies/kyoto-cast-local')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version),prior=path.join(root,'r106')
assert(!fs.existsSync(out),'Choose a new revision')
let page=fs.readFileSync(path.join(prior,'京之町.html'),'utf8')
const baseline=sha(page)
assert.equal(baseline,'803cd40ae843a7ad524a1a974f23644e66d032d713a29a4679e780f8d098e54f')
const portrait=sha(fs.readFileSync(path.join(root,'r96/portrait.js')))
assert.equal(portrait,'5ff44fc258cd42aee48e48742380217154bd81157963bad70a5c70b8191147f3')
function replace(key,value){
 const i=page.indexOf(key)
 assert(i>=0&&page.indexOf(key,i+1)<0,key)
 page=page.slice(0,i)+value+page.slice(i+key.length)
}
const locks=require('./shijo-locks.cjs')()
const shader=fs.readFileSync(path.join(__dirname,'shijo-groom.glsl'),'utf8')
// Set back the old comb just below the part. Only touch the private
// decoded copy, leaving the original actor and the shared mesh intact.
replace('const mask=finish&&shijoSurfaces.occlusion[index]',`
  if(input.meshes[index]?.donor==='tied'){
   const data=new Float32Array(verts)
   for(let i=0;i<data.length;i+=12){
    const x=(data[i]+.021)/.054,z=(data[i+2]-1.635)/.047
    const s=Math.max(0,1-x*x-z*z)*Math.min(1,Math.max(0,(data[i+1]-.048)/.038))
    data[i+1]-=.009*s*s*(3-2*s)
   }
  }
  const mask=finish&&shijoSurfaces.occlusion[index]`)
// A full rectangular shadow from a translucent tip cuts across the temple.
replace('void main(){if((part==0||part==8)',`in vec4 restSurface;
 void main(){
  if(part==16 && restSurface.w<2.975 && (uv.y>.69 || min(uv.x,1.-uv.x)<.12))discard;
  if((part==0||part==8)`)
replace('const offset=input.maps.length,detail=surfaces.normals.length',`
 const idx=input.meshes.findIndex(m=>m.part===0&&m.model===3),tie=input.meshes[idx]
 if(tie.count!==14182||tie.width!==4)throw Error('Unexpected hair fit')
 input.meshes.push({...tie,donor:'tied'}, {...${JSON.stringify(locks)},texId:tie.texId,model:3,wear:tie.wear,donor:'locks'})
 surfaces.slots.push(surfaces.slots[idx],-1)
 surfaces.occlusion.push(surfaces.occlusion[idx],null)
 const offset=input.maps.length,detail=surfaces.normals.length`)
replace('const streetMask=model===54?', "const streetMask=donor==='tied'?-2:donor==='locks'?-3:model===54?")
replace('function shijoWorn(m,a){',`function shijoWorn(m,a){
 const dressed=window.shijoGroom&&a.faceId===54
 if(m.streetMask<=-2&&!dressed)return false
 if(dressed&&m.part===0&&m.model===3&&m.streetMask===0)return false`)
replace('const motionToggle=document.createElement',`
 window.shijoGroom=paramsK.get('groom')!=='old'
 const hairToggle=document.createElement('button')
 hairToggle.onclick=()=>{window.shijoGroom=!window.shijoGroom;sync(sim.camera);hairToggle.blur()}
 tools.prepend(hairToggle)
 const motionToggle=document.createElement`)
replace("motionToggle.hidden=finishToggle.hidden||mode!=='portrait'",`motionToggle.hidden=finishToggle.hidden||mode!=='portrait'
  hairToggle.hidden=motionToggle.hidden
  hairToggle.textContent=window.shijoGroom?'看原版':'看新版'`)
replace('uniform int streetMask;', 'uniform int streetMask; uniform bool groom;')
replace('gl.uniform1i(u.skinStudy,+window.shijoSkin)', 'gl.uniform1i(u.skinStudy,+window.shijoSkin);gl.uniform1i(u.groom,+window.shijoGroom)')
replace('N=mat3(T)*localNormal;', 'N=mat3(T)*localNormal; if(part==16)propColor=mat3(T)*faceDelta.xyz;')
// The facial atlas includes short painted hairs above the forehead.
// Only project clean forehead pigment under this model's new part.
replace('vec3 c=part==12?propColor:tex.rgb;',`
  if(groom && streetMask==-1 && part==1){
   vec3 p=restSurface.xyz;
   float parting=1.-smoothstep(.023,.037,abs(p.x+.022));
   float forehead=smoothstep(1.581,1.592,p.z)*(1.-smoothstep(1.606,1.62,p.z));
   vec2 donor=vec2(uv.x,.202+.34*(uv.y-.16));
   float hairInk=1.-smoothstep(.66,.78,tex.r);
   tex.rgb=mix(tex.rgb,texture(albedo,donor).rgb,parting*forehead*hairInk*smoothstep(.056,.078,p.y));
  }
  vec3 c=part==12?propColor:tex.rgb;`)
replace('float mu=max(0.,dot(-v,sun));',shader+'\n  float mu=max(0.,dot(-v,sun));')
replace('if(portraitMotion&&uv.x>.83',`
 if(groom){
  float dim=4.*day*(1.-day);
  color+=skinTex*occ*(vec3(.127,.101,.093)*dim*(.17+.83*fillLobe*fillLobe)*openSky);
  float boundary=min(1.58-.75*rest.x,1.631+1.36*rest.x);
  float bangShade=smoothstep(-.016,.004,rest.z-boundary)*frontFace;
  float partContact=1.-smoothstep(.004,.029,abs(rest.x+.022));
  color*=1.-(.34+.23*partContact)*bangShade;
 }
 if(portraitMotion&&uv.x>.83`)
replace('color+=amb*vec3(.078,.031,.012)*limbus*shadeLid;',`
 color+=amb*vec3(.078,.031,.012)*limbus*shadeLid;
 if(groom){
  float skyGlint=pow(max(dot(reflect(-v,n),normalize(v+vec3(-.34,.13,.51))),0.),235.);
  float ring=exp(-abs(length(uv-.5)-.176)*33.)*shadeLid*limbus;
  color+=amb*(vec3(.19,.079,.027)*ring+vec3(.88,.942,1.)*1.52*skyGlint);
  color+=vec3(.58,.60,.62)*exp(-dot(spark,spark)*2100.)*mix(.26,1.,weather.x)*openSky;
 }`)
fs.mkdirSync(out)
fs.cpSync(path.join(prior,'voice'),path.join(out,'voice'),{recursive:true})
fs.writeFileSync(path.join(out,'京之町.html'),page)
const manifest={version,baseline,portrait,vertices:locks.count,locks:sha(JSON.stringify(locks)),shader:sha(shader),page:sha(page)}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2))
console.log(manifest)
