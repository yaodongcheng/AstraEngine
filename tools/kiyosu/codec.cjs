// Kiyosu lossless byte coder. The same integer model runs on both sides.
// Passing a source encodes it, otherwise rebuild size bytes from input.
function code(input,size,source){
 let b=source||new Uint8Array(size),out=[],i=0,z=0,L=0,R=4294967295,X=0
 let N=1<<22,F=N-1,H=new Uint32Array(N),C=new Uint16Array(N),M=new Uint32Array(1<<19)
 let D=new Int16Array(65536),P=new Uint16Array(8193)
 for(let n=0;n<65536;n++)D[n]=Math.round(256*Math.log(((n>>8)+.22)/((n&255)+.22)))
 for(let j=0;j<=8192;j++)P[j]=Math.max(1,Math.min(65535,Math.round(65536/(1+Math.exp((4096-j)/256)))))
 let rows=16,k=new Int32Array(rows),indices=new Int32Array(rows),v=new Int32Array(rows),W=new Int32Array(rows*1024)
 let a=0,b2=0,c=0,d=0,h=0,run=0,ptr=0,match=0,word=0,prior=0,classes=0
 function shift(){X=(X*256+(input[z++]||0))>>>0}
 if(!source)for(let n=0;n<4;n++)shift()
 for(;i<size;i++){
  let hash=h&524287
  if(match<3){ptr=M[hash];match=0
    if(ptr)while(match<255&&match<ptr&&b[i-match-1]===b[ptr-match-1])match++
  }
  M[hash]=i
  k[0]=1;k[1]=a;k[2]=a*256+b2;k[3]=k[2]*256+c;k[4]=h
  k[5]=b2;k[6]=c;k[7]=a*256+c;k[8]=classes;k[9]=word;k[10]=word+Math.imul(prior,61);k[11]=a*32+Math.min(31,run);k[12]=d;k[13]=k[2]*65536+c*256+d
  for(let j=0;j<14;j++)k[j]=Math.imul(k[j]+j*19872109,2654435761)
  let prefix=1,m=match?b[ptr]:0
  for(let bit=7;bit>=0;bit--){
   let T=0,J=(1+a)*rows,K=(257+prefix)*rows,Q=(513+(match?8:0)+bit)*rows
   for(let j=0;j<rows;j++){
    let f
    if(j<14){
     let t=k[j]+Math.imul(prefix,321234983)|0,u=(t^t>>>13)&F
     if(H[u]!==t>>>0){H[u]=t;C[u]=0}
     indices[j]=u
     f=D[C[u]]
    }else f=match?((m>>bit&1)?1:-1)*(j===14?512:Math.min(2048,64*match)):0
    v[j]=f
    T+=f*(W[j]+W[J+j]+W[K+j]+W[Q+j])
   }
   let p=P[Math.max(0,Math.min(8192,4096+Math.round(T/65536)))]
   let mid=L+Math.floor((R-L)*p/65536),x=source?(b[i]>>bit&1):+(X<=mid)
   if(x)R=mid;else L=mid+1
   while((R^L)>>>24===0){
    if(source)out.push(L>>>24);else shift()
    L=L<<8>>>0;R=(R<<8|255)>>>0
   }
   if(x!==(m>>bit&1))match=0
   let err=x*65536-p
   for(let j=0;j<rows;j++){
    let change=(err*v[j]+65536)>>17
    W[j]+=change;W[J+j]+=change;W[K+j]+=change;W[Q+j]+=change
    if(j<14){
     let u=indices[j],w=C[u],n=w>>8,o=w&255
     if(x){n=Math.min(255,n+1);if(o>5)o=4+(o>>2)}
     else{o=Math.min(255,o+1);if(n>5)n=4+(n>>2)}
     C[u]=n*256+o
    }
   }
   prefix=2*prefix+x
  }
  let e=b[i]=prefix&255
  if(match){match++;ptr++}
  run=e===a?run+1:0
  if(e>=65&&e<=122)word=Math.imul(word,71)+e|0
  else if(word){prior=word;word=0}
  classes=classes<<4| (e<=8?e:e>=128?15:e===32?9:e<=47?10:e<=57?11:e<65?12:e<=90?13:14)
  d=c;c=b2;b2=a;a=e
  h=0;for(let j=1;j<=6;j++)h=Math.imul(h,317)+(b[i+1-j]||0)|0
 }
 return source?Uint8Array.from([...out,L>>>24,L>>16&255,L>>8&255,L&255]):b
}
module.exports=code
