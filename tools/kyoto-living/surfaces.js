// Preserve all nine f32 bit patterns. Surface keys contain the normal and
// material tag together so that the provoking vertex always stays the same.
export function surfaceStream(src,verify=false){
 if(!(src instanceof Uint32Array)||src.length%9)throw Error('City stream not aligned')
 const count=src.length/9
 if(count<512||count>0x3fffff)return null
 let length=1024
 while(length<count*1.6)length*=2
 const limit=length-1,slots=new Uint32Array(length),refs=new Uint32Array(count)
 const rows=Math.floor((count*12-1)/4096)
 if(rows===0||rows>4096)return null
 let used=0
 for(let j=0;j<count;j++){
  const k=j*9,x=src[k+3],y=src[k+4],z=src[k+5],m=src[k+8]
  let h=Math.imul(y^Math.imul(x,16777619),16777619)
  h=Math.imul(z^h,16777619)
  h=Math.imul(m^h,0x9e3779b1)
  h=(h^(h>>>16))&limit
  for(;;){
   const slot=slots[h]
   if(!slot){
    if(used>=rows*256)return null
    slots[h]=j+1;refs[j]=used++
    break
   }
   const k2=(slot-1)*9
   if(src[k2+3]===x&&src[k2+4]===y&&src[k2+5]===z&&src[k2+8]===m){
    refs[j]=refs[slot-1];break
   }
   h=(h+1)&limit
  }
 }
 const packed=new Uint32Array(count*6),table=new Uint32Array(Math.ceil(used/256)*1024)
 const f=new Float32Array(packed.buffer)
 for(let j=0;j<count;j++){
  const k=j*9,i=j*6,t=refs[j]*4
  packed[i]=src[k];packed[i+1]=src[k+1];packed[i+2]=src[k+2]
  packed[i+3]=src[k+6];packed[i+4]=src[k+7];f[i+5]=refs[j]+1
  table[t]=src[k+3];table[t+1]=src[k+4];table[t+2]=src[k+5];table[t+3]=src[k+8]
 }
 if(verify){
  for(let j=0;j<count;j++){
   const k=j*9,i=j*6,t=(f[i+5]-1)*4
   if(src[k]!==packed[i]||src[k+1]!==packed[i+1]||src[k+2]!==packed[i+2]||
    src[k+3]!==table[t]||src[k+4]!==table[t+1]||src[k+5]!==table[t+2]||
    src[k+6]!==packed[i+3]||src[k+7]!==packed[i+4]||src[k+8]!==table[t+3])throw Error('Surface round-trip mismatch '+j)
  }
 }
 return {packed,table:new Float32Array(table.buffer),used}
}
