// Read only the road profile from two local, pinned Kyoto builds. The counts
// describe pre-shading relief, not screen pixels or individually simulated carts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
const base=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const layout=fs.readFileSync(path.join(base,'kyoto-gallery/layout.json'))
assert.equal(hash(layout),'3bf6e6c3c0aa079f6d0d52138ec3c69e7c232046dfb08e61383c9b1408910125')
const city=JSON.parse(layout)
function sample(build,digest){
 const data=fs.readFileSync(path.join(base,'kyoto-soil-'+build,'京之町高清.html'))
 assert.equal(hash(data),digest)
 const html=data.toString()
 const start=html.indexOf(build==='r15c'?'function roadNetwork(':'function cartSpans(')
 const end=html.indexOf('function shoreLitter(',start)
 assert.ok(start>0&&end>start)
 const network=Function(html.slice(start,end)+';return roadNetwork')()(city)
 const probes=[]
 // At 25 cm intervals count contiguous cut zones above one fixed
 // profile threshold. Sample wheel cuts across the central six metres.
 for(const [x,y,dx,dy] of [[-19,-198,1,0],[43,-160,0,1]]){
   const bins=[0,0,0,0],p=[]
   for(let i=0;i<240;i++){
     let high=false,n=0
     for(let j=-48;j<=48;j++){
       const a=x+dx*i/4+dy*j/16,b=y+dy*i/4-dx*j/16
       const group=network.bins.get(Math.floor(a/4)+Math.floor(b/4)*4096)||[]
       network.profile(a,b,group,p)
       if(!high&&p[3]>.25)n++
       high=p[3]>.25
     }
     bins[Math.min(3,n)]++
   }
   probes.push({x,y,dx,dy,bins})
 }
 const spans=new Set()
 for(const group of network.bins.values())for(const s of group)spans.add(s)
 const gauges={}
 for(const s of spans)if(s.spans)for(const f of new Set(s.spans.flat())){
   if(f.t+f.L<=0)continue
   const g=2*f.g
   gauges[g]=(gauges[g]||0)+1
 }
 return {build,digest,probes,gauges}
}
const data=[sample('r15c','b366d41dc1d508374e9112e478f51313338b98fec3d84588e2cbc0c4c97b4478'),
 sample('r16a','58d9cbc49870b4422c08e84cb9dbafff6831004714ddf7c8e4c9beac8b5d78cf')]
console.log(JSON.stringify(data,null,2))
