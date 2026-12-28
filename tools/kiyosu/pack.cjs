const {encode253,decode253}=require('./carrier.cjs')
const code=require('./codec.cjs'),order=require('./order.cjs'),{restore,check}=require('./read.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
function pack({hash,z,html,map,template,recipe,branch,swatch,parts},destination){
const ix=order(parts[1],JSON.parse(parts[4]),false)
assert(parts[1].equals(order(ix,JSON.parse(parts[4]),true)))
const main=Buffer.concat([template,recipe.subarray(0,20),parts[0],ix,...parts.slice(2)])
const stream=code(null,main.length,main),plan=code(null,map.length,map)
const body=Buffer.concat([stream,branch,swatch]),sizes=[template.length,map.length,parts[0].length,ix.length,stream.length,...parts.slice(2).map(x=>x.length),branch.length]
const worker=[code,order,restore,check].map(f=>f.toString()).join('\n')+`
onmessage=e=>{
 let [b,menu]=e.data
 let data=restore(b,${JSON.stringify(sizes)},menu)
 if(check(data)!==(menu?${check(map)}:${check(html)}))throw Error("Damaged Kiyosu content")
 postMessage(data,[data.buffer])
}`
const decoder=z.deflateRawSync(worker,{level:9})
const boxes=[decoder,plan,body].map(encode253)
function roundtrip(b,n){return Buffer.from(decode253(new TextDecoder('windows-1252').decode(b),n))}
assert.equal(z.inflateRawSync(roundtrip(boxes[0],decoder.length)).toString(),worker)
for(let [i,v,reference] of [[1,plan,map],[2,body,html]]){
 const raw=roundtrip(boxes[i],v.length)
 assert(Buffer.from(v).equals(raw))
 const bytes=restore(raw,sizes,i===1)
 assert(reference.equals(bytes))
 console.log('restored',reference.length,hash(bytes))
}
const segments=[Buffer.from('<!doctype html><meta charset=windows-1252><title>&#28165;&#27954;</title><body style="background:#1a201f;color:#f6ebcf"><p id="note" style="text-align:center;margin:40vh auto">&#28165;&#27954;　&#183;　&#27491;&#22312;&#23637;&#24320;&#22478;&#30010;</p>'.replaceAll('　',' &nbsp; '))]
for(let i=0;i<3;i++)segments.push(Buffer.from('<script type=application/octet-stream id=p'+i+'>'),boxes[i],Buffer.from('</script>'))
segments.push(Buffer.from(`<script>
${decode253}
const fail=e=>document.getElementById('note').textContent='Kiyosu: '+(e.message||e)
;(async()=>{
 let menu=!location.search||location.search==='?map',read=(i,n)=>decode253(document.getElementById('p'+i).textContent,n)
 let js=await new Response(new Blob([read(0,${decoder.length})]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()
 let u=URL.createObjectURL(new Blob([js],{type:'text/javascript'})),w=new Worker(u)
 w.onerror=fail
 w.onmessage=e=>{
  w.terminate();URL.revokeObjectURL(u)
  let s=new TextDecoder().decode(e.data)
  document.open();document.write(menu?s:s.replace('installBytes=${html.length}','installBytes=######'));document.close()
 }
 let a=menu?read(1,${plan.length}):read(2,${body.length})
 w.postMessage([a,menu],[a.buffer])
})().catch(fail)
</script>`))
const file=Buffer.concat(segments),at=file.indexOf('######')
assert(at>0&&file.length>=100000&&file.length<1000000)
file.write(String(file.length),at)
console.log(JSON.stringify({source:html.length+map.length,html:html.length,map:map.length,template:template.length,recipe:recipe.length,ix:ix.length,stream:stream.length,webp:branch.length+swatch.length,plan:plan.length,decoder:decoder.length,escaping:boxes.reduce((a,v)=>a+v.length,0)-body.length-plan.length-decoder.length,loader:file.length-boxes.reduce((a,v)=>a+v.length,0),file:file.length,sha256:hash(file)}))
fs.writeFileSync(destination,file,{flag:'wx'})
}
module.exports=pack
