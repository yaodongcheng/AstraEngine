// Blend the actual city presets (including the fall instance count).
// The controls retain the destination mode. Keep forced snow, accumulation
// demonstrations and the initial preset instantaneous for reproducible tests.
export function skyBlend(){
 let from=null,current=null,mode=-1,age=0,seconds=0
 const sat=x=>Math.min(1,Math.max(0,x))
 const smooth=x=>sat(x)**2*(3-2*sat(x))
 function update(target,dt,demo=false){
  if(!current||demo||target.mode===3||mode===3){
   mode=target.mode;from=null;current=target
   return
  }
  if(target.mode!==mode){
   from=current;mode=target.mode;age=0
   seconds=target.mode===2?6.4:8.6
  }
  if(!from||(age+=Math.min(.15,Math.max(dt,0)))>=seconds){
   from=null;current=target
   return
  }
  const t=age/seconds,v=smooth(t)
  // Dim the sky before the first drops. Clear lingering cloud after the last.
  const rain=target.mode===2?smooth((t-.28)/.55):smooth(t/.59)
  const blend=(a,b,w=v)=>w>=1?b:w<=0?a:Math.min(Math.max(a,b),Math.max(Math.min(a,b),a+(b-a)*w))
  current={...target,light:blend(from.light,target.light),cloud:blend(from.cloud,target.cloud),
   haze:blend(from.haze,target.haze),fog:blend(from.fog,target.fog),
   fall:Math.round(blend(from.fall,target.fall,rain)),rain:blend(from.rain,target.rain,rain),
   tint:target.tint.map((b,i)=>blend(from.tint[i],b)),blend:v}
 }
 return {update,get current(){return current}}
}
