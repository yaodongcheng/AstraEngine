// Re-run the local candidate's placement loop in Node, including its stalls.
// Isolate land/water, temples and bridge elevation. Browser probes cover these.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const studies=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const {parts}=require(path.join(studies,'kiyosu-pack/prepare.cjs'))
const {plan}=JSON.parse(parts[4])
function layout(file=path.join(studies,'kyoto-life-r20/d/四条市.html')){
 let text=fs.readFileSync(file,'utf8').replaceAll('\r','')
 const city=JSON.parse(text.match(/^const city=(.+);$/m)[1])
 function slice(a,b){const i=text.indexOf(a),j=text.indexOf(b,i+1);assert(i>=0&&j>i);return text.slice(i,j)}
 const body=slice('const shopSites=[]',' function line(x,y,u,v,k=')
 const roads=slice('const bridges=city.crossings.map','function onDeck')
 const run=new Function('city','plan',`
 const {min,max,sin,cos,PI,abs,hypot}=Math,clamp=(x,a,b)=>min(b,max(a,x))
 const courtAllows=()=>true,waters=[],pixelKy=()=>0
 ${roads}
 ${text.match(/^const otowaCore=.+$/m)[0]}
 ${body}
 }
 placeKyoto({height:()=>0},plan)
 return {lots:shopSites,free:(x,y)=>clearKy(x+211,260-y),network:{roads:city.roads,bridges,wells:city.wells,alleys:city.alleys,shopdoors:city.shopdoors}}`)
 return run(city,plan)
}
module.exports=layout
if(require.main===module){
 const {lots,free}=layout(process.argv[2])
 const shijo=lots.filter(l=>Math.abs(l.y+198)<17&&Math.abs(l.c)>.99&&l.x<490)
 console.log(lots.length,shijo.length,shijo.map(l=>[l.n||l.type,l.set,l.x.toFixed(1),l.y.toFixed(1)]))
 console.log('road samples',Array.from({length:660},(_,i)=>i-150).filter(x=>!free(x,-198)))
}
