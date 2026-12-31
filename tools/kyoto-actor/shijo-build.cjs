// Local r47 scene is the pinned host. Keep the user's clothes, motions,
// contact corrections and props. Discard the old character and texture table.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto'),{gunzipSync,gzipSync}=require('node:zlib')
const {head,limbs,surface}=require('./shijo-mesh.cjs')
const rig=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
const root=path.resolve(__dirname,'../../ResourceLibrary/characters/studies/kyoto-cast-local')
const sha=x=>createHash('sha256').update(x).digest('hex')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version)
assert(!fs.existsSync(out),'Use a fresh revision')
const base='1afe58929429fa087e77a6c903e6c8a925fcb00fb42aef96ee72c6ef1ce30fc8'
const original=fs.readFileSync(path.join(root,'r47/京之町.html'),'utf8')
assert.equal(sha(original),base)
const {library:baseline,outfit,meshes:archive}=JSON.parse(original.split('const people=await actorRenderer(')[1].split(',anim)')[0])
const library=require('./town-library.cjs')(rig)
assert.deepEqual(library.manifest,baseline.manifest)
assert.equal(library.data,baseline.data)
const props=require('./town-props.cjs')(rig,library.manifest,x=>gzipSync(x).toString('base64'),true)
const clothes=archive.filter(m=>[9,10,11].includes(m.part)).map(m=>({...m,slot:m.part-9,variant:0}))
assert.deepEqual(clothes.map(m=>m.part),[9,10,11])
function recut(m){
 const buf=gunzipSync(Buffer.from(m.v,'base64'))
 const a=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
 const ease=x=>Math.min(1,Math.max(0,x))
 for(let i=0;i<a.length;i+=12){
  const x=a[i],z=a[i+2]
  if(m.part===9){
   const arm=ease((Math.abs(x)-.18)/.06)*ease((1.29-z)/.22)
   a[i]+=(x-Math.sign(x)*.262)*arm*.22
   a[i+1]+=(a[i+1]-.02)*arm*.18
   a[i+2]-=arm*.059
  }else{
   const leg=ease((.76-z)/.39)
   a[i+2]-=leg*.132
   a[i]+=(x-Math.sign(x)*.103)*.14*leg
   a[i+1]*=1+.12*leg
  }
 }
 return {...m,variant:1,v:gzipSync(buf).toString('base64')}
}
function obi(){
 const {grid,ball,finish}=surface(11,'woven')
 grid(64,20,(u,t)=>{
  const a=2*Math.PI*u,b=.002*Math.sin(37*t)+.003*Math.sin(6*a)
  const edging=t<.12||t>.88||Math.abs(t-.5)<.05
  return [[(187+b*1000)*Math.sin(a),14+(156+b*1000)*Math.cos(a),950+111*t+7*Math.sin(a)],edging?[.84,.639,.34]:[.37,.204,.106],[1,2,.33*t]]
 })
 ball([0,-145,1004],[77,43,45],[.62,.37,.22],1)
 return {...finish(),slot:2,variant:1}
}
const garments=[...clothes,...clothes.slice(0,2).map(recut),obi()]
const heads=Array.from({length:12},(_,k)=>head(k%6,k>=6))
const data={library,props,outfit,meshes:[...heads,limbs(rig),...garments],maps:Array(9).fill(null),crowd:true,shijo:true,jawAngle:0}
const gripProfiles=[{thumb:.09,palmGap:4.4,shaftDepth:.82}]
library.contacts=require('./town-contact.cjs').bake(rig,data,gripProfiles)
assert.deepEqual(Object.keys(library.contacts).sort(),Object.keys(baseline.contacts).sort())
const source=n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8').replaceAll('\r','').replaceAll('export function','function')
const start=original.indexOf('function streetBatch('),end=original.indexOf(' window.review={views,go,move')
assert(start>0&&end>start)
const script=['shijo-life','shijo-face','shijo-inspect','street-render','street-people','cast-render','street'].map(source).join('\n')
let text=original.slice(0,start)+script.replace('ACTOR_DATA',()=>JSON.stringify(data))+'\n'+original.slice(end)
text=text.replace('京之町 · 四条市人群 | Astra','京之町 · 四条市谈笑 | Astra')
for(let i=0;i<3;i++)text=text.replace(/installBytes=\d+/,'installBytes='+Buffer.byteLength(text))
for(const m of text.matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(m[1])
const manifest={version,base,html:sha(text),bytes:Buffer.byteLength(text),library:library.manifest,gripProfiles,
 crowd:{sizes:[18,36,54],default:36},heads:heads.map(({id,count,shape,far})=>({id,count,shape,far})),
 garments:garments.map(({part,slot,variant,count,v})=>({part,slot,variant,count,sha:sha(v),source:part===11&&variant?'Astra':outfit[slot].mat}))}
fs.mkdirSync(out)
fs.writeFileSync(path.join(out,'京之町.html'),text)
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2))
console.log(version,manifest.html,manifest.bytes)
