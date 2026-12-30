const world=require('./district-map.cjs')(process.argv[2],process.argv.includes('--embedded'))
const {sleepingRooms}=require('./berth.js')
const sim=world.create(),a=sim.eight[0].owner
sim.restingRoom=sleepingRooms(sim,world.free,()=>0)
const eye=[...a.home,1.6],order=[],n=20
function run(h,d){
 for(let i=0;i<d*n;i++){
  sim.tick(1/n,eye,h,false)
  if(i%n===0)order.push([h,i/n,a.activity,a.restPhase,a.sleep,a.lying,a.bedAngle,a.x,a.y,a.speed])
 }
}
run(22.6,49)
const details=sim.shops.map(b=>{const a=b.owner;return {id:b.id,type:b.type,lying:a.lying,bedding:a.bedding,sleep:a.sleep,angle:a.angle,
 at:[a.x,a.y],home:a.home,base:[b.c,b.v],pick:sim.restingRoom.select(a)}})
const count=details.filter(x=>x.lying===1).length
console.log('R21 CPU',details.length,'shops,',count,'lying')
for(const b of sim.eight){
 const t=details[b.i]
 console.log(b.type,t.lying,t.pick,t.at.map((x,i)=>+(x-t.home[i]).toFixed(3)))
}
run(5.9,6)
const out={info:world.info,scope:'Simulated 20 Hz, measured collision rectangles, level floor assumed. No WebGL.',details,order}
if(process.argv[3]&&!process.argv[3].startsWith('--'))require('node:fs').writeFileSync(process.argv[3],JSON.stringify(out),{flag:'wx'})
console.log(order.slice(-6).map(v=>v.slice(2,7)))
