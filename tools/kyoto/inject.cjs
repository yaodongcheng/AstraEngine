const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const game=process.env.ASTRA_CONSUMER||'D:/AstraProjects/Taikou3d'
const consumer=require('node:module').createRequire(path.join(game,'package.json'))
const pkg=path.join(game,'node_modules/@astra/engine')
assert.equal(require(path.join(pkg,'package.json')).version,'0.27.0')
function engine(name,keys){
 const target=consumer.resolve('@astra/engine/'+name)
 assert(fs.realpathSync(target).startsWith(fs.realpathSync(pkg)+path.sep))
 return '(()=>{'+fs.readFileSync(target,'utf8').replaceAll('\r','').replaceAll('export function','function')+'\nreturn {'+keys+'}})()'
}
const api='const fireModules={...'+engine('fire','createFireWorld,createFireResponse,fireAppearance')+',...'+engine('navigation','createSpatialGrid,createGridPlanner')+',...'+engine('elements','createSurface,createReactions')+',...'+engine('fx','createFX')+',...'+engine('animation','twoBoneIK')+'}\n'
module.exports=(text,read)=>{
 const edit=(a,b)=>{assert.equal(text.split(a).length,2,a);text=text.replace(a,()=>b)}
 const pre=api+'const FIRE_VERTEX='+JSON.stringify(read('embers.vert'))+',FIRE_FRAGMENT='+JSON.stringify(read('embers.frag').replace('// FIELD',read('volume.glsl')))+'\n'+read('rescue.js')+'\n'+read('incident.js')+'\n'+read('curl.js')+'\n'+read('burn.js')+'\n'
 edit('const paramsK=new URLSearchParams',pre+'const paramsK=new URLSearchParams')
 edit('uniform vec3 skyTint,hydro;','uniform vec4 burnSites[13];uniform vec2 burnMark[13];uniform vec3 skyTint,hydro;')
 edit(' pixel=vec4(rgb,1.);',read('ember-light.glsl')+'\n pixel=vec4(rgb,1.);')
 edit("params.set('hour','10.9')","params.set('hour','5.71')")
 edit(' window.review={views,go',read('burn-ui.js')+'\n window.review={views,go')
 edit("(paramsK.get('entry')==='castle'?2:0)","(paramsK.get('entry')==='castle'?2:firstFire)")
 edit('hero.local=localMatrix','conditions.stars=.14;conditions.fogColor=conditions.horizon;hero.local=localMatrix')
 edit('weather.tick(dt*.001)','weather.tick(dt*.001);fireStep(stats.ready?dt*.001:0)')
 edit('groundUniforms(u)\n    gl.uniform4f(u.climate','groundUniforms(u);burn.lights(u)\n    gl.uniform4f(u.climate')
 edit('draw(silhouettes,u)[0];gl.disable','draw(silhouettes,u)[0];burn.draw(mirrored,reflectedEye,viewYaw,pitch,true);gl.disable')
 edit('target.aa?.resolve(target.fb)','burn.draw(camera.matrix,eye,viewYaw,pitch);target.aa?.resolve(target.fb)')
 edit('Math.min(.63,samples/(1+samples))','Math.min(.27,samples/(1+samples))')
 require("./fast.cjs")(edit,read)
 return text
}
