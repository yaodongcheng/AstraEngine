// Diagnostics only. Compare both lookups within one unmodified city data set.
const [pw,dir,label='floor-check']=process.argv.slice(2)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const text=fs.readFileSync(path.join(dir,'四条町人.html'),'utf8')
const code=fs.readFileSync(path.join(__dirname,'floors.js'),'utf8').replace('export function','function')
const mark=' function surface(r,x,y,lead=0){'
assert.equal(text.split(mark).length,2)
const source=text.replace(mark,()=>code+'\nwindow.roomProbe={room,shops,U,V,indexedRooms};\n'+mark)
 .replace(' window.review={views,go,move,walking:',()=>` Object.assign(roomProbe,{build:()=>roomProbe.indexedRooms(roomProbe.shops,modules['/astra/navigation.js'].createSpatialGrid,roomProbe.U,roomProbe.V),ground,free,onDeck})
 window.review={views,go,move,walking:`)
async function main(){
 const b=await require(pw).chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
  p.on('pageerror',e=>console.log(e.message.slice(0,320)))
  await p.route('https://research.invalid/**',r=>r.fulfill({body:source,contentType:'text/html'}))
  await p.goto('https://research.invalid/',{timeout:90000})
  await p.waitForFunction(()=>window.templeStats?.frames>28,null,{timeout:90000})
  const r=await p.evaluate(()=>{
   const {shops,room,build,ground,free,onDeck}=roomProbe
   const t=performance.now(),lookup=build(),buildMs=performance.now()-t
   console.log(shops.length)
   let checks=0
   function verify(x,y,d){
    const old=room(x,y,d),fresh=lookup.room(x,y,d)
    if(old!==fresh)throw Error([x,y,d,old?.id,fresh?.id].join(' '))
    checks++
   }
   for(const {x,y,c,h,s} of shops){
    verify(x,y,0)
    for(const d of [0,.6])for(const sign of [-1,1])for(const epsilon of [-.00001,.00001]){
     const u=(5.5+d+epsilon)*sign*s,v=(1+(5.6+d+epsilon)*sign)*s
     verify(x+c*u,y+h*u,d);verify(x-h*v,y+c*v,d);verify(x+c*u-h*v,y+h*u+c*v,d)
    }
   }
   for(let i=0;i<4800;i++)verify(-22+i%120*.33,-201+Math.floor(i/120)*.4,i%2*.6)
   function measure(fn){
    let acc=0
    const t=performance.now()
    for(let j=0;j<2000;j++)acc+=+(fn(-19+j%96*.32,-198+Math.floor(j/96)*.31)||0)
    return {ms:performance.now()-t,acc}
   }
   const tests=[ground,free,onDeck,(x,y)=>room(x,y)?.id,(x,y)=>lookup.room(x,y)?.id]
   return {shops:shops.length,checks,buildMs,entries:lookup.entries,ms:Array.from({length:3},()=>tests.map(measure))}
  })
  console.log(JSON.stringify(r))
  fs.writeFileSync(path.join(dir,label+'.json'),JSON.stringify(r,null,2),{flag:'wx'})
 }finally{await b.close()}
}
main()
