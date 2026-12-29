// A cart follows one smooth line. Half gauge is constant for the whole pass.
// Allocate spans per metre of road, not per tile or rendered frame.
export function cartSpans(s){
 if(s.width<3.4)return
 let seed=Math.imul(s.a,91387)^Math.imul(s.b,33889)^Math.imul(s.length,71)^3733
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const spans=[],wide=s.width>=6
 for(let t=-16;t<s.length;t+=(wide?3.4:5.8)+r()*4){
   const g=[.425,.545,.655,.805][r()*4|0]
   const L=7+13*r(),max=Math.min(s.width*.5-g-.48,2.08)
   const a=(r()*2-1)*max,b=a+(r()*2-1)*Math.min(2.8,L*.22)
   const f={t,L,g,a,b:Math.max(-max,Math.min(max,b)),phase:r()*6.28,
     load:.48+.62*r(),w:.078+.053*r(),bend:(r()-.5)*Math.min(.95,max)}
   for(let i=Math.max(0,Math.floor(t));i<t+L;i++)(spans[i]??=[]).push(f)
 }
 return spans
}
export function cartLine(f,u){
 return f.a+(f.b-f.a)*u+f.bend*(4*u*(1-u))+.051*Math.sin(9*u+f.phase)
}
// The first mip of the contact layer is unused by the contact shader.
// 8x8 pages of 64x64 samples, aligned to vertices. No new texture allocation.
export function cartAtlas(send){
 const empty=new Uint8Array(64*64*4),slots=[]
 return function(pages,eye){
   const u=Math.round(eye[0]/4),v=Math.round(eye[1]/4)
   for(let j=v-4;j<v+4;j++)for(let i=u-4;i<u+4;i++){
     const data=pages.get(i+j*4096)?.grit.traces,k=(i&7)+8*(j&7)
     if(slots[k]===data)continue
     slots[k]=data
     send((i&7)*64,(j&7)*64,data||empty)
   }
 }
}
