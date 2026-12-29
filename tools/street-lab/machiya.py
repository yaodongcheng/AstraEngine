"""R9, applied after the R8 layer. Preserve all earlier build modes."""
def renovate(name,src,patch,local):
    def sub(a,b):
        nonlocal src
        src=patch(src,a,b)
    if name=='house.js':
        src=src.replace('stockOnly?149000','stockOnly?190000').replace('stockOnly?410000','stockOnly?520000')
    if name=='town.js':
        sub('function furnish(original,',local('lift.js')+'\nfunction furnish(original,')
        sub(' const {v,idx}=kit.stock()',local('loft.js')+'\n const {v,idx}=kit.stock()')
        sub('1.6:0,0,7.55,0)','1.6:0,0,shops[id-1][0]==="m"?9.51:7.55,0)')
        sub(' const sight=streetSight(',''' trade.raised=liftUpperStorey(pts,idx,groups,models)
 const sight=streetSight(''')
    if name=='street.js':
        sub(' const page=upload(new Float32Array(v),new Uint32Array(idx))',local('lane.js')+'\n const page=upload(new Float32Array(v),new Uint32Array(idx))')
        sub('let adapted=0,previousVP=null',local('room-light.js')+'''
const radiosity=shopLighting(district.shops,sight)
let adapted=0,previousVP=null''')
        sub('stats.sun=sun','''stats.sun=sun
   radiosity.update(sun,daylight,weather.preset.light)
   stats.roomLight={casts:radiosity.casts,peak:Math.max(...radiosity.field)}''')
        sub('hero.daylightInputs={matrices,','hero.daylightInputs={radiance:radiosity.field,matrices,')
        sub("gl.uniform4fv(u['casePos[0]'],furniturePos)", """gl.uniform4fv(u['casePos[0]'],furniturePos)
    gl.uniform3fv(u['radiance[0]'],radiosity.field)""")
        sub('    weight=Math.max(weight,sat((deep+2.6)/4)*sat(9-deep)*sat(5.5-off)*sat(4-eye[2])*(1-.5*forward))','''    const light=radiosity.field[18*i+1]
    const contrast=1/(1+.91*light)
    const glimpse=forward*forward*sat(1.2-off*.21)*sat(1.18-deep*.105)
    const under=sat((deep+3.1)/4.75)
    weight=Math.max(weight,under*under*(3-2*under)*sat(9-deep)*sat(5.5-off)*sat(4-eye[2])*(1-.79*glimpse)*contrast)''')
        sub('const goal=weight*.52*daylight','const goal=weight*.55*daylight')
        sub('goal>adapted?410:215','goal>adapted?566:184')
    if name=='site.js':
        sub('  const z=fade*(','''  // Worn wheel tracks and broken lips along the existing cart route.
  // Fade out before the cross street and the approaches to each shop.
  const lane=segment(y,-44.8,-26.5)+segment(y,-17.5,-8.1)
  const treadEdge=abs(abs(x-route+.027*grit)-.706)
  const rolled=lane*ease(.66,1.02,abs(x))*(.012*ease(.094,.025,abs(treadEdge-.18))-
     .021*ease(.138,.021,treadEdge))*(.87+.29*grit)
  const shoulder=lane*ease(1.42,2.16,abs(x))*ease(3.,2.75,abs(x))
  const z=fade*(rolled+shoulder*(.014*grit+.026*ease(.22,.015,abs(channelDepth-.29)))+''')
    if name=='trail.glsl':
        sub(' float scuff=0.;',' float grooveSize=max(length(dFdx(p)),length(dFdy(p)));\n float scuff=0.;')
        sub('scuff=max(scuff,mark*','''// Dark leading compression and lighter gaps between transverse bindings.
    float binding=smoothstep(.26,.42,abs(fract((local.x+local.y*.22)*42.)-.5));
    mark*=1.-.33*binding*(1.-smoothstep(.004,.022,grooveSize));
    scuff=max(scuff,mark*''')
    if name in ('actor.js','light.js'):
        sub('vec4 paperFlux(',local('bounce.glsl')+'\nvec4 paperFlux(')
        sub('   result=max(result,area*vec4(spill,power));','''   vec3 diffuse=diffuseRoom(i,n,right,axis,x,d,p.z);
   spill=spill*.70+diffuse*(.62+.41*climate.x);
   result=max(result,area*vec4(spill,power));''')
    if name=='actor.js':
        sub("gl.uniform1f(u.deck,a.deck)", """gl.uniform1f(u.deck,a.deck)
    gl.uniform3fv(u['radiance[0]'],a.daylightInputs.radiance)""")
    if name=='light.js':
        sub('slot%32==29?paper.a:.095*climate.x','slot%32==29?paper.a:(world.z>4.6?.21:.095)*climate.x')
        sub(' vec3 trail=kind==6?trail13(world.xy):vec3(0.);',''' vec3 trail=kind==6?trail13(world.xy):vec3(0.);
 vec2 footprints=vec2(dFdx(trail.z),dFdy(trail.z));
 vec3 dp=dFdx(world),dq=dFdy(world);
 if(kind==6 && trail.z>.0){
    vec3 du=cross(dq,N),dv=cross(N,dp);
    float det=dot(dp,du);
    vec3 grad=(du*footprints.x+dv*footprints.y)*sign(det)/max(abs(det),.000001);
    N=normalize(N+.0036*clamp(grad,vec3(-62.),vec3(62.))*(1.-puddle));
    rough=max(.18,rough-.24*trail.z);
 }''')
        sub(' albedo*=1.-.27*trail.z;', ' albedo*=1.-.43*trail.z;')
        sub(' float ridge=texture(noiseMap,p*vec2(.21,.098)).z-.5;', ''' float ridge=texture(noiseMap,p*vec2(.21,.098)).z-.5;
 float edge=1.-smoothstep(.002,.041,abs(level+.003+.015*ridge));
 float washed=clamp(wear*.69+film*.25+edge*.48,0.,1.);
 col=mix(col,col*vec3(.67,.699,.744),washed);
 col+=vec3(.032,.021,.011)*smoothstep(.22,.47,relief)*(1.-washed);
 slope*=1.+.25*edge-.35*wear;''')
        sub('puddle=mix(puddle,1.,smoothstep(.46,1.,tex.x)*.86);','''puddle=mix(puddle,1.,smoothstep(.46,1.,tex.x)*.86);
 float fringe=4.*puddle*(1.-puddle);
 col*=1.-.17*fringe;
 slope+=fringe*.16*earthNormal;''')
    return src

def comparison(html):
    """Reuse the image viewer while explicitly displaying failed route samples."""
    html=html.replace('R8','R9').replace('R7d','R8').replace('r8-metrics','r9-metrics').replace('08　 ·','09　 ·')
    html=html.replace('雨后长街','檐上与街下').replace('布店与陶铺','雨后长街').replace('町屋与街面','高低屋身')
    html=html.replace('前八组是 R8 与 R9 的 171 对实测图，后四组是 R9 常驻与分页的 78 对',
        '前十组是 R8 与 R9 的 185 对实测图，后六组是 R9 常驻与分页的 92 对')
    html=html.replace('<nav>', '''<nav>
<button data-key="facade/streetLine">街边高低</button>
<button data-key="loft/front">上层格栅</button>
<button data-key="loft/endWall">山墙</button>
<button data-key="facade/clothGate">布店门头</button>
<button data-key="facade/doors">后间隔断</button>
<button data-key="loft/rear">反射光</button>
<button data-key="loft/tracks">车辙与沟沿</button>''')
    html=html.replace('<button data-key="survey/ridge">屋脊</button>','').replace('<button data-key="survey/court">院界</button>','')
    html=html.replace('const names={',"const names={facade:'门头与街景',loft:'屋身与地表',")
    html=html.replace('const notes={',"""const notes={
 'facade/streetLine':'七号铺抬高主屋顶。原有下檐、街道轴线、人物尺度保持不变。',
 'loft/front':'看格栅、晾杆与檐下的托梁。上层只做外部结构，未开放上楼。',
 'loft/partition':'此机位被挂布和支架挡住。另见后间隔断。',
 'loft/rear':'门口和街面受光进入室内六面漫反射估算。同组可看正午与黄昏。',
 'loft/tracks':'看沟边嵌石、泥面压痕与水线。车辙起伏与角色共用同一高度场。',""")
    html=html.replace('<p id="tip"></p>', '<p id="tip"></p><p id="audit" style="color:var(--gold)"></p>')
    return html.replace("show('route','4-0-in')","""const fail=data.strictTrackFailures
if(fail.length){
 const mm=Math.max(...fail.map(s=>Math.abs(s.baseEye[2]-s.trialEye[2])))*1000
 $('audit').textContent='连续跑街严格轨迹比对未通过。'+fail.length+' 步有差，最大镜头高度差 '+mm.toFixed(6)+' 毫米。保存的机位已另行逐张对齐。'
}
show('facade','streetLine')""")
