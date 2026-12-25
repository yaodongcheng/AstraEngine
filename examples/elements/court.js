import {createEnvironmentMesh,surfaces as S} from '@astra/engine/environment'
import {createRandom} from '@astra/engine/simulation'

const slate=[.15,.19,.23],black=[.032,.038,.054],wood=[.18,.055,.024]
const brass=[.65,.33,.095],reed=[.58,.34,.135]
export const lamps=[[-5.3,6.3],[5.35,6.03],[-10,.35],[10,.35],[-6.6,-6.1],[6.6,-6.1]]
export function courtyard(){
  const {box,rod,quad,finish}=createEnvironmentMesh()
  const r=createRandom(541).next
  const pole=(x,y,h,r,col,mat=S.timber)=>rod([x,y,0],[x,y,h],r,r,col,mat)
  const plinth=(x,y,z,w,h,col,mat=S.stone)=>box([x,y,z],[w,w,h],col,mat)
  for(const [x,y] of lamps){
    plinth(x,y,.14,.77,.28,slate)
    plinth(x,y,.33,.56,.14,slate)
    pole(x,y,1,.18,slate,S.stone)
    plinth(x,y,1,.75,.16,slate)
    plinth(x,y,1.14,.58,.12,black)
    plinth(x,y,1.52,.45,.68,[3.4,1.48,.42],S.emissive)
    for(const a of [-.23,.23])for(const b of [-.23,.23])plinth(x+a,y+b,1.52,.045,.72,wood,S.timber)
    for(const z of [1.29,1.77])plinth(x,y,z,.49,.033,wood,S.timber)
    plinth(x,y,1.91,.89,.12,black)
    rod([x,y,1.97],[x,y,2.34],.65,.08,slate,S.stone,4)
    rod([x,y,2.34],[x,y,2.56],.09,0,brass,S.metal)
  }
  // Low garden wall with ridged tiled coping, gate posts and timber lattice.
  for(const side of [-1,0,1]){
    const P=(x,y,z)=>side?[side*(12+y),x,z]:[x,9+y,z]
    const beam=(x,z,w,d,h,col,mat,off=0)=>box(P(x,off,z),side?[d,w,h]:[w,d,h],col,mat)
    const count=side?4:6
    for(let j=-count;j<count;j++){
      const x=(j+.5)*3
      beam(x,.49,3,.36,.98,slate,S.stone)
      beam(x,1.06,3,.53,.14,black,S.timber)
      beam(x,1.57,3,.17,1.06,[.15,.087,.056],S.timber)
      for(let i=0;i<14;i++)beam(x-1.45+i*.212,1.58,.06,.245,1,wood,S.timber)
      beam(x,2.17,3,.55,.19,wood,S.timber)
      beam(x,2.36,3,1.04,.16,black,S.tile)
      for(let i=0;i<12;i++)
        rod(P(x-1.4+i*.25,-.58,2.41),P(x-1.4+i*.25,.5,2.63),.094,.1,slate,S.tile)
      beam(x-1.5,1.49,.32,.6,2.98,wood,S.timber)
      beam(x-1.5,.35,.53,.75,.7,slate,S.stone)
      beam(x-1.5,3,.62,.9,.17,black,S.tile)
    }
  }
  for(let i=0;i<125;i++){
    const x=r()*46-23,y=r()*34-17
    if(Math.abs(x)<13&&y<10)continue
    const h=2+r()*6
    pole(x,y,h,.14,wood)
    for(let j=0;j<5;j++)rod([x,y,h*(.23+.14*j)],[x,y,h*(.62+.14*j)],
      h*(.31-.038*j),0,[.02,.08+.05*r(),.08],S.foliage,9)
  }
  for(let j=0;j<580;j++){
    const x=(r()-.5)*24,y=(r()-.5)*18
    if(Math.hypot(x/11,y/8)<.9&&r()<.88)continue
    if(Math.abs(x)>11.25||Math.abs(y)>8.34){
      const s=.1+r()*.38
      box([x,y,.05],[s*1.7,s,s*.78],slate,S.stone,r()*6)
    }
    const a=r()*6,u=.052*Math.cos(a),v=.052*Math.sin(a)
    quad([x-u,y-v,.012],[x+v,y-u,.035],[x+u*2,y+v*2,.024],[x-v,y+u,.04],
      r()<.45?[.62,.17,.02]:[.32,.043,.013],S.foliage)
  }
  return finish()
}
export function pilgrim(){
  const {rod,box,finish}=createEnvironmentMesh()
  const robe=[.039,.18,.24],trim=[.93,.54,.15]
  const layer=(z,h,w,r,col,m=S.woven)=>rod([0,0,z],[0,0,z+h],w,r,col,m,16)
  for(const side of [-1,1]){
    const x=side*.127
    rod([x,0,.06],[x,0,.74],.072,.112,black)
    box([x,-.06,.065],[.16,.28,.13],black)
    rod([side*.21,0,1.37],[side*.37,-.11,1.04],.118,.154,robe,S.woven)
    rod([side*.37,-.11,1.04],[side*.4,-.21,1.09],.076,.061,reed)
  }
  layer(.27,.89,.386,.199,robe)
  layer(.29,.032,.391,.387,trim)
  layer(.99,.42,.19,.273,robe)
  layer(.948,.109,.233,.217,wood)
  layer(.986,.028,.236,.231,trim)
  layer(1.32,.19,.318,.123,[.55,.081,.021])
  layer(1.44,.32,.151,.18,black)
  for(const x of [-.061,.061])box([x,-.153,1.58],[.049,.026,.024],[.56,2.3,2.4],S.emissive)
  layer(1.72,.038,.509,.51,brass)
  layer(1.758,.259,.514,.028,reed)
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    rod([0,0,2.025],[.508*Math.cos(a),.508*Math.sin(a),1.759],.01,.015,brass)
  }
  rod([.4,-.2,.02],[.433,-.2,1.9],.034,.024,brass)
  rod([.433,-.2,1.78],[.433,-.2,1.96],.045,.115,trim)
  rod([.433,-.2,1.96],[.433,-.2,2.22],.119,0,[.35,2.4,3.7],S.emissive,6)
  return finish()
}
