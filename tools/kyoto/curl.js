// Periodic four-channel value noise. The volumes share one 1 MiB field.
function flameField(gl,bind){
 const texture=gl.createTexture(),data=new Uint8Array(64**3*4)
 let seed=130
 for(let c=0;c<4;c++){
 const field=new Float32Array(64**3)
 for(let n of [4,8,16,32]){
 const size=n-1,weight=.65*Math.pow(4/n,.79)
 const v=Float32Array.from({length:n**3},()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296-.5)
 const get=(x,y,z)=>v[(x&size)+n*((y&size)+n*(z&size))]
 const curve=u=>u*u*(3-2*u)
 const lerp=(a,b,u)=>a+(b-a)*u
 for(let z=0,i=0;z<64;z++)for(let y=0;y<64;y++)for(let x=0;x<64;x++,i++){
 const X=x*n/64,Y=y*n/64,Z=z*n/64
 const u=curve(X%1),w=curve(Y%1),h=curve(Z%1)
 const a=lerp(get(X,Y,Z),get(X+1,Y,Z),u),b=lerp(get(X,Y+1,Z),get(X+1,Y+1,Z),u)
 const d=lerp(get(X,Y,Z+1),get(X+1,Y,Z+1),u),e=lerp(get(X,Y+1,Z+1),get(X+1,Y+1,Z+1),u)
 field[i]+=weight*lerp(lerp(a,b,w),lerp(d,e,w),h)
 }
 }
 for(let i=0;i<field.length;i++)data[4*i+c]=clamp(.5+field[i])*255
 }
 const kind=gl.TEXTURE_3D
 bind(14,kind,texture);gl.texImage3D(kind,0,gl.RGBA8,64,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
 gl.texParameteri(kind,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(kind,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 return texture
}
