"""R10 ground only. Keep PC height sampler, traffic, climate and buildings."""
def resurface(name,src,patch,local):
    def sub(a,b):
        nonlocal src
        src=patch(src,a,b)
    if name=='site.js':
        sub('  const z=fade*(rolled+', '''  // Collapse ruts on the softer outer parts of the carriageway. Preserve
  // the compacted central walk and the approaches to the cross street.
  const washout=lane*ease(.82,1.17,abs(x))*ease(1.98,1.54,abs(x))
  const current=sin(1.96*y+3.3*x)+.47*sin(5.7*y-3*x)+.62*grit
  const slump=ease(-.17,.87,current)*washout
  const fan=slump*(.044*ease(.22,.027,treadEdge)-.018*ease(.135,.018,abs(treadEdge-.177)))
  const bankChips=.014*washout*ease(.24,.07,treadEdge)*speck
  const z=fade*(fan+bankChips+rolled+''')
        sub('weights[at++]=tread*fade','weights[at++]=tread*fade*(1-.82*slump)')
    if name=='street.js':
        sub('gl.RGBA8,1024,1024,4)','gl.RGBA8,1024,1024,6)')
        sub('for(let i=0;i<4;i++){\n   const offset=i<2?0:3','for(let i=0;i<6;i++){\n   const offset=i<2?0:i<4?3:8')
        sub('heightTex,images[6+i/2]', 'heightTex,images[i===4?11:6+i/2]')
        sub('stats.surfaceBytes=4*4*','stats.surfaceBytes=6*4*')
        sub(src[src.index(' function stone(x,y,z,r){'):src.index(' function shoots(x,y,z,scale){')],local('shingle.js')+'\n')
        sub(' const page=upload(new Float32Array(v),new Uint32Array(idx))',local('wash.js')+'\n const page=upload(new Float32Array(v),new Uint32Array(idx))')
        # Break and bury individual faces using the original eight random draws.
        sub('const size=.94+rand()*.15','const size=.78+rand()*.40')
        sub('const k=[.71,1,.96][r]', 'const k=[.79,1,.98][r]')
        sub('z+[h*.86,h*.34,-.058][r]', 'z+[h*(.68+.17*py+.89*(size-.93)),h*.21,-.083][r]')
        sub('h,.056+rand()*.042,d,.024+rand()*.033,.19*(rand()-.5)', 'h-.009,.068+rand()*.056,d,.025+rand()*.043,.35*(rand()-.5)')
    if name=='light.js':
        sub('vec3 earth(inout vec3 N',local('impress.glsl')+'\nvec3 earth(inout vec3 N')
        sub('   rough=.82-.35*wet;', '''   if(m==19 && world.z<.26){
     vec2 rockUV=(world.xy+world.z*vec2(.42,.61))*.91;
     vec4 gritRock=texture(reliefMap,vec3(rockUV,4));
     vec2 facets=texture(reliefMap,vec3(rockUV,5)).rg*2.-1.;
     float edge=smoothstep(.29,.52,length(st-.5));
     vec3 slate=mix(vec3(.233,.24,.239),vec3(.44,.416,.37),rand);
     slate*=clamp(.51+1.46*gritRock.g,.65,1.35)*(.73+.29*gritRock.a);
     c=mix(c,slate,.81)*(.84+.16*N.z-.19*edge)*(1.-.36*wet);
     N=normalize(N+vec3(facets*.63,0.));
   }
   rough=.82-.35*wet;''')
        sub(' const mat2 mudUV=mat2(.43,-.11,.11,.43);',' const mat2 mudUV=mat2(.55,-.141,.141,.55);')
        sub('mudUV*toEye.xy*.042','mudUV*toEye.xy*.032')
        a=src.index(' float washed=clamp(wear')
        b=src.index('\n}',a)
        sub(src[a:b],local('alluvium.glsl'))
        sub('vec3 reflected=textureLod(reflection,pos,0.).rgb;', '''vec2 px=1./vec2(textureSize(reflection,0));
   vec2 w=px*vec2(.57,.68)*(.8+.6*(1.-puddle));
   vec3 reflected=.25*(textureLod(reflection,pos+w,0.).rgb+textureLod(reflection,pos-w,0.).rgb+
     textureLod(reflection,pos+vec2(w.x,-w.y),0.).rgb+textureLod(reflection,pos+vec2(-w.x,w.y),0.).rgb);''')
    return src

def ground_view(html):
    html=html.replace('R9','R10').replace('R8','R9').replace('r9-metrics','r10-metrics')
    html=html.replace('09　 ·　 町屋研究','10　 ·　 地表研究').replace('檐上与街下','雨后泥路')
    html=html.replace('高低屋身','泥路与石沟').replace('雨后长街','高低町屋')
    html=html.replace('前十组是 R9 与 R10 的 185 对实测图，后六组是 R10 常驻与分页的 92 对',
                      '前十一组是 R9 与 R10 的 208 对实测图，后七组是 R10 常驻与分页的 115 对')
    html=html[:html.index('<nav>')]+'''<nav>
<button data-key="soil/tread">脚下泥面</button>
<button data-key="soil/rim">沟石</button>
<button data-key="soil/move0">车辙</button>
<button data-key="soil/water">水线</button>
<button data-key="soil/chips">布店外</button>
<button data-key="soil/crown">积水倒影</button>
<button data-key="soil/shadeWide">树根与落叶</button>
<button data-key="soil/north">北段</button>
<button data-key="soil/crossing">横街</button>
<button data-key="cross/feet">人物脚边</button>
<button data-key="still/walk">南街</button>
<button data-key="route/1-2-in">一号店无路</button>
'''+html[html.index('</nav>'):]
    html=html.replace('const names={',"const names={soil:'地面与移动',")
    html=html[:html.index('const notes={')]+"""const notes={
 'soil/tread':'看泥脊上的碎石、车辙里的湿泥和被踩实的地带。旧鞋印使用表面凹凸近似。另有角色实时留下的短时脚印。',
 'soil/rim':'沟沿石变宽并埋入泥里。边角与泥面仍有穿插。',
 'soil/move0':'连续 12 帧低机位移动。按右方向键逐帧看近处水光和砾石。定步回放只供画面对照。',
 'soil/crossing':'横街沿用原平铺几何，复核材质和碎石分布。未重建横街排水。',
 'soil/shade':'此机位被树干遮挡，补充机位为树根与落叶。',
 'soil/shadeWide':'旧有枫叶近看仍很平，树下的块石有明显折面。',
 'soil/north':'观察外侧泥脊的冲断和回填。中央轮迹仍较规整。',
 'route/1-2-in':'两版均未找到自动进店路线。',
 'full-soil/tread':'同一版本的常驻与分页。'
"""+html[html.index('}\nfunction draw()'):]
    html=html.replace('<button id="both"', '<button id="play" aria-pressed="false">贴地回放</button><button id="both"')
    return html.replace("show('facade','streetLine')","""show('soil','tread');mode(true)
let timer=null
function stop(){
 clearInterval(timer);timer=null
 $('play').setAttribute('aria-pressed','false')
 $('play').textContent='贴地回放'
}
$('play').onclick=()=>{
 if(timer!==null){stop();return}
 const group=series.value.startsWith('full-')?'full-soil':'soil'
 show(group,'move0')
 $('play').setAttribute('aria-pressed','true')
 $('play').textContent='暂停回放'
 let i=0
 timer=setInterval(()=>{
   if(series.value!==group||pose.value!=='move'+i||document.hidden){stop();return}
   if(!document.images[0].complete||!document.images[1].complete)return
   i=(i+1)%12
   pose.value='move'+i
   draw()
 },130)
}
document.addEventListener('visibilitychange',stop)
""")
