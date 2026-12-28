// CPU regression only. Visual and live throughput checks run in WebGL.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const api=require('./fire-test.cjs')
const city=require('../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-elements/layout.json')
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8')
const make=new Function(`const {sin,cos,hypot,abs,min,max}=Math
 const clamp=(n,a=0,b=1)=>min(b,max(a,n)),FIRE_VERTEX='',FIRE_FRAGMENT=''
 const clearKy=()=>true
 ${read('incident.js')}
 ${read('curl.js')}
 ${read('burn.js')}
 return createFire`)()
city.fuel=city.homes.map(([x,y,a,k,w,d,name],id)=>({id,x,y,t:a*Math.PI/180,width:w,depth:d,w,d,scale:1,base:0,z:id?6:12,material:id?'wood':'heavy',main:id===0,street:k===2,name}))
let records=[]
const gl=new Proxy({
 bufferSubData(t,offset,data,first,size){
 records=[]
 for(let i=0;i<size;i+=8){
 const a=Array.from(data.subarray(i,i+8))
 assert.ok(a.every(Number.isFinite))
 if(a[5]>=5||a[5]===4)records.push(a.slice(0,6).concat(a[7]))
 }
 }
},{get(obj,key){return obj[key]||(()=>{})}})
// Textures such as the print atlas are persistent across draws. Fire only
// owns the noise bindings. The current opaque depth already lives on unit 1.
const fire=make(gl,()=>({loc:{}}),(unit)=>assert.ok(unit===6||unit===14,'unexpected texture rebind '+unit),city,api)
function bounds(){
 fire.draw([],[-14,-114,3],Math.PI/2,0)
 return records.filter(a=>a[5]>=5&&a[1]>-94&&a[1]<-70&&Math.abs(a[0]+14)<13)
}
fire.seek(18)
fire.draw([],[-14,-114,3],Math.PI/2,0,false,{},1/1920,1/1080)
const stable=bounds()
assert.ok(stable.length>50)
assert.deepEqual([...new Set(stable.map(a=>a[5]))].sort(),[5,6,7,8])
for(let i=0;i<120;i++){
 fire.advance(1/60)
 assert.deepEqual(bounds(),stable,'moving flame envelope at frame '+i)
}
let peak=0
for(let j=0;j<2;j++){
 fire.seek(0)
 for(let i=0;i<980;i++){
 fire.advance(.1)
 const r=fire.report()
 assert.equal(r.overflow,0);assert.equal(r.dropped,0)
 peak=Math.max(peak,r.sprites)
 }
 assert.ok(fire.report().burning>=0)
 fire.wet()
}
assert.ok(peak<12288)
console.log('PASS fixed bounds over 120 frames, four plume profiles, both incident branches',{peak})
