// The fitting camera is at a known angle in the local head frame.
// All events return to rest before the time wraps, including the gaze.
export function shijoPortraitActing(seconds,angle){
 const t=((seconds%7.6)+7.6)%7.6
 const ease=(a,b)=>{
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return x*x*(3-2*x)
 }
 const envelope=(a,b,c,d)=>ease(a,b)-ease(c,d)
 const breath=Math.sin(t*Math.PI/3.8)
 const meet=envelope(.44,.63,5.74,6.02)
 const tilt=envelope(.72,1.73,4.27,5.88)
 const glance=envelope(3.1,3.24,3.62,3.83)
 const smile=envelope(.84,2.15,3.08,4.68)
 const soften=envelope(3.92,4.56,5.08,6.25)
 const nod=envelope(5.52,5.96,6.16,7.05)
 const blink=envelope(.269,.371,.414,.568)+envelope(3.625,3.714,3.747,3.907)+envelope(5.797,5.91,5.954,6.138)
 const target=Math.max(-.72,Math.min(.72,-angle*2.75))
 return {
  status:'顾盼',blink,smile:.116+.31*smile+.179*soften,jaw:0,
  gaze:target*(.29+.71*meet)-(.30+.15*Math.min(0,target))*glance+.018*breath,
  lift:-.081+.15*meet-.15*glance-.26*nod,
  pitch:.013*breath-.043*nod+.026*soften,roll:.046*tilt-.019*nod,
  squeeze:.048*tilt+.159*smile+.073*soften,
  wide:.077*envelope(.52,.78,.87,1.37),inner:.044*soften,
  brow:.109*envelope(.49,.82,1.04,1.75),skew:.079*tilt,
  question:.091*tilt,frown:0
 }
}
