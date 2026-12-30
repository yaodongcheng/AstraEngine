// Repack only the original character UV islands at their authored resolution.
const [pw,dir,version]=process.argv.slice(2)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const file=path.resolve(dir,'../face-01/v5/head.glb')
require('./legacy-head.cjs').checkUpstream(file)
const input=fs.readFileSync(file)
const len=input.readUInt32LE(12),g=JSON.parse(input.toString('utf8',20,20+len))
const face=g.bufferViews[g.images[1].bufferView],at=28+len+face.byteOffset
const maps=[input.subarray(at,at+face.byteLength),fs.readFileSync(path.join(dir,'workwear.png'))]
;(async()=>{
 const b=await require(pw).chromium.launch({channel:'chrome'})
 try{
  const page=await b.newPage({offline:true})
  const dest=path.join(dir,version)
  fs.mkdirSync(dest)
  for(const [index,map] of maps.entries()){
   const data=await page.evaluate(async({encoded,index})=>{
    const img=new Image()
    img.src='data:image/png;base64,'+encoded
    await img.decode()
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
    if(index===0){
     if(img.width!==1334||img.height!==1254)throw Error('Unknown portrait layout')
     canvas.width=707;canvas.height=627
     ctx.drawImage(img,0,0,627,627,0,0,627,627)
     ctx.drawImage(img,1254,0,80,1254,627,0,80,627)
    }else{
     canvas.width=img.width;canvas.height=img.height
     ctx.drawImage(img,0,0)
    }
    return canvas.toDataURL('image/webp',index===0?.975:.96)
   },{encoded:map.toString('base64'),index})
   assert(data.startsWith('data:image/webp;'))
   const buf=Buffer.from(data.split(',')[1],'base64')
   fs.writeFileSync(path.join(dest,['portrait','fabric'][index]+'.webp'),buf,{flag:'wx'})
   console.log(map.length,buf.length)
  }
 }finally{await b.close()}
})()
