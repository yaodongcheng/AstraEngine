const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('url')
const [pw,out]=process.argv.slice(2)
const root=path.join(out,'../kyoto-life-r20'),log=[]
async function run(){
 const b=await require(pw).chromium.launch({channel:'chrome'})
 try{
 for(const [id,file] of Object.entries({atlas:'wardrobe/catalog-02/衣装图鉴.html',compare:'actor-01/n/实景对照.html',movie:'actor-01/n/motion.webm',n:'actor-01/n/四条町人.html',native:'actor-01/n/町人原图.html',o:'actor-01/o/四条町人.html',d:'d/四条市.html'})){
 const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,200)))
 try{
 await p.goto(pathToFileURL(path.join(root,file)).href+'?light=0',{timeout:90000})
 async function shot(suffix=''){
 await p.waitForTimeout(480)
 const data=await p.evaluate(()=>{const {frames,eye,device,msaa,people}=window.templeStats||{};return {frames,eye,device,msaa,people,info:window.life?.info,movie:document.querySelector('video')?.currentTime,title:document.title,hud:document.body.innerText.slice(0,110)}})
 console.log(id,suffix,data.frames,data.movie,data.hud)
 log.push({id,suffix,...data,errors})
 await p.screenshot({path:path.join(out,id+suffix+'.jpg'),quality:94})
 }
 if(id==='movie'){await p.evaluate(async()=>{let v=document.querySelector('video');v.muted=true;await v.play()});await shot();await p.waitForTimeout(2400);await shot('-2')}
 else if(['atlas','compare'].includes(id)){await shot()}
 else{
 await p.waitForFunction(()=>window.templeStats?.frames>30,null,{timeout:90000})
 await shot()
 if(id==='d'){await p.keyboard.press('j');await shot('-shop')}
 else{await p.keyboard.press('p');await shot('-face');await p.keyboard.press('c');await p.waitForTimeout(950);await shot('-move')}
 }
 }catch(e){errors.push(e.message);log.push({id,errors});console.log(id,errors)}
 finally{await p.close();fs.writeFileSync(path.join(out,'baseline.json'),JSON.stringify(log,null,2))}
 }
 }finally{await b.close()}
}
run()
