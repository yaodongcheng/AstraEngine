// Moisture follows the resident, independent of camera distance. Coarse
// ticks and close-up ticks integrate the same bounded reservoir in seconds.
export function coveredCoat(a){
 if(a.underCover||a.bedding)return true
 // A proprietor has a permanent workplace but no visitor 'inside' flag.
 // Use the same local floor limits as district.rememberRoom, including the
 // approach while a visitor crosses the threshold. No front-door teleports.
 const b=a.arriveShop||a.inside||(a.rank===0?a.biz:null)
 if(!b)return false
 if(!(b.s>0))return !!a.inside
 const dx=a.x-b.x,dy=a.y-b.y
 const u=(dx*b.c-dy*b.v)/b.s,v=(-dx*b.v-dy*b.c)/b.s
 return Math.abs(u)<4.4&&v>=-4.7&&v<=5.5
}

export function dampen(a,dt,rain){
 const clean=v=>Number.isFinite(v)?Math.min(1,Math.max(0,v)):0
 const t=Math.max(0,Math.min(.5,dt))
 const coat=clean(a.wetCoat),hem=clean(a.wetHem),mud=clean(a.mudHem)
 if(!rain&&!coat&&!hem&&!mud){
  if(a.wetCoat||a.wetHem||a.mudHem)a.wetCoat=a.wetHem=a.mudHem=0
  return
 }
 const inside=coveredCoat(a)
 const open=clean(a.parasol?.open)
 const exposed=rain&&!inside
 const mix=(v,end,k)=>{
  const out=v+(end-v)*(1-Math.exp(-k*t))
  return out<.00012?0:out
 }
 // An umbrella intercepts overhead rain better than roadside splash.
 // Clothes already wet still need air circulation to dry under cover.
 const target=exposed?1-.946*open:0
 const breeze=Math.min(1,Math.max(0,a.speed||0)*.68)
 a.wetCoat=mix(coat,target,target>coat?.165:.013+.020*breeze)
 const lower=exposed?.82-.38*open:0
 a.wetHem=mix(hem,lower,lower>hem?.094:.010+.015*breeze)
 a.mudHem=mix(mud,0,exposed?.010:a.bedding?.11:.0016)
}

// Called from the actual sole trace, after collision, bridge and ice tests.
// WaterWeight belongs to the original city soil and remains location-specific.
export function muddyStep(a,depth,water,deck){
 if(deck>0||coveredCoat(a)||!(depth>.001&&water>2))return false
 const stride=Math.min(1,Math.max(0,(a.speed||0)/1.52))
 if(stride<.075)return false
 const strength=Math.min(1,depth/.024)*Math.min(1,water/9)*stride
 const wet=Math.min(1,Math.max(0,a.wetHem||0)),mud=Math.min(1,Math.max(0,a.mudHem||0))
 a.wetHem=wet+(1-wet)*strength*.62
 a.mudHem=mud+(1-mud)*strength*.29
 return true
}

// One exactly representable Float32. Restore the portrait selector before
// the existing atlas branch. No palette row, sampler or separate draw added.
export function packWeathering(face,a){
 const level=x=>Number.isFinite(x)?Math.min(127,Math.max(0,Math.round(x*127))):0
 return face+8*level(a.wetCoat)+1024*level(a.wetHem)+131072*level(a.mudHem)
}

export function weatheringGLSL(source,splash=false){
 const change=(a,b)=>{
  const i=source.indexOf(a)
  if(i<0||i!==source.lastIndexOf(a))throw Error('Rain material hook changed '+a)
  source=source.replace(a,()=>b)
 }
 change('in vec3 P,N,dyed;', 'in vec3 P,N,dyed; in vec4 soak;')
 change('vec3 color=pow(max(c,vec3(.02)),vec3(2.16))*(amb+direct*max(dot(n,sun),0.))*(1.-.19*weather.w*open)+gloss*spec*direct;',`
  float rainShade=.19*weather.w*open;
  vec3 waterFilm=vec3(0.);
  bool clothFibre=(part==0||part==30||part==39||part==31)&&soak.w<4.;
  bool skinSurface=part==3||part==16||part==20||part==14||part==15;
  bool strand=(part>=10&&part<=13)||part==36;
  if(clothFibre||skinSurface||strand){
   float lower=clothFibre?1.-smoothstep(.16,.65,soak.w):0.;
   float amount=mix(soak.x,soak.y,lower);
   float sediment=soak.z*lower;
   rainShade=0.;
   if(amount+sediment>.001){
    // Coordinates on the cloth stay fixed when a resident turns, bends
    // or moves between the main view and its water reflection.
    float side=clamp(n.z*.52+.56,.18,1.);
    float viewRim=1.-clamp(dot(n,v),0.,1.);
    float dampGrain=sin(uv.x*39.+sin(uv.y*51.))*sin(uv.y*27.+uv.x*9.);
    float surface=clamp(amount*(.81+.19*side)+.09*dampGrain*amount*(1.-amount),0.,1.);
    if(clothFibre){
     rainShade=.35*surface;
     if(sediment>.002){
      float spatter=sin(119.*uv.x+sin(157.*uv.y))*sin(93.*uv.y+sin(109.*uv.x));
      float edge=.058+.31*sediment+.061*dampGrain;
      float marks=1.-smoothstep(edge-.055,edge+.034,soak.w-.043*spatter);
      vec3 earth=mix(vec3(.348,.261,.179),vec3(.242,.176,.126),amount);
      c=mix(c,earth,marks*min(.73,1.75*sediment)*(.81+.19*spatter));
     }
    }else rainShade=surface*(strand?.302:.067);
    float glint=surface*(clothFibre?.019:strand?.028:.042);
    gloss+=glint*side;
    waterFilm=amb*vec3(.61,.81,1.)*glint*viewRim*viewRim*(.28+.72*open);
   }
  }
  vec3 color=pow(max(c,vec3(.02)),vec3(2.16))*(amb+direct*max(dot(n,sun),0.))*(1.-rainShade)+gloss*spec*direct+waterFilm;`)
 if(splash){
  change('in vec4 soak;', 'in vec4 soak; in vec2 bindXY;')
  change('bool clothFibre=(',`float mudPixel=length(fwidth(vec3(bindXY,soak.w)));
  bool clothFibre=(part==1||part==2||part==6||`)
  const start=source.indexOf('float spatter='),end=source.indexOf('\n     }',start)
  if(start<0||end<0)throw Error('No sediment hook')
  // Droplets are in metres on the bind mesh. Use two overlapping cell
  // scales, avoid dependence on atlas orientation and fade below a pixel.
  change(source.slice(start,end),`vec2 soilUV=vec2(bindXY.x+.73*bindXY.y,soak.w+.11*bindXY.y);
      float tide=.043+.17*sediment+.021*sin(soilUV.x*33.+sin(soilUV.y*51.));
      float film=1.-smoothstep(tide-.062,tide+.048,soak.w);
      float dots=0.;
      for(int j=0;j<2;j++){
       float freq=j==0?24.:53.;
       vec2 xy=soilUV*freq+float(j)*3.69;
       vec3 h=fract(floor(xy).xyx*vec3(.1031,.1030,.0973));
       h+=dot(h,h.yzx+33.33);
       h=fract((h.xxy+h.yzz)*h.zyx);
       vec2 delta=fract(xy)-.18-.64*h.xy;
       float r=.036+.189*h.z*h.z;
       float aa=clamp(.48*mudPixel*freq,.016,.25);
       dots=max(dots,(1.-smoothstep(r-aa,r+aa,length(delta*vec2(1.,.73))))*(1.-smoothstep(.51,1.08,aa*3.9)));
      }
      float edge=1.-smoothstep(tide+.06,tide+.29,soak.w);
      vec3 earth=mix(vec3(.491,.378,.277),vec3(.344,.248,.162),amount);
      c=mix(c,earth,min(.83,sediment*1.33)*(.74*film+(1.-.56*film)*dots*edge));`)
 }
 return source
}
