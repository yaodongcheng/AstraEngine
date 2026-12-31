// Pinned local portrait study. No other residents are assigned these locks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const root=path.resolve(__dirname,'../../ResourceLibrary/reference/studies/kyoto-cast-local')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version),prior=path.join(root,'r113')
assert(!fs.existsSync(out),'Choose a new revision')
let page=fs.readFileSync(path.join(prior,'京之町.html'),'utf8')
const baseline=sha(page)
assert.equal(baseline,'7fd5ecbeac541def24c1bd646cf82732f91f4ca19674e16a1d920d9593aaf0a8')
const portrait=sha(fs.readFileSync(path.join(root,'r96/portrait.js')))
assert.equal(portrait,'5ff44fc258cd42aee48e48742380217154bd81157963bad70a5c70b8191147f3')
function one(key){
 const i=page.indexOf(key)
 assert(i>=0&&page.indexOf(key,i+1)<0,key)
 return i
}
function replace(key,value){
 const i=one(key)
 page=page.slice(0,i)+value+page.slice(i+key.length)
}
function wrap(start,stop,fn){
 const i=one(start),j=one(stop)
 assert(j>i)
 page=page.slice(0,i)+fn(page.slice(i,j))+page.slice(j)
}
const read=name=>fs.readFileSync(path.join(__dirname,'shijo-'+name+'.glsl'),'utf8')
const optics=read('optics'),diffusion=read('diffusion')
const locks=require('./shijo-locks.cjs')(require('./shijo-comb.cjs'))
const contour=require('./shijo-contour.cjs')
// Keep the old tie as an underlayer, including its original silhouette
// behind the neck. Pull intersecting crown cards below the new guides.
replace('data[i+1]-=.009*s*s*(3-2*s)',`
    const crown=Math.max(0,Math.min(1,(data[i+2]-1.55)/.064))
    const front=Math.max(0,Math.min(1,(data[i+1]+.072)/.076))
    const inset=crown*front
    data[i]*=1-.105*inset
    data[i+2]-=.011*inset
    data[i+1]-=.009*s*s*(3-2*s)+.006*inset`)
replace('const [verts,indices,joints,weights,fields,fit]=','let [verts,indices,joints,weights,fields,fit]=')
replace('const cavity=mask?await decode(mask):null',`
  let cavity=mask?await decode(mask):null
  if(part===1&&model===54){
   if(count!==4921||width!==4)throw Error('Unexpected portrait topology')
   const refine=${contour.toString()}
   ;({verts,indices,joints,weights,fields,fit,cavity,count}=refine({verts,indices,joints,weights,fields,fit,cavity,count}))
  }`)
wrap('vec3 albedo=pow(max(c,vec3(.008))','// Shijo portrait. All distances',s=>s.replaceAll('albedo','baseDiffuse'))
wrap("input.meshes.push({...tie,donor:'tied'}, {...",",texId:tie.texId",()=>
 "input.meshes.push({...tie,donor:'tied'}, {..."+JSON.stringify(locks))
// Rotate normals and the optical axis through the same horizontal and
// vertical gaze rotations as the globe. Keep the original eye clearance.
replace('q=d+centre;',`q=d+centre;
   if(eyeFinish){
    mat2 pan=mat2(cos(h),-sin(h),sin(h),cos(h));
    mat2 nod=mat2(cos(v),sin(v),-sin(v),cos(v));
    localNormal.xy=pan*localNormal.xy;
    localNormal.yz=nod*localNormal.yz;
    propColor=vec3(pan*vec2(0.,1.),0.);
    propColor.yz=nod*propColor.yz;
   }`)
replace('uniform float itemState;','uniform float itemState; uniform bool eyeFinish;')
replace('if(part==16)propColor=mat3(T)*faceDelta.xyz;',`if(part==16)propColor=mat3(T)*faceDelta.xyz;
  if(eyeFinish&&part==7)propColor=mat3(T)*propColor;`)
replace('gl.uniform1i(u.portraitMotion,',`gl.uniform1i(u.eyeFinish,+(mesh.model===54&&window.shijoGroom&&window.shijoSkin))
    gl.uniform1i(u.portraitMotion,`)
replace('if(streetMask==-1){','if(streetMask==-1&&!(skinStudy&&groom)){')
wrap('if(streetMask==-1 && part==7 && skinStudy){','if(streetMask==-1 && part==8 && skinStudy){',old=>
 'if(streetMask==-1 && part==7 && skinStudy && groom){\n'+optics+'\n}else '+old)
replace('color=skinTex*(bounce*occ+', 'if(groom){\n'+diffusion+'\n}\n color=skinTex*(bounce*occ+')
replace('color+=skyBounce*film*.058',`if(groom){
  float cheekLobe=pow(max(0.,dot(reflected,normalize(vec3(.33,.26,.91)))),5.);
  float lipFolds=yarn(uv*vec2(924.,152.))-.5;
  color+=skyBounce*occ*(.030*blush+.073*tip+.105*lips)*cheekLobe;
  color+=skyBounce*wetLip*(.035+.022*lipFolds)*smoothstep(.08,.53,reflected.z);
 }
 color+=skyBounce*film*(groom?.148:.058)`)
replace('float freq=seed==3.?188.:seed==0.?60.:seed<2.?13.:4.;',
 'float freq=seed==3.?188.:seed==0.?186.:seed<2.?11.:3.;')
replace('float phase=u*freq+seed*26.+.21*sin(uv.y*8.+seed);',
 `float phase=u*freq+seed*26.+.29*sin(uv.y*8.+seed)+.15*sin(uv.y*19.+seed*12.);
  if(cut&&seed<3.)phase+=.39*yarn(vec2(u*freq*.7,uv.y*4.+seed));`)
replace('float value=cut?.84+.21*grain+.24*fibre+.24*sin(seed*43.)',
 'float value=cut?.79+.23*grain+.19*fibre+.16*sin(seed*43.)')
replace('vec3 T=cut?normalize(propColor)',`
  if(cut && seed<3.){
   float clump=yarn(vec2(phase*.53,uv.y*3.1+seed));
   value=.81+.135*grain+.148*fibre+.32*clump+.17*sin(seed*43.);
  }
  vec3 T=cut?normalize(propColor)`)
replace('float gleam=exp(-tilt*tilt*52.);',`
  float glean=tilt+.072*sin(phase*.81+seed)*fineLine;
  float gleam=exp(-glean*glean*64.);`)
replace('color*=mix(.46,.92,smoothstep(.16,.55,uv.y))*(1.+.64*scatter+.24*grain);',`
   float crown=smoothstep(1.58,1.665,rest.z);
   float roots=mix(.38,.79,smoothstep(.025,.21,uv.y));
   color*=roots*(1.+.48*scatter+.17*grain);
   color+=amb*vec3(.017,.013,.011)*value*(.28+.72*crown)*(.43+.57*skyBand);
   color+=direct*lit*vec3(.009,.005,.003)*backscatter*value;`)
replace('float detail=smoothstep(.0,seed==0.?.016:.126,edge-.013*grain-.014*fibre);',`
  float aa=min(.3,fwidth(u)*.5);
  float detail=smoothstep(-aa,(seed==0.?.008:.118)+aa,edge-.03*grain-.032*fibre);
  if(seed==0.)detail*=smoothstep(.0,.027,u+.003*fibre);
  if(seed>1. && seed<2.)detail*=.93+.065*grain;`)
replace('if(root){',`
  if(seed>=1.){
   float stagger=.104*yarn(vec2(phase*.39,seed*13.))+.045*fibre;
   coverage*=1.-smoothstep(.66,.95,uv.y+stagger)*.56;
  }
  if(root){`)
replace('color*=occH;',`if(cut && seed<3.){
   float partOcclusion=smoothstep(.0,.083,uv.y);
   float flake=sin(phase*2.3+1.65*sin(uv.y*6.))*(1.-smoothstep(.6,1.6,fwidth(phase)));
   color*=mix(.53,1.,partOcclusion)*(1.+.096*flake);
   color*=.91+.24*yarn(vec2(phase*2.,uv.y*5.2+seed));
  }
  color*=occH;`)
fs.mkdirSync(out)
fs.cpSync(path.join(prior,'voice'),path.join(out,'voice'),{recursive:true})
fs.writeFileSync(path.join(out,'京之町.html'),page)
const manifest={version,baseline,portrait,vertices:locks.count,locks:sha(JSON.stringify(locks)),optics:sha(optics),diffusion:sha(diffusion),page:sha(page)}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2))
console.log(manifest)
