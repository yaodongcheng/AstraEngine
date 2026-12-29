"""R11 follows R10 with local atlas, shoulder cover, filtering and contact."""
def stamp(name,src,patch,local):
    def sub(a,b):
        nonlocal src
        src=patch(src,a,b)
    if name=='site.js':
        sub(' return {mesh,ni,height:',local('depression.js')+'\n return {mesh,ni,submerged,height:')
    if name=='foliage.js':
        sub('   g.drawImage(c,512,512,512,512,1536,0,512,512)',local('maple.js'))
    if name=='street.js':
        sub(' const page=upload(new Float32Array(v),new Uint32Array(idx))',local('windrow.js')+'\n'+local('roots.js')+'\n const page=upload(new Float32Array(v),new Uint32Array(idx))')
        sub('   if(stats.msaa)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)\n   draw(litter,u)','   draw(litter,u)\n   if(stats.msaa)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)')
    if name=='control.js':
        sub('const wet=level-bed.height(foot.X,foot.Y)>.001','''const wet=bed.submerged(foot.X,foot.Y,level)
  const impacts=stats.imprints??={mud:0,water:0,blocked:0}
  if(a.snow>=4||weather.s.ice>=.5)impacts.blocked++
  else if(wet)impacts.water++
  else impacts.mud++''')
    if name=='trail.glsl':
        a=src.index('    float edge=min(toe,heel)')
        b=src.index('\n  }',a)
        sub(src[a:b],local('heel.glsl'))
        sub('float dist=length(d),phase=dist-.64*age;', '''float dist=length(d),phase=dist-.72*age;
    float ring=exp(-phase*phase*244.)*sin(phase*74.);
    slope+=d/(dist+.001)*ring*.36*(1.-smoothstep(.08,.74,age));''')
    if name=='light.js':
        sub('uniform bool soil;', 'uniform bool soil;\n'+local('stamp.glsl'))
        sub('world=p;world.z+=climate.z','''world=p;
   if(climate.z<.001&&uv.x<.06){
      float soft=1.-smoothstep(-.01,.066,p.z);
      world.z+=settle(p.xy,.37+.63*soft);
   }
   world.z+=climate.z''')
        sub('   }else albedo=fitted(N,rough);','''     if(slot>=96&&slot<128){
       float decay=texture(noiseMap,world.xy*.323).r;
       float damp=1.-smoothstep(.008,.096,world.z);
       vec3 autumn=mix(vec3(.185,.113,.055),vec3(.618,.189,.043),t);
       float faded=fract(t*5.44+decay*.39);
       autumn=mix(autumn,vec3(.492,.314,.126),smoothstep(.53,.95,faded));
       vec3 pigment=autumn*(.21+.94*leaf.rgb/max(.38,leaf.a));
       albedo=pow(clamp(pigment,.015,.89),vec3(2.18))*(1.-.38*damp);
       rough=.77-.39*damp;
       N=normalize(N+vec3((tex-.5)*.48,0.));
     }
   }else albedo=fitted(N,rough);''')
        sub('vec2 dx=dFdx(dirtUV),dy=dFdy(dirtUV);','''vec2 dx=dFdx(dirtUV),dy=dFdy(dirtUV);
 float footprint=max(length(dx),length(dy))*1024.;
 float filterScale=1.02+.52*smoothstep(.68,4.2,footprint);
 dx*=filterScale;dy*=filterScale;''')
        sub('vec2 gx=aggregateUV*dFdx(p),gy=aggregateUV*dFdy(p);','vec2 gx=filterScale*aggregateUV*dFdx(p),gy=filterScale*aggregateUV*dFdy(p);')
        sub(' vec3 road=mix(clay,gritColor,crushed);',''' // Fine broken silt at the meeting of compact clay and exposed gravel.
 vec2 finesUV=p*mat2(.94,.83,-.83,.94);
 vec4 fines=textureGrad(reliefMap,vec3(finesUV,4),dFdx(finesUV)*1.5,dFdy(finesUV)*1.5);
 float broken=smoothstep(.19,.61,.42*lip+.47*gravelBand+.33*wash+.26*coarse-.31*compaction);
 float drift=broken*(1.-saturation*.83)*(.49+.24*(fines.a-.5));
 vec3 road=mix(clay,gritColor,crushed);
 road=mix(road,fines.rgb*vec3(.743,.752,.805)*(.46+.61*fines.a),drift);
 road*=1.-.17*broken*film;''')
        sub(' tilt+=compaction*.52*groove*dragLines.x;', ''' tilt+=compaction*.52*groove*dragLines.x;
 float lost=smoothstep(.74,6.,footprint);
 tilt*=1.-.37*lost;''')
        sub(' materialLight=mix(materialLight,1.,max(puddle,.38+.54*crushed));',''' rough=min(.985,rough+.11*lost*(1.-puddle));
 materialLight=mix(materialLight,1.,max(puddle,.46+.47*crushed));''')
        sub('albedo*=1.-.43*trail.z;', '''albedo*=1.-.58*trail.z;
 if(kind==6){
   float damp=1.-smoothstep(-.008,.058,world.z);
   rough=mix(rough,.26,trail.z*(.31+.59*damp));
   albedo*=mix(vec3(1.),vec3(.69,.75,.82),trail.z*damp);
   N=normalize(N+vec3(trail.xy*.21*puddle,0.));
 }''')
        sub('N=normalize(N+.0036*clamp(grad','N=normalize(N+.0054*clamp(grad')
        sub(' if(m==19 && world.z<.26){', ''' if(m==19 && st.x>=3.){
     vec2 uv=vec2(st.x*.58+rand,st.y*.83+sin(st.x*8.+rand)*.031);
     vec4 bark=texture(reliefMap,vec3(uv,0));
     vec2 relief=texture(reliefMap,vec3(uv,1)).rg-.5;
     N=normalize(N+vec3(1.1*relief,0.));
     float wet=1.-smoothstep(.01,.23,world.z);
     rough=.82-.18*wet;
     vec3 c=bark.rgb*mix(vec3(.87,.83,.65),vec3(.60,.68,.46),wet);
     return pow(max(vec3(.02),c*(.59+.52*bark.a)),vec3(2.18));
   }
   if(m==19 && world.z<.26){''')
        sub('   vec3 reflected=.25*(','''   pos+=trail.xy*vec2(.035,.043)*(1.-ice);
   vec3 reflected=.25*(''')
        sub('fresnel*puddle);','''fresnel*puddle);
   float wake=length(trail.xy)*puddle*(1.-ice);
   rgb+=vec3(.22,.265,.29)*wake*climate.x;''')
    return src

def contact_view(html):
    html=html.replace('R10','R11c').replace('R9','R10').replace('r10-metrics','r11c-metrics')
    html=html.replace('10　 ·　 地表研究','11　 ·　 地表研究').replace('雨后泥路','落脚与水纹')
    html=html.replace('高低町屋','雨后泥路').replace('泥路与石沟','落叶与踏痕')
    html=html.replace('前十一组是 R10 与 R11c 的 208 对实测图，后七组是 R11c 常驻与分页的 115 对',
        '前十三组为 R10 与 R11c 共 249 对实测画面，后九组为 R11c 常驻与分页共 156 对')
    html=html.replace('const names={',"const names={heel:'脚边跟拍',footfall:'俯视脚印',")
    html=html.replace('<nav>', '''<nav>
<button data-key="heel/splash10">鞋底入水</button>
<button data-key="heel/mud3">鞋跟压痕</button>
<button data-key="footfall/walk6">俯视行走</button>
<button data-key="footfall/rest">停步回看</button>''')
    html=html.replace('旧有枫叶近看仍很平，树下的块石有明显折面。','树下有半埋根系、蜷曲的叶片与旧有的薄片。原有块石仍有明显折面。')
    html=html.replace('沟沿石变宽并埋入泥里。','沿用 R10 的沟石，观察碎石周围的细泥沉积。')
    html=html.replace('const notes={',"""const notes={
 'heel/splash10':'实走第十次触地。R11c 从洼深判断踩水，波纹随脚落下向外扩散。按下踩水回放可与 R10 同步查看。',
 'heel/mud3':'近看鞋底离开湿泥后的压痕和边缘。只改变短时渲染表面。',
 'footfall/rest':'从南街走过 11 次落脚，R11c 记录到 10 次湿泥和 1 次踩水。',
 'footfall/cleared':'主动按原有的清空按钮，水雪和足迹一起清零。只与旧版同条件的清空帧对照。',""")
    html=html.replace('<button id="play"', '<button id="stepClip" aria-pressed="false">踩水回放</button><button id="play"')
    return html[:html.index("show('soil','tread')")]+"""show('heel','splash10');mode(true)
let timer=null
function stop(){
 clearInterval(timer);timer=null
 for(const id of ['stepClip','play']){
  $(id).setAttribute('aria-pressed','false')
  $(id).textContent=id==='stepClip'?'踩水回放':'贴地回放'
 }
}
function replay(id,modeKey,prefix,first,n,delay){
 const same=$(id).getAttribute('aria-pressed')==='true'
 stop()
 if(same)return
 const m=(series.value.startsWith('full-')?'full-':'')+modeKey
 let i=0
 const name=()=>prefix+(first+i)
 show(m,name())
 $(id).setAttribute('aria-pressed','true')
 $(id).textContent='暂停回放'
 timer=setInterval(()=>{
  if(series.value!==m||pose.value!==name()||document.hidden){stop();return}
  if(!document.images[0].complete||!document.images[1].complete)return
  i=(i+1)%n;pose.value=name();draw()
 },delay)
}
$('stepClip').onclick=()=>replay('stepClip','heel','splash',1,15,165)
$('play').onclick=()=>replay('play','soil','move',0,12,130)
document.addEventListener('visibilitychange',stop)
</script></html>"""
