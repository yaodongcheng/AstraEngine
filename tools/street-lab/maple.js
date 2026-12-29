// The fourth 512px tile is exclusively the fallen maple. Keep the branch
// atlas and its PRNG sequence unchanged. Alpha is also read by the shadow pass.
function fallenMaple(g){
 g.save()
 g.translate(1536,0)
 g.clearRect(0,0,512,512)
 g.translate(254,307)
 let seed=7661
 function sample(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
 function stroke(x,y,X,Y,width,ink){
   g.strokeStyle=ink;g.lineWidth=width;g.beginPath()
   g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
 }
 g.strokeStyle='#75634d';g.lineWidth=5;g.beginPath();g.moveTo(0,0)
 g.quadraticCurveTo(-9,80,29,170);g.stroke()
 for(const i of [-3,3,2,-2,-1,1,0]){
   g.save()
   g.rotate(i*.607+.046*(sample()-.5))
   const h=[279,247,191,123][Math.abs(i)]*(.968+.04*sample())
   const width=23+h*.047
   const a=sample()*21-10
   const point=(s,t)=>{
     const saw=Math.sin(Math.PI*t)**.81*(1.23-.52*t)
     return [a*t*t+s*width*(saw+.126*(1-t)),-h*t]
   }
   const col=g.createLinearGradient(0,0,a,-h)
   col.addColorStop(0,'#99866e');col.addColorStop(.35,'#dbc395')
   col.addColorStop(.73,'#b5a383');col.addColorStop(1,'#6b5340')
   g.fillStyle=col
   g.beginPath()
   g.moveTo(0,0)
   for(const s of [1,-1]){
     for(let j=0;j<=30;j++){
       const t=(s===1?j:30-j)/30
       const [x,y]=point(s,t)
       g.lineTo(x+(j%2?s*(3+sample()*5):0),y-(j%2?7:0))
     }
   }
   g.closePath();g.fill()
   g.clip()
   for(const s of [-1,1]){
     for(let j=1;j<12;j++){
       const t=j/13
       const [x,y]=point(s,t+.055)
       stroke(a*t*t,-h*(t-.12),x,y,1.7,'rgba(255,230,174,.48)')
       stroke(a*t*t,-h*(t-.12)+2,x,y+2,1.2,'rgba(59,41,23,.42)')
     }
   }
   for(let j=0;j<96;j++){
     const [x,y]=point(2*sample()-1,sample())
     g.fillStyle='rgba(59,42,29,'+(.13+.49*sample())+')'
     g.beginPath();g.arc(x,y,.5+5*sample()**4,0,Math.PI*2);g.fill()
   }
   stroke(0,0,a,-h,4.8,'#f0dfac')
   g.restore()
 }
 g.restore()
}
fallenMaple(g)
