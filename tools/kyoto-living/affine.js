// Pack a scratch frame in place after all CPU consumers have finished.
// Rows begin with seven RGBA instance attributes. The fourth component of
// each basis column carries one translation, including for unrolled cloth.
// Only xyz is used by position and normal skinning. No quantization.
export function packAffine(data,rows,n){
 const width=28+n*16
 let k=0
 for(let r=0;r<rows;r++){
  let i=r*width
  if(r)data.copyWithin(k,i,i+28)
  i+=28;k+=28
  for(let b=0;b<n;b++,i+=16,k+=12){
   data[k]=data[i];data[k+1]=data[i+1];data[k+2]=data[i+2];data[k+3]=data[i+12]
   data[k+4]=data[i+4];data[k+5]=data[i+5];data[k+6]=data[i+6];data[k+7]=data[i+13]
   data[k+8]=data[i+8];data[k+9]=data[i+9];data[k+10]=data[i+10];data[k+11]=data[i+14]
  }
 }
 return k
}
export function affineBones(){
 return `mat4 bone(int i){
  int n=7+i*3;
  vec4 x=readRow(n),y=readRow(n+1),z=readRow(n+2);
  return mat4(vec4(x.xyz,0.),vec4(y.xyz,0.),vec4(z.xyz,0.),vec4(x.w,y.w,z.w,1.));
 }`
}
