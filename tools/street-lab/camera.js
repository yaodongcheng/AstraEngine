const doors=new Float32Array(44),sizes=new Float32Array(11)
if(district.shops.length>11)throw Error('Check bay uniform capacity')
district.shops.forEach(({x,y,h,c,s},i)=>{
  doors.set([x-h*4.36*s,y+c*4.36*s,-h,c],i*4)
  sizes[i]=s
})
let adapted=0,previousVP=null
function exposure(eye,look,dt){
  let weight=0
  for(let i=0;i<district.shops.length;i++){
    const j=4*i,dx=(doors[j]-eye[0])/sizes[i],dy=(doors[j+1]-eye[1])/sizes[i]
    const a=doors[j+2],b=doors[j+3]
    const deep=dx*a+dy*b,off=Math.abs(dx*b-dy*a)
    const forward=Math.max(0,look[0]*a+look[1]*b)
    const sat=x=>Math.min(1,Math.max(0,x))
    weight=Math.max(weight,sat((deep+2.6)/4)*sat(9-deep)*sat(5.5-off)*sat(4-eye[2])*(1-.5*forward))
  }
  const goal=weight*.52*daylight
  adapted+=(goal-adapted)*(1-Math.exp(-dt/(goal>adapted?410:215)))
  stats.adapt=adapted
}
