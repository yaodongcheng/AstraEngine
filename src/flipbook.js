// Top-left origin, row-major order. Rectangles address texel centres, excluding gutters.
export function createFlipbook({columns,rows,frames,fps,width,height,padding=0,loop=null}) {
  if(![columns,rows,frames,width,height].every(x=>Number.isSafeInteger(x)&&x>0)||
     !Number.isSafeInteger(padding)||padding<0||!Number.isFinite(fps)||fps<=0||
     width%columns||height%rows||frames>columns*rows||frames>65536)
    throw new RangeError('flipbook layout')
  const w=width/columns,h=height/rows
  if(2*padding>=Math.min(w,h))throw new RangeError('flipbook padding')
  if(loop!==null&&(!Array.isArray(loop)||loop.length!==2||!loop.every(Number.isSafeInteger)||
     loop[0]<0||loop[0]>=loop[1]||loop[1]>frames))throw new RangeError('flipbook loop')
  const [first,end]=loop??[0,frames]
  const next=i=>i+1<end?i+1:loop?first:i
  function rect(i,out=new Float32Array(4)){
    if(!Number.isInteger(i)||i<0||i>=frames||out.length<4)throw new RangeError('flipbook rect')
    out[0]=((i%columns)*w+padding+.5)/width
    out[1]=(Math.floor(i/columns)*h+padding+.5)/height
    out[2]=(w-2*padding-1)/width
    out[3]=(h-2*padding-1)/height
    return out
  }
  function sample(seconds,out={}){
    let t=seconds*fps
    if(!Number.isFinite(seconds)||seconds<0||!Number.isFinite(t))throw new RangeError('flipbook time')
    out.done=!loop&&t>=frames
    if(t>=end)t=loop?first+(t-first)%(end-first):end-1
    out.a=Math.floor(t)
    out.b=next(out.a)
    out.mix=out.a===out.b?0:t-out.a
    return out
  }
  return Object.freeze({rect,sample,duration:loop?Infinity:frames/fps,frameWidth:w-2*padding,frameHeight:h-2*padding})
}
