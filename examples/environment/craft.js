import {surfaces as M} from '../../src/environment.js'
import {layout,vegetation,seaPlane,tree,boulder} from './nature.js'

const {sin,cos,abs,PI}=Math
const wood=[.355,.204,.12],char=[.135,.081,.056],iron=[.134,.13,.133],rope=[.53,.368,.195]
const tint=(c,k)=>c.map(v=>v*k)
const light=(s,position,radius=4,intensity=1)=>s.lights.push({position,radius,color:tint([1,.53,.19],intensity)})
function barrel(s,x,y,z,h){
  const {rod}=s.mesh,w=h*.38
  rod([x,y,z],[x,y,z+h],w,w,wood,M.bark,18)
  for(const f of [.085,.84,.96])rod([x,y,z+h*f],[x,y,z+h*(f+.046)],w+.016,w+.016,iron,M.metal,18)
  for(let j=0;j<13;j++){
    const a=j*PI*2/13,u=x+w*cos(a),v=y+w*sin(a)
    rod([u,v,z],[u,v,z+h],.009,.009,char,M.timber,4)
  }
  s.blocks.push([x,y,w+.21])
}
function coil(s,x,y,z){
  const {rod}=s.mesh
  let last=[x+.07,y,z]
  for(let j=1;j<=125;j++){
    const a=j*.31,r=.07+.0022*j
    const q=[x+r*cos(a),y+r*sin(a),z+.01*sin(.13*j)]
    rod(last,q,.016,.016,rope,M.woven,5)
    last=q
  }
}
function lattice(s,x,y,z,w,h,facing,ink,angle=0){
  const {box}=s.mesh
  const panel=(u,v,a,b,c,d,color,material)=>box(
    [x+cos(angle)*u-sin(angle)*v,y+sin(angle)*u+cos(angle)*v,z+a],[b,c,d],color,material,angle)
  panel(0,0,h/2,w,.035,h,ink,M.emissive)
  const cols=Math.round(w/.203)
  for(let j=0;j<=cols;j++){
    const thick=j%6===0
    panel(w*(j/cols-.5),facing*.034,h/2,thick?.052:.021,.042,h,char,M.timber)
  }
  for(let j=0;j<=9;j++)panel(0,facing*.043,h*j/9,w,.04,j===0||j===9?.095:.024,char,M.timber)
}
function eave(s,x,y,z,w,side,depth=1.45){
  const {rod,quad,box}=s.mesh
  const a=[x-w/2,y,z], b=[x+w/2,y,z]
  const c=[b[0],y-side*depth,z-depth*.29],d=[a[0],c[1],c[2]]
  quad(a,b,c,d,[.28,.272,.25],M.tile)
  box([x,d[1],d[2]-.07],[w,.14,.155],char,M.timber)
  for(let j=0;j<=w;j+=.23){
    const u=a[0]+j
    rod([u,y,z],[u,c[1]-.055*side,c[2]],.052,.052,[.238,.247,.243],M.tile,7)
    rod([u,y,z-.15],[u,c[1],c[2]-.15],.048,.048,wood,M.timber,4)
  }
}
function shop(s,x,y,w,side){
  const {box,rod}=s.mesh, r=s.random
  const h=4.76+r()*.95, paint=tint([.68,.521,.341],.57+r()*.41)
  box([x,y+side*2.6,h*.5],[w,5.18,h],paint,M.stone)
  for(let i=0;i<Math.floor(w/.21);i++){
    const u=x-w/2+.13+.21*i
    box([u,y-side*.026,1.39],[.202,.097,2.78],tint(wood,.65+r()*.37),M.bark)
  }
  for(const f of [-.49,-.18,.18,.49])box([x+w*f,y-side*.13,h*.49],[.158,.21,h],char,M.timber)
  for(const z of [.16,.58,2.39,2.93,h-.22])box([x,y-side*.14,z],[w,.21,.154],char,M.timber)
  box([x,y-side*.52,.16],[w,.91,.22],wood,M.timber)
  lattice(s,x,y-side*.22,.59,w-.43,1.77,-side,[.53,.31,.163])
  lattice(s,x,y-side*.06,h-1.53,w*.68,1.08,-side,[.247,.135,.072])
  eave(s,x,y,h+.16,w+.14,side,1.15)
  eave(s,x,y,3.04,w+.08,side)
  if(r()<.57){
    const indigo=r()<.5?[.106,.171,.216]:[.459,.137,.072]
    for(let j=0;j<5;j++)box([x+(j-2)*.51,y-side*.71,1.987],[.495,.047,.77],indigo,M.woven)
    rod([x-1.5,y-side*.71,2.43],[x+1.5,y-side*.71,2.43],.04,.04,char,M.timber)
  }
  const u=x+w*.41,v=y-side*.94
  rod([u,v,2.12],[u,v,2.64],.024,.024,char)
  rod([u,v,1.76],[u,v,2.21],.176,.181,[1,.366,.125],M.emissive,14)
  for(let j=0;j<=6;j++)rod([u,v,1.74+j*.076],[u,v,1.756+j*.076],.184,.184,char,M.timber,14)
  if(abs(x)<13)light(s,[u,v-side*.13,1.93],3.8,1.94)
  if(r()<.7)barrel(s,x-w*.4,y-side*1.17,0,.67+r()*.32)
}
export function town(){
  const s=layout(529),{box,rod,quad}=s.mesh
  s.layers=vegetation(false)
  s.bounds=[-32,32,-3.65,3.05];s.extent=39
  box([0,0,-.33],[164,116,.65],[.405,.307,.224],M.soil)
  for(let i=-6;i<=6;i++){
    shop(s,i*6.89,4.31,6.87,1)
    if(abs(i)>2)shop(s,i*6.89,-4.84,6.87,-1)
  }
  for(let j=0;j<590;j++){
    const x=s.random()*69-34.5,y=s.random()*7.4-3.7,r=.026+s.random()*.061
    boulder(s,x,y,r,r*.36,[.324,.264,.187])
  }
  for(let j=-55;j<=55;j++){
    const x=.32*j
    box([x,-4.78,1.47],[.314,.18,2.94],tint(wood,.6+.27*s.random()),M.bark)
  }
  for(const z of [.21,2.72,3.03])box([0,-4.63,z],[35.52,.19,.16],char,M.timber)
  for(const sign of [-1,1]){
    box([sign*2.52,-4.48,2.28],[.35,.43,4.56],char,M.timber)
    box([sign*2.52,-4.48,.28],[.55,.62,.56],iron,M.stone)
    box([sign*1.19,-4.6,1.53],[2.345,.18,3.06],wood,M.timber)
    for(const z of [.47,1.57,2.64]){
      box([sign*1.19,-4.42,z],[2.35,.12,.142],char,M.timber)
      for(const u of [.37,2.13])rod([sign*u,-4.32,z],[sign*u,-4.37,z],.05,.05,iron,M.metal)
    }
  }
  for(const z of [3.14,4.21])box([0,-4.5,z],[6.52,.47,.26],char,M.timber)
  eave(s,0,-4.68,4.74,7.12,-1,1.24)
  for(let j=0;j<35;j++){
    const x=s.random()*62-31,y=-6-s.random()*8
    tree(s,x,y,6+5*s.random(),{leafy:true,detail:j<6,lean:.21})
  }
  for(const dir of [-1,1]){
    const top=(u,v)=>1.2+u*(.32+.12*sin(.22*v)+.05*cos(.63*v)+.14*cos(.18*u+.07*v))
    const point=(u,v)=>[dir*(47+u),v,top(u,v)]
    for(let j=0;j<42;j++)for(let i=0;i<16;i++){
      const y=j*2-42,u=i*2
      quad(point(u,y),point(u+2,y),point(u+2,y+2),point(u,y+2),
        tint([.136,.194,.08],.75+.27*s.random()),M.matte)
    }
    s.height=(x,y)=>top(abs(x)-47,y)
    for(let j=0;j<118;j++){
      const y=s.random()*48-24,u=s.random()*23
      tree(s,dir*(47+u),y,3+s.random()*4.7,{leafy:true,detail:false})
    }
    s.height=()=>0
    box([dir*47,0,.62],[.32,78,1.3],wood,M.bark)
  }
  barrel(s,-2.09,3.04,0,1.04);barrel(s,-2.83,2.89,0,.76)
  coil(s,-1.26,2.87,.028)
  return s
}

export function hall(){
  const s=layout(212),{box,rod}=s.mesh
  s.bounds=[-5.02,2.27,-4.06,1.63]
  s.extent=10;s.eye=1.29
  for(let i=0;i<5;i++)for(let j=0;j<7;j++){
    const x=-4.75+i*1.76,y=-3.93+j*.91
    box([x,y,-.057],[1.748,.9,.11],tint([.764,.653,.429],.84+.145*s.random()),M.woven)
    box([x,y-.445,.002],[1.75,.044,.008],[.078,.094,.073],M.woven)
    box([x-.867,y,.002],[.038,.91,.008],char,M.woven)
  }
  const plaster=[.63,.478,.315]
  for(const y of [-4.41,2.01]){
    box([-1.2,y,1.7],[8.99,.13,3.46],plaster,M.stone)
    for(const z of [.094,2.85,3.32])box([-1.2,y+.085, z],[9,.31,.15],char,M.timber)
    for(let i=0;i<5;i++)lattice(s,-4.75+i*1.76,y+(y>0?-.12:.12),.18,1.72,2.57,y>0?-1:1,[.58,.244,.083])
  }
  for(const x of [-5.62,3.08]){
    box([x,-1.16,1.7],[.16,6.56,3.43],plaster,M.stone)
    for(const z of [.18,.99,2.91,3.39])box([x,-1.16,z],[.33,6.55,.15],char,M.timber)
    for(let j=0;j<5;j++)box([x,-4.3+j*1.54,1.66],[.35,.145,3.32],char,M.timber)
    if(x<0)for(let j=0;j<3;j++)lattice(s,x+.19,-3.28+2.02*j,.23,1.99,2.56,-1,[.51,.236,.092],PI/2)
  }
  box([-1.2,-1.17,3.52],[9.1,6.69,.15],wood,M.timber)
  for(let j=0;j<7;j++)box([-5.49+1.387*j,-1.15,3.33],[.157,6.57,.23],char,M.timber)
  for(const [x,y,h] of [[2.19,1.21,1.11],[-4.67,-3.46,1.26],[-.97,-.87,.26]]){
    box([x,y,.037],[.33,.33,.074],char,M.timber)
    rod([x,y,.03],[x,y,h],.027,.022,iron,M.metal)
    rod([x,y,h],[x,y,h+.053],.113,.156,iron,M.metal,16)
    rod([x,y,h+.05],[x,y,h+.14],.024,.036,[1,.631,.132],M.flame)
    rod([x,y,h+.14],[x+.023,y,h+.243],.036,0,[1,.409,.059],M.flame)
    light(s,[x,y,h+.24],4.18,2.25)
    s.blocks.push([x,y,.34])
  }
  box([-3.66,-2.36,.335],[2.11,.954,.093],wood,M.timber)
  for(const x of [-4.53,-2.79])for(const y of [-2.72,-2])box([x,y,.16],[.1,.1,.32],char,M.timber)
  s.blocks.push([-3.65,-2.36,1.17])
  box([-3.63,-2.34,.391],[.76,.38,.014],[.87,.79,.606],M.woven,.16)
  return s
}

export function ship(){
  const s=layout(727),{box,rod,quad}=s.mesh
  s.bounds=[-8.8,11.9,-3.22,3.22];s.extent=23;s.eye=1.69
  seaPlane(s,-1.82)
  for(let j=-13;j<=13;j++){
    for(let i=-2;i<=2;i++){
      const x=i*5.4+(j%2)*1.19
      box([x,j*.287,-.093],[5.393,.281,.18],tint(wood,.68+.36*s.random()),M.timber)
      for(const k of [-1,1])rod([x+k*2.52,j*.287,-.01],[x+k*2.52,j*.287,.002],.024,.024,iron,M.metal,6)
    }
  }
  for(const x of [-9,-6,-2,3,7,10])box([x,0,.026],[.148,7.69,.064],wood,M.timber)
  // Real diamond apertures let the sea show through along both sides.
  for(const dir of [-1,1]){
    const y=dir*3.76
    for(const z of [.091,.819])box([1.44,y,z],[23.61,.175,.164],char,M.timber)
    for(let j=0;j<30;j++){
      const x=-10.3+j*.785
      box([x,y,.45],[.15,.11,.59],wood,M.timber)
      const p=(a,b)=>[x+a,y,b]
      for(const v of [0,.393]){
        const low=v===0?0:.22,high=.22-low
        quad(p(v,.13),p(v+.393,.13),p(v+.393,.45-high),p(v,.45-low),wood,M.timber)
        quad(p(v,.45+low),p(v+.393,.45+high),p(v+.393,.78),p(v,.78),wood,M.timber)
      }
    }
  }
  for(const x of [-10.24,13.11])box([x,0,.436],[.19,7.69,.88],wood,M.timber)
  for(const x of [3.84,-8.16]){
    const h=x>0?13:7
    for(const y of [-.43,.43]){
      rod([x,y,0],[x,y,h],.136,.107,wood,M.bark,12)
      s.blocks.push([x,y,.45])
      for(const k of [-7,-3,1,4,8,12])rod([x,y,h-.28],[k,Math.sign(y)*3.76,.89],.018,.018,char,M.timber,5)
    }
    box([x,0,h-.52],[.28,2.16,.24],char,M.timber)
    if(x<0)continue
    rod([x,-5.3,10.93],[x,5.3,10.93],.136,.136,wood,M.timber)
    rod([x+1.26,-5.1,8.82],[x+1.26,5.1,8.82],.089,.089,wood,M.timber)
    for(let j=0;j<8;j++){
      const y=-4.98+j*1.243
      quad([x,y,10.93],[x,y+1.243,10.93],[x+1.26,y+1.243,8.82],[x+1.26,y,8.82],
        j%2?[.58,.54,.43]:[.248,.238,.195],M.woven)
      rod([x+1.26,y,8.82],[x,y,11.05],.032,.032,char,M.timber)
    }
  }
  barrel(s,2.82,-2.11,0,.81);barrel(s,3.62,-2.1,0,.78)
  coil(s,1.97,-1.04,.035);coil(s,-3.4,1.87,.037)
  for(let j=0;j<17;j++){
    const x=45+j*5,y=57+sin(j*.32)*8
    s.height=()=>-2.1
    boulder(s,x,y,7+s.random()*4,1.8+s.random()*2.9,[.12,.176,.149])
  }
  s.height=()=>0
  return s
}
