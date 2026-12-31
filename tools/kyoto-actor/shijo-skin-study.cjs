// Opt-in material study on the exact r96 fitting and its original crowd.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const root=path.resolve(__dirname,'../../ResourceLibrary/reference/studies/kyoto-cast-local')
const [version,folder]=process.argv.slice(2)
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version),prior=path.join(root,'r96')
assert(!fs.existsSync(out),'Choose a fresh revision')
let page=fs.readFileSync(path.join(prior,'京之町.html'),'utf8')
const baseline=sha(page)
assert.equal(baseline,'feaef5874f9786deed658432db03d6ef588722d50a4aae66187e1583ede9fd3a')
const portrait=sha(fs.readFileSync(path.join(prior,'portrait.js')))
assert.equal(portrait,'5ff44fc258cd42aee48e48742380217154bd81157963bad70a5c70b8191147f3')
const rough=fs.readFileSync(path.join(folder,'Tifa_Head_roughness_map.png'))
const shading=fs.readFileSync(path.join(__dirname,'shijo-skin.glsl'),'utf8')
function replace(key,value){
 const i=page.indexOf(key)
 assert(i>=0&&page.indexOf(key,i+1)<0,key)
 page=page.slice(0,i)+value+page.slice(i+key.length)
}
replace('src="portrait.js"','src="../r96/portrait.js"')
replace('uniform int streetMask;', `uniform int streetMask; uniform bool skinStudy;
 vec3 pigment(vec2 coords){
  float lod=max(3.1,log2(max(1.,length(fwidth(coords))*2048.)));
  return textureLod(albedo,coords,lod).rgb;
 }`)
// The face is a closed surface at the jaw. Flipping smooth normals at a
// grazing angle lights a thin strip of chin as if it were facing skyward.
replace('if(dot(n,v)<0.)n=-n;', 'if(dot(n,v)<0.&&!(skinStudy&&streetMask==-1&&part==1))n=-n;')
replace("const fitWidth=Math.max(1,innerWidth/innerHeight/1.32)",`
   const fitWidth=Math.max(1,innerWidth/innerHeight/1.32)*(closeSkin&&trial?.727:1)`)
replace("portrait?trial?-.078/fitWidth", "portrait?trial?(closeSkin?-.052:-.078)/fitWidth")
replace('  float mu=max(0.,dot(-v,sun));\n  float fog=',shading+'\n  float mu=max(0.,dot(-v,sun));\n  float fog=')
replace('const textures=[]\n for(let i=0;i<images.length;',`
 const skinRough=await loadMap('data:image/png;base64,${rough.toString('base64')}',images.length)
 const textures=[]
 for(let i=0;i<images.length;`)
replace('gl.uniform1i(u.detailNormal,11)','gl.uniform1i(u.detailNormal,11);gl.uniform1i(u.skinStudy,+window.shijoSkin)')
replace('bind(8,gl.TEXTURE_2D,fabric[part-9]?.[2]||textures[1])',
 "bind(8,gl.TEXTURE_2D,mesh.streetMask===-1&&part===1?skinRough:fabric[part-9]?.[2]||textures[1])")
replace('tools.prepend(toggle,look)',`
 window.shijoSkin=paramsK.get('skin')!=='old'
 const finishToggle=document.createElement('button')
 finishToggle.onclick=()=>{window.shijoSkin=!window.shijoSkin;sync(sim.camera);finishToggle.blur()}
 let closeSkin=false
 const closeButton=document.createElement('button')
 closeButton.onclick=()=>{closeSkin=!closeSkin;sync(sim.camera);closeButton.blur()}
 const sunset=document.createElement('select')
 sunset.setAttribute('aria-label','试装光照')
 const timeField=document.getElementById('hour')
 const initialSun=Number(paramsK.get('light')??0)
 for(const [title,minutes] of [['日光 · 10:00',600],['晨光 · 06:48',408],['暮色 · 17:51',1071],['自定','']]){
  const option=new Option(title,minutes)
  option.disabled=minutes===''
  sunset.add(option)
 }
 sunset.onchange=()=>{
  const value=sunset.value
  timeField.value=value
  timeField.dispatchEvent(new Event('input'))
  // Manual time scrubbing clears the fixed r96 solar direction. Restore
  // it explicitly so the same 10:00 fitting light is repeatable.
  if(value==='600')window.dispatchEvent(new CustomEvent('solar',{detail:initialSun}))
  sunset.value=value;sunset.blur()
 }
 if(timeField.value!=='600')sunset.value=''
 timeField.addEventListener('input',()=>sunset.value='')
 document.getElementById('flow').addEventListener('change',()=>sunset.value='')
 tools.prepend(finishToggle,closeButton,sunset,toggle,look)`)
replace('toggle.textContent=actor().faceId===54?',`
  finishToggle.hidden=toggle.hidden||actor().faceId!==54
  closeButton.hidden=toggle.hidden||mode!=='portrait'
  sunset.hidden=closeButton.hidden
  closeButton.textContent=closeSkin?'退回近景':'细看'
  finishToggle.textContent=window.shijoSkin?'看旧肤质':'看新肤质'
  toggle.textContent=actor().faceId===54?`)
replace('四条市 · 女子试装 | Astra','四条市 · 女子肤质试装 | Astra')
fs.mkdirSync(out)
fs.cpSync(path.join(prior,'voice'),path.join(out,'voice'),{recursive:true})
fs.writeFileSync(path.join(out,'京之町.html'),page)
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({version,baseline,portrait,roughness:sha(rough),shader:sha(shading),page:sha(page)},null,2))
console.log(version,sha(page))
