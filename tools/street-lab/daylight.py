"""Strict assembly hooks for the existing offline PC renderer. No game writes."""
def inject(name, src, patch, local, pool, encoded, life):
    def sub(old,new):
        nonlocal src
        src=patch(src,old,new)
    def after(old,suffix):
        sub(old,old+'\n'+suffix)
    if name=='town.js':
        sub('base:page(data)','base:page(data,groups)')
    if name=='draw-unit.js':
        sub('range[1],gl.UNSIGNED_INT,range[0]*4','range[1],pg.type,pg.local?0:range[0]*4')
    if name=='street.js':
        after('let baseline=params.has(\'full\')',pool.replace('export ','')+local('pages.js').replace('export ','')+local('residency.js'))
        sub('function page(data){','''function page(data,groups){
 if(groups&&!baseline)return makeResidency(data,groups,stats)''')
        sub(' const vao=gl.createVertexArray(),vb=', ''' return upload(new Float32Array(data,8,nv*9),new Uint32Array(data,8+nv*36,ni),false)
}
function upload(vertices,indices,local=true){
 const vao=gl.createVertexArray(),vb=''')
        sub('new Float32Array(data,8,nv*9),gl.STATIC_DRAW','vertices,gl.STATIC_DRAW')
        sub('new Uint32Array(data,8+nv*36,ni),gl.STATIC_DRAW','indices,gl.STATIC_DRAW')
        sub('vao,byteLength:data.byteLength-8','vao,local,type:indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,byteLength:vertices.byteLength+indices.byteLength')
        sub('pool={stats:','pool=base.pool||{stats:')
        after('bitmap.removeAttribute("src")',local('materials.js').replace('__JPG__',encoded))
        after(' __CONTROL__',local('camera.js'))
        sub(' function shadow(map,matrix){',' async function shadow(map,matrix){')
        sub('  map.draw(()=>draw(list,cast.loc))','''  const render=()=>map.draw(()=>draw(list,cast.loc))
  if(base.shadow)await base.shadow(list,render)
  else render()''')
        for k in ['overhead','farMap','nearMap']:
            sub('shadow('+k+',','await shadow('+k+',')
        sub('frameLoop(t=>','frameLoop(async t=>')
        sub('localMatrix=sunShadowMatrix(sun,center,22);','''localMatrix=sunShadowMatrix(sun,center,22)
    // Whole-texel translation preserves interior samples across cell boundaries.
    for(const i of [12,13])localMatrix[i]=Math.round(localMatrix[i]*1024)/1024
    ''')
        sub('   scene(mirrored,reflectedEye,','''   if(base.prepare)await base.prepare(list,silhouettes,clusters,eye)
   exposure(eye,look,dt)
   scene(mirrored,reflectedEye,''')
        after('select(pass,matrix,t*.001);groundUniforms(u)', '''    bind(6,array,surface);gl.uniform1i(u.reliefMap,6)
    gl.uniform4fv(u['doors[0]'],doors);gl.uniform1fv(u['sizes[0]'],sizes)
    gl.uniform1f(u.surfaceRange,params.has('maxdetail')?500:Math.min(32,pixels*.021))''')
        after('gl.useProgram(end.id)', '''   gl.uniform1f(end.loc.adapt,adapted)
   gl.uniformMatrix4fv(end.loc.currVP,false,camera.matrix)
   gl.uniformMatrix4fv(end.loc.prevVP,false,previousVP||camera.matrix)
   gl.uniform1f(end.loc.historyValid,previousVP?1:0)
   previousVP=camera.matrix''')
        sub('target?.aa?.dispose()', 'if(target)previousVP=null;target?.aa?.dispose()')
        sub('   model.show(camera.matrix,hero,eye)','   if(!firstPerson||fixed)model.show(camera.matrix,hero,eye)')
        after('const res=pool.stats()', '''   active=stats.stream?.pinned||0
   stats.requests=stats.stream?.loads||0''')
        after('canvas.onwebglcontextlost=e=>{e.preventDefault();loop.dispose();fail(Error(\'图形资源丢失，请重新打开并选择低内存启动\'))}', ''' addEventListener('pagehide',e=>{if(!e.persisted){loop.dispose();base.pages?.close();gl.deleteTexture(surface)}})''')
        after("if(!gl)throw Error('浏览器未启用 WebGL 2')",life+'\n sceneLife.attach(gl)')
        sub("canvas.onwebglcontextlost=e=>{", "sceneLife.loop=loop;canvas.onwebglcontextlost=e=>{if(sceneLife.closed)return;")
        sub('if(!e.persisted){loop.dispose();base.pages?.close();gl.deleteTexture(surface)}','base.pages?.close()')
    if name=='control.js':
        after('let guide=null', '''let firstPerson=false
function toggleEye(){
 firstPerson=!firstPerson
 $('eyeLevel').textContent=firstPerson?'随行 V':'平视 V'
 $('eyeLevel').blur()
}
$('eyeLevel').onclick=toggleEye''')
        after("if(e.code==='KeyP')guideShop()", " if(e.code==='KeyV')toggleEye()")
        after('eye=cameraShot.eye;shoulder=cameraShot.shoulder', ''' if(firstPerson&&!fixed){
   eye=[a.x,a.y,floor13(a.x,a.y)+1.62];shoulder=0;focal=22
 }
 stats.firstPerson=firstPerson''')
        after('__LIFT_BIAS__',' if(firstPerson)pitchBias=0;')
        sub('firstPerson=!firstPerson','firstPerson=!firstPerson;reframe()')
    if name=='actor.js':
        sub('uniform vec3 air;', 'uniform vec3 air; uniform highp sampler2DShadow overheadMap; uniform mat4 roofVP;')
        sub('vec3 c=albedo*(ambient+', '''vec3 skyQ=(roofVP*vec4(P+vec3(0.,0.,.18),1.)).xyz*.5+.5;
   float skylight=0.;
   for(int k=0;k<6;k++){
     float theta=float(k)*2.4;
     skylight+=texture(overheadMap,skyQ+vec3(vec2(cos(theta),sin(theta))*.005,-.0005))/6.;
   }
   ambient*=mix(vec3(.28,.24,.205),vec3(.82,.89,.96),skylight);
   vec3 c=albedo*(ambient+''')
        sub('c+=albedo*(.12+.13*day)','c+=albedo*(.04+.07*day)*(.4+.6*skylight)')
        sub('c=mix(c,air,.008*','c=mix(c,air,.0022*')
        after('gl.uniform3fv(u.air,a.sky);gl.uniform1f(u.water,a.water);gl.uniform1i(u.mirror,+mirror)', '''    gl.uniformMatrix4fv(u.roofVP,false,a.roofVP);gl.uniform1i(u.overheadMap,10)''')
    if name=='street.js':
        after('hero.local=localMatrix','   hero.roofVP=roof')
    if name=='light.js':
        after('uniform sampler2D printMap;',local('surface.glsl'))
        after('vec2 p=world.xy;', ''' vec2 dirtUV=mat2(.43,-.11,.11,.43)*p;
 vec3 earthColor=texture(reliefMap,vec3(dirtUV,0)).rgb;
 vec2 earthNormal=texture(reliefMap,vec3(dirtUV,1)).rg*2.-1.;
 vec2 earthARM=vec2(texture(reliefMap,vec3(dirtUV,0)).a,texture(reliefMap,vec3(dirtUV,1)).a);
 float closeUp=microWeight();''')
        after('slope=clod*slope+wear*1.79*(drag.ba-.5);', ''' float grains=closeUp*(1.-.76*growth);
 col*=mix(vec3(1.),clamp((earthColor+.08)*2.5,.43,1.46)*(.66+.39*earthARM.r),.69*grains);
 slope+=grains*.83*mat2(.97,.25,-.25,.97)*earthNormal;''')
        after('rough=mix(clamp(.9-.41*wet-.24*film+.13*relief+.075*coarse,.24,.98),.155,puddle);',
              ' rough=clamp(rough+(earthARM.g-.65)*.42*grains*(1.-puddle),.12,.99);')
        after('rough=.62+.22*g.g;', '''   vec2 woodUV=vec2(st.y,st.x)*vec2(.58,.37)+rand;
   vec3 wood=texture(reliefMap,vec3(woodUV,2)).rgb;
   vec2 grooves=texture(reliefMap,vec3(woodUV,3)).gr*2.-1.;
   vec2 grainARM=vec2(texture(reliefMap,vec3(woodUV,2)).a,texture(reliefMap,vec3(woodUV,3)).a);
   float grainWeight=microWeight()*(stave?.33:.66);
   c*=mix(vec3(1.),clamp(wood*1.6+.16,.42,1.42)*(.63+.42*grainARM.r),grainWeight);
   g.ba+=grooves*.42*grainWeight;
   rough=mix(rough,grainARM.g,grainWeight);''')
        sub('indirect*=mix(.235,.84,openSky);\n if(kind==2)indirect*=1.41;',local('lighting.glsl'))
        sub('if(mu>.24 && dist>1.5)', 'if((mu>.24||bay.y>.01) && dist>1.5)')
        sub('shafts*vec3(.021,.017,.012)*pow(mu,4.)','shafts*vec3(.016,.013,.009)*(pow(mu,4.)+bay.y*.31)')
        sub('fog*.30','fog*.25')
        sub('uniform float history;', 'uniform float history,historyValid,adapt; uniform highp mat4 currVP,prevVP;')
        sub('for(int i=0;i<6;i++){\n    float angle=', 'for(int i=0;i<10;i++){\n    float angle=')
        sub('.15+float(i)*.158','.05+float(i)*.101')
        sub('ao+=max(0.,occ.x+occ.y-.81);','''ao+=max(0.,occ.x+occ.y-.81);
    // Curvature at contact edges, cancelling equal and opposite planar slopes.
    ao+=.30*smoothstep(.008,.135,dz.x+dz.y)*(1.-smoothstep(.14,.4,max(abs(dz.x),abs(dz.y))));''')
        sub('min(.42,.139*ao)','min(.39,.091*ao)')
        sub('result=vec4(mix(c*(1.-.31*dot(p,p)),texture(previous,uv).rgb,history),1.);',local('resolve.glsl'))
    if name=='meter.js':
        sub("'独立文件 '+mb(p.packageBytes)+' MB'", """'独立文件 '+mb(p.packageBytes)+' MB',
         '模型页 '+stats.pages+'   上传 '+stats.requests+'   回收 '+(stats.stream?.evictions||0),
         '模型缓冲 '+mb(stats.resident)+' MB   材质增量 '+mb(stats.surfaceBytes)+' MB'""")
    if name=='ui.html':
        sub('<button id="route">','<button id="eyeLevel">平视 V</button><button id="route">')
        sub('按 G 到商屋门前','V 切换眼高与随行，B 查模型页。按 G 到商屋门前')
    return src
