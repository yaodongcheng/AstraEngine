// Static collision replay for local R21 pages. Trusted candidate input only.
// Render-only vegetation and paint are omitted. clearKy retains its court,
// water and deck predicates. No height sampler, triangle sweep, WebGL or DOM.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const nav=require('../../src/navigation.js')
const studies=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const defaultFile=path.join(studies,'kyoto-living-r21/q4/京之町.html')
const {parts}=require(path.join(studies,'kiyosu-pack/prepare.cjs'))
const {plan}=JSON.parse(parts[4])
const sha256=s=>require('node:crypto').createHash('sha256').update(s).digest('hex')
function load(file=defaultFile,embedded=false,{craftRows=false,workingStores=false,sliding=false,rites=false,yoke=false,showers=false,parasols=false,shift=false,bundle=false,bedDepth=false}={}){
 const original=fs.readFileSync(file,'utf8')
 let text=original.replaceAll('\r','')
 const city=JSON.parse(text.match(/^const city=(.+);$/m)[1])
 function get(a,b){
  const i=text.indexOf(a),j=text.indexOf(b,i+1)
  assert.ok(i>=0&&j>i,'missing '+a+' or '+b)
  return text.slice(i,j)
 }
 if(workingStores){
  assert(!embedded,'working fixtures and embedded-page replay are separate runs')
  const source=fs.readFileSync(path.join(__dirname,'shops.js'),'utf8').replaceAll('\r','')
  text=text.replace(get('const shopSites=[]','const collisionKy=new Map()'),()=> 'const shopSites=[],streetLights=[]\n'+source+'\n')
 }
 if(craftRows)assert(text.includes('shopSites.workbenches'),'page lacks craftRows fittings')
 const pieces=[
  'const {min,max,sin,cos,PI,abs,hypot}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x))',
  get('const Nky=4096','function kyGrid()').replace('sceneLife.hold(new Uint8Array(Nky*Nky))','new Uint8Array(Nky*Nky)'),
  get('const precincts=[','function leafHidden('),
  get('const channels=(()=>','function bankDistance('),
  get('function paintCity(){',' for(let [poly,j] of city.fields){'),
  get(' for(let poly of city.water)area(poly,',' function path(w,p,river=false'),
  'riverField()\n}\npaintCity()',
  get('function buildCourts(put,height){',' let seed=1667')+'\n}',
  get('const galleryRuns=[','function dressRidge('),
  text.match(/^function ease\(u\).+$/m)[0],get('const otowaSites=[','function otowaFoot('),
  get('function placeOtowa(put,height){',' for(let [x,y,a,n,z] of [[1297')+'\n}',
  get('const shopSites=[]',' for(let [x,y] of city.wells)put(')+'\n placeOtowa(put,height)\n}',
  'placeKyoto({height:(x,y)=>otowaHeight(x+211,260-y,0)},plan)',
  'return {map:collisionKy,lots:shopSites,free:(x,y)=>clearKy(x+211,260-y),water:(x,y)=>waters[pixelKy(x+211,260-y)],deck:onDeck,network:{paths:city.paths,roads:city.roads,bridges,wells:city.wells,alleys:city.alleys,shopdoors:city.shopdoors}}'
 ]
 if(bedDepth){
  // Reuse the actual road/river paint, relief function, variable grid and
  // triangle interpolation. Evaluate wet vertices lazily as Float32 -> U8,
  // exactly as the renderer stores the water channel. No GPU mesh needed.
  assert(text.includes('v[pos+6]=river?(drain<-.88?2:.004):max(0,-z+.014)*22'))
  assert(text.includes('Math.round(min(1,v[k*9+6])*255)'))
  pieces.splice(4,3,get('function kyGrid(){','function inReach('),
   get('function bankDistance(','function bankLife('),get('const farmPaths=','function copse('))
  pieces.splice(pieces.length-2,0,text.match(/^const otowaLoop=.+$/m)[0],'const land=paintCity()',
   'const {xs,ys}=kyGrid(),W=xs.length,H=ys.length,cacheWet=new Uint16Array(W*H)',
   'function weight(i,j){const k=i+j*W;if(!cacheWet[k]){const [z,river,drain]=surface(xs[i]+211,260-ys[j]);'+
    'const v=Math.fround(river?(drain<-.88?2:.004):max(0,-z+.014)*22);cacheWet[k]=1+Math.round(min(1,v)*255)}return (cacheWet[k]-1)/255}',
   get(' function find(a,x){',' function height(x,y){'),
   get(' function wetAt(x,y){',' function bank(x,y){').replace('waterWeight[b*W+a]/255','weight(a,b)'),
   'const bed={wetAt}',get('function depthAt(x,y){','const wake=shoeWater(depthAt)'))
  pieces[pieces.length-1]=pieces.at(-1).replace('return {map:','return {depthAt,map:')
 }
 const body=pieces.join('\n')
 const refs=s=>[...s.matchAll(/\bblockKy\s*\(/g)].length
 assert.equal(refs(body),refs(text),'new map colliders omitted')
 const model=new Function('city','plan','paramsK',body)(city,plan,new URLSearchParams(craftRows?'craftRows':''))
 if(sliding)model.network.sliding=true
 if(rites)model.network.rites=true
 if(yoke)model.network.yoke=true
 if(showers){model.network.showers=true;model.network.deck=model.deck}
 if(parasols)model.network.parasols=true
 if(shift)model.network.shift=true
 if(bundle)model.network.bundle=true
 const source=get('function marketLife(lots,nav,free,ground,stamp,water,world={}){',' return sim\n}')+' return sim\n}'
 const factory=embedded?new Function('return '+source)():require('./district.js').marketLife
 const info={file,sha256:sha256(original),embedded,simulation:sha256(embedded?source:fs.readFileSync(path.join(__dirname,'district.js'))),
  workingStores,craftRows,sliding,rites,yoke,showers,parasols,shift,bundle,bedDepth,fittings:sha256(get('const shopSites=[]','const collisionKy=new Map()')),
  colliders:refs(body)-1,cellEntries:model.map.size,places:model.lots.length,
  scope:'Node clearKy / water pixels / deck / court and terrain-independent blockKy calls. No elevation, mesh, visual or GPU proof.'}
 if(bedDepth)info.scope+=' Uses painted surface water weight with kyGrid() triangle interpolation for depthAt. No weather shader or dynamic ripples.'
 const create=(wet=model.depthAt||(()=>0))=>{const L=factory(model.lots,nav,model.free,()=>0,()=>false,wet,model.network);L.reset();return L}
 return {...model,create,info}
}
module.exports=load
if(require.main===module){
 const world=load(process.argv.slice(2).find(v=>!v.startsWith('--')),process.argv.includes('--embedded'))
 const l=world.create()
 console.log(JSON.stringify({...world.info,people:l.actors.length,shops:l.shops.length,
  invalid:l.actors.filter(a=>!world.free(a.x,a.y)).map(a=>a.uid),invalidHome:l.actors.filter(a=>!world.free(...a.home)).map(a=>a.uid)},null,2))
}
