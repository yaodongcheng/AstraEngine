// 460 binary bytes fit in 461 base-253 digits. Exclude NUL, CR and '<'
// from the non-executing script to keep the Windows-1252 HTML carrier safe.
function encode253(buf){
 let digits=[]
 for(let i=0;i<buf.length;i+=460){
  let n=Math.min(460,buf.length-i),d=new Uint8Array(n+1)
  for(let j=0;j<n;j++){
   let a=buf[i+j]
   for(let k=0;k<j+2;k++){
    a+=256*d[k];d[k]=a%253;a=a/253|0
   }
   if(a)throw Error('base overflow')
  }
  for(let x of d.reverse())digits.push(x+1+(x>=12)+(x>=58))
 }
 return Buffer.from(digits)
}
function decode253(s,n){
 let b=new Uint8Array(n),u=new Uint16Array(65536),p=0
 let m=new TextDecoder('windows-1252').decode(Uint8Array.from({length:256},(_,i)=>i))
 for(let x=1;x<256;x++)u[m.charCodeAt(x)]=x-1-(x>13)-(x>60)
 for(let i=0;i<n;i+=460){
  let d=Math.min(460,n-i)
  for(let j=0;j<=d;j++){
   let a=u[s.charCodeAt(p++)]
   for(let k=i+d-1;k>=i+d-j;k--){
    a+=253*b[k];b[k]=a;a>>=8
   }
   if(j<d)b[i+d-1-j]=a
  }
 }
 return b
}
module.exports={encode253,decode253}
