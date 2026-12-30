const [pw,folder]=process.argv.slice(2),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const b=await require(pw).chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
 await p.goto(pathToFileURL(path.join(folder,'四条町人.html')).href+'?light=0')
 await p.waitForFunction(()=>window.templeStats?.frames>12)
 console.log(await p.evaluate(()=>{
  const lines=[]
  for(let i=0;i<45;i++){
   const y=-198+i*.25
   let row=y.toFixed(2)+' '
   for(let j=0;j<58;j++){
    const x=-16+j*.25,g=review.ground(x,y)
    row+=Math.abs(x+5)<.05?'|':!review.free(x,y)?'#':g>.36?'H':g>.17?'s':'.'
   }
   row+=' '+[0,.18,-.18].map(dx=>[review.free(-5.086+dx,y),review.ground(-5.086+dx,y).toFixed(2)].join('')).join(' ')
   lines.push(row)
  }
  return lines.join('\n')
 }))
 }finally{await b.close()}
})()
