// Build beside the immutable city. Never patch an existing page in place.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [dest,source,variant='book',op='build',revision='r13']=process.argv.slice(2)
assert(['r13','r14','r15','r16','r17','r18','r19'].includes(revision))
const out=path.resolve(dest),lib=path.resolve(source)
const base=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-gallery')
const hd='京之町高清.html',zip='京之町压缩.html',read=f=>fs.readFileSync(f,'utf8')
const local=f=>read(path.join(__dirname,f)).replaceAll('\r','')
assert(['book','full'].includes(variant))
assert(['build','pack'].includes(op))
process.argv.length=2 // gallery/build must read the archived layout, not import a new plan.
const original=require(path.join(base,'build.cjs'))
const {hash}=original
assert.equal(hash(original.html),'c7bc0d01f62fa24f23741d36df46b75294d1217b4d482a5f4abaebdcb2425592')
assert(original.html.equals(fs.readFileSync(path.join(base,hd))))
assert.equal(hash(fs.readFileSync(path.join(base,'layout.json'))),'3bf6e6c3c0aa079f6d0d52138ec3c69e7c232046dfb08e61383c9b1408910125')
const input=JSON.parse(read(path.join(lib,'inputs.json')))
for(const [f,id] of Object.entries(input))assert.equal(hash(fs.readFileSync(f)),id)
const maps=['brown_mud_03','forest_ground_04'].map(name=>{
 if(variant==='book')return fs.readFileSync(path.join(lib,name+'.bin')).toString('base64')
 return ['diff','nor_gl','arm','disp'].map(k=>fs.readFileSync(Object.keys(input).find(f=>f.endsWith(name+'_'+k+'_1k.jpg'))).toString('base64'))
})
let text=original.template.toString()
function change(a,b){assert.equal(text.split(a).length,2,a.slice(0,110));text=text.replace(a,()=>b)}
function before(a,b){change(a,b+'\n'+a)}
change(' return {mesh,ni,height,tiles}',' return {mesh,ni,height,tiles,blocked:(x,y)=>waters[pixelKy(x+211,260-y)]>0||onDeck(x,y)>-.5||waters[pixelKy(x+211.8,260-y)]>0||waters[pixelKy(x+210.2,260-y)]>0||waters[pixelKy(x+211,260.8-y)]>0||waters[pixelKy(x+211,259.2-y)]>0}')
before('const views=[\n [\'四条',local('tiles.js').replaceAll('export function','function')+'\nconst nearSoil=soilStore(roadNetwork(city),bed,page,stats)\n')
before(' stats.releasedStagingBytes=sceneLife.released;',local(variant==='book'?'expand.js':'original.js')+'\nconst soilBook='+JSON.stringify(maps)+'\n'+local('strata.js'))
before('  bind(6,tex2,clayTex);gl.uniform1i(u.clayMap,6)','  bind(0,strataTarget,soilMap);gl.uniform1i(u.strata,0)')
before('uniform sampler2D printMap,plotMap,roadMap,shopMarks,clayMap;', 'uniform highp sampler2DArray strata;')
before(' return pow(max(col,vec3(.02)),vec3(2.16))*(1.06-',local('relief.glsl'))
before('uniform bool soil;', 'uniform vec3 groundEye;')
change('normal=n;kind=6;slot=0;tex=uv;',`normal=n;kind=6;slot=0;tex=uv;
   if(material>2.){
     float fade=smoothstep(10.,16.7,distance(groundEye,p));
     world.z-=fade*(max(0.,uv.x)+.018);
     if(material<3.5){track=1.;tex=vec2(0.,.09);}
     else {kind=8;slot=int(material);track=uv.x;}
   }`)
change('   albedo=earth(N,rough,puddle);',`   albedo=earth(N,rough,puddle);
 }else if(kind==8){
   vec4 g=texture(craft,vec3(world.xy*2.6,4));
   float buried=smoothstep(-.003,.007,track);
   vec3 c=mix(vec3(.196,.157,.126),vec3(.454,.429,.39),tex.y);
   if(slot==5)c=mix(vec3(.243,.097,.043),vec3(.53,.337,.119),tex.y);
   albedo=pow(c*(.62+.68*g.r)*(.39+.61*buried),vec3(2.16));
   rough=.79+.15*g.g;
   N=normalize(N+vec3(.36*(g.ba-.5),0.));`)
before('   const mask=surveyTiles(',`   const soilPages=nearSoil.update(eye)`)
before('   gl.uniform1i(u.soil,1);gl.bindVertexArray(bed.mesh.vao)',`   gl.uniform3fv(u.groundEye,eye)`)
change('   mask.draw();gl.bindVertexArray(null)',`   mask.draw()
   const m=stats.soilTiles
   m.drawn=m.triangles=m.rocks=m.leaves=m.ridge=0
   if(roadOn)for(const a of soilPages.values()){
     if(!a.gpu||hypot(a.x-eye[0],a.y-eye[1])>19.6)continue
     if(look[2]>-.55&&(a.x-eye[0])*look[0]+(a.y-eye[1])*look[1]<-4)continue
     gl.bindVertexArray(a.gpu.vao)
     gl.drawElements(gl.TRIANGLES,a.ni,gl.UNSIGNED_INT,0)
     m.drawn++;m.triangles+=a.ni/3;m.rocks+=a.rocks;m.leaves+=a.leaves;m.ridge+=a.ridge
   }
   gl.bindVertexArray(null)`)
require('./walk.cjs')({text:()=>text,change,before,local})
if(revision!=='r13'){
 require('./districts.cjs')({local,before,change,text:()=>text})
 if(revision>='r15')require('./traffic.cjs')({local,before,change})
 if(revision>='r16')require('./cart.cjs')({local,before,change,text:()=>text})
 if(revision>='r17')require('./stream.cjs')({local,before,change,text:()=>text})
 if(revision>='r18')require('./fast.cjs')({local,before,change,text:()=>text})
 if(revision==='r19')require('./ahead.cjs')({local,before,change,text:()=>text})
 // Leave all sources intact. Omit standalone developer comments from this HTML only.
 text=text.replace(/^[ \t]*\/\/(?![!#]|.*(?:license|copyright|SPDX|https?:)).*$/gmi,'')
}
const emit=t=>Buffer.from(t.replace(/@@K([123])@@/g,(_,i)=>[original.recipe,original.branch,original.swatch][i-1].toString('base64')))
for(let j=0;j<2;j++)text=text.replace(/installBytes=\d+/,'installBytes='+emit(text).length)
const html=emit(text)
for(const m of html.toString().matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(m[1])
const scene={...original,template:Buffer.from(text),html}
if(op==='build'){
 fs.mkdirSync(out)
 fs.writeFileSync(path.join(out,hd),html,{flag:'wx'})
 const cert={variant,revision,inputs:input,base:hash(original.html),sha:hash(html),size:html.length,assembly:{}}
 const street=['wake.js','droplets.js','heel.glsl']
 if(revision>='r15')street.push('impress.glsl')
 for(const f of street)cert.assembly['../street-lab/'+f]=hash(fs.readFileSync(path.join(__dirname,'../street-lab',f)))
 for(const f of fs.readdirSync(__dirname))if(/\.(js|cjs|glsl|py)$/.test(f))cert.assembly[f]=hash(fs.readFileSync(path.join(__dirname,f)))
 fs.writeFileSync(path.join(out,'inputs.json'),JSON.stringify(cert,null,2),{flag:'wx'})
 console.log('HD',html.length,hash(html))
}else{
 assert.equal(variant,'book')
 assert(html.equals(fs.readFileSync(path.join(out,hd))))
 assert(!fs.existsSync(path.join(out,zip)))
 const pack=read(path.join(base,'pack.cjs'))
 const apply=pack.slice(pack.indexOf('const library=')).replace("path.join(__dirname,'京之町压缩.html')","destination")
 new Function('fs','path','require','__dirname','scene','destination','assert',apply)(fs,path,require,base,scene,path.join(out,zip),assert)
}
