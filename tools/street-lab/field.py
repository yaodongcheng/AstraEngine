"""Optional R5 experiment on top of R4. Original input, lights and clocks stay available."""
def refine(name,src,patch,local):
    def sub(a,b):
        nonlocal src
        src=patch(src,a,b)
    def between(a,b,new):
        i=src.index(a)
        j=src.index(b,i)
        sub(src[i:j],new+'\n')
    if name=='street.js':
        sub(' const bed=streetBed(page)',local('verge.js')+'\n const bed=streetBed(page),litter=streetVerge(bed)')
        sub('const render=()=>map.draw(()=>draw(list,cast.loc))','const render=()=>map.draw(()=>{draw(list,cast.loc);draw(litter,cast.loc)})')
        sub('const [tri,calls]=draw(list,u)','''if(stats.msaa)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
   const [tri,calls]=draw(list,u)
   if(stats.msaa)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
   draw(litter,u)''')
        sub('Math.min(32,pixels*.021)','Math.min(42,pixels*.038)')
        sub('stats.reflectionTriangles=draw(silhouettes,u)[0]','stats.reflectionTriangles=draw(silhouettes,u)[0]+draw(litter,u)[0]')
        sub('stats.terrainBytes=bed.mesh.byteLength','stats.terrainBytes=bed.mesh.byteLength+stats.verge.bytes')
    if name=='control.js':
        sub("weather.toggle()\n$('entry').click()",'''weather.toggle()
$('entry').click()
if(params.has('street')){
 reset()
 Object.assign(hero,{x:.36,y:-49.64,angle:Math.PI/2,aim:undefined})
 reframe()
 focal=22;range=4.48;focusZ=1.41;pitch=-.095
}''')
    if name=='street.js':
        sub('uniform sampler2D rgb,arm;', 'uniform sampler2D rgb,arm,displacement;')
        sub('packedValue=vec4(texelFetch(rgb,p,0).rgb,normalLayer?a.g:a.r);', '''vec3 v=texelFetch(rgb,p,0).rgb;
   if(normalLayer)v.b=texelFetch(displacement,p,0).r;
   packedValue=vec4(v,normalLayer?a.g:a.r);''')
        sub('arm=gl.createTexture()', 'arm=gl.createTexture(),heightTex=gl.createTexture()')
        sub('gl.uniform1i(pack.loc.rgb,0);','gl.uniform1i(pack.loc.rgb,0);gl.uniform1i(pack.loc.displacement,2);')
        sub('if(i%2===0)put(1,arm,images[offset+2])','if(i%2===0){put(1,arm,images[offset+2]);put(2,heightTex,images[6+i/2])}')
        sub('gl.deleteTexture(arm);','gl.deleteTexture(arm);gl.deleteTexture(heightTex);')
        sub(' const pass=program(source.vertex', ''' const fields=[[1,0,.75],[-1,0,.75],[0,1,.75],[0,-1,.75]].map(dir=>({
  depth:gpu.shadowMap(gl,1536),matrix:sunShadowMatrix(dir,[0,-20,5],68)
 }))
 const matrices=new Float32Array(fields.flatMap(f=>f.matrix))
 stats.skyDepthBytes=fields.reduce((b,f)=>b+f.depth.size**2*4,0)
 const pass=program(source.vertex''')
        sub('await shadow(overhead,roof);overheadReady=true', '''await shadow(overhead,roof)
    for(const f of fields)await shadow(f.depth,f.matrix)
    overheadReady=true''')
        sub('bind(6,array,surface);gl.uniform1i(u.reliefMap,6)', '''bind(6,array,surface);gl.uniform1i(u.reliefMap,6)
    gl.uniformMatrix4fv(u['apertureVP[0]'],false,matrices)
    for(let i=0;i<4;i++){
      const unit=[0,1,7,8][i]
      bind(unit,tex2,fields[i].depth.texture);gl.uniform1i(u['side'+i],unit)
    }''')
        sub('...conditions,time:t*.001','...conditions,clouds:Math.min(1.,conditions.clouds+.20),time:t*.001')
    if name=='light.js':
        sub('vec3 albedo;float rough,puddle=0.;','vec3 albedo;float rough,puddle=0.,coverage=1.;')
        sub('vec4 leaf=sprig();if(leaf.a<(slot>=128?.23:slot==0?.28:.39))discard;',
            '''vec4 leaf=sprig();
     float threshold=slot>=128?.23:slot==0?.28:.39;
     float halfWidth=clamp(.65*fwidth(leaf.a),.065,.23);
     coverage=smoothstep(threshold-halfWidth,threshold+halfWidth,leaf.a);
     if(coverage<(mirror?.5:.01))discard;''')
        sub('pixel=vec4(rgb,1.);','pixel=vec4(rgb,coverage);')
        sub('if(kind!=2 && world.z<2.4){','if(kind!=2 && world.z<2.4 && !(kind==7&&(slot/32==15||slot/32==19))){')
        sub('puddle=smoothstep(.003,.21,tex.x-.18*relief-.076*mottle)*smoothstep(0.,.06,tex.x);',
            '''float ridge=texture(noiseMap,p*vec2(.21,.098)).z-.5;
 puddle=smoothstep(.017,.35,tex.x-.35*relief-.18*mottle+.48*ridge)*smoothstep(0.,.14,tex.x);
 puddle*=.69+.31*smoothstep(-.12,.08,ridge+relief);''')
        sub('float microWeight(){',local('horizon.glsl')+'\nfloat materialLight=1.;\nfloat microWeight(){')
        between(' vec2 dirtUV=',' float contact=0.;',local('mud.glsl'))
        sub('slope+=grains*.83','slope*=.74;\n slope+=grains*.77')
        sub('N=normalize(N+vec3(slope*(1.-.47*wet),0.));','''float packedMud=clamp(.55+wear*.43-.30*microHeight+.29*film,0.,1.);
 col*=mix(vec3(1.),vec3(.78,.85,.92),packedMud);
 col*=.82+.27*microHeight+.12*relief;
 N=normalize(N+vec3(slope*(1.-.57*wet),0.));''')
        sub('rough=clamp(rough+(earthARM.g-.65)*.42*grains*(1.-puddle),.12,.99);',
            '''rough=clamp(rough+(earthARM.g-.65)*.42*grains*(1.-puddle)-.20*packedMud,.16,.99);''')
        sub('vec3 wood=texture(reliefMap,vec3(woodUV,2)).rgb;', '''float grainHeight;
   vec2 woodDx=dFdx(woodUV),woodDy=dFdy(woodUV);
   vec3 sight=normalize(eye-world);
   woodUV=displaced(woodUV,vec2(dot(sight,vec3(-N.y,N.x,0)),sight.z)*.004,3.,woodDx,woodDy,microWeight(),grainHeight);
   vec3 wood=textureGrad(reliefMap,vec3(woodUV,2),woodDx,woodDy).rgb*(.79+.41*grainHeight);''')
        sub('vec2 grooves=texture(reliefMap,vec3(woodUV,3)).gr*2.-1.;','vec2 grooves=textureGrad(reliefMap,vec3(woodUV,3),woodDx,woodDy).gr*2.-1.;')
        sub('vec2 grainARM=vec2(texture(reliefMap,vec3(woodUV,2)).a,texture(reliefMap,vec3(woodUV,3)).a);','vec2 grainARM=vec2(textureGrad(reliefMap,vec3(woodUV,2),woodDx,woodDy).a,textureGrad(reliefMap,vec3(woodUV,3),woodDx,woodDy).a);')
        sub('float sunlit=shadow*cosine;', 'float sunlit=shadow*cosine*materialLight;')
        sub('vec3(.49,.675,.89)','vec3(.46,.63,.82)')
        sub(local('lighting.glsl'),'''vec2 bay=opening(world,N);
 float access=apertureAt(world+geo*.067,geo);
 float dome=.52*openSky+.48*access;
 indirect*=mix(vec3(.122,.125,.14),vec3(.51,.616,.73),dome);
 indirect+=bay.x*(1.-openSky)*vec3(.36,.29,.20)*(.64+.36*max(sun.z,0.))*(.60+.71*access);
 indirect+=vec3(.047,.032,.019)*(1.-openSky)*(.42+.58*bay.y);
 if(kind==2)indirect*=1.25;''')
        sub('vec3(3.24,2.62,1.86)','vec3(3.87,3.39,2.72)')
        sub('if(kind==2)albedo=mix(albedo,vec3(dot(albedo,vec3(.24,.65,.11))),.13)*.79;',
            'if(kind==2)albedo=mix(albedo,vec3(dot(albedo,vec3(.24,.65,.11))),.29)*.77;')
        between(' color+=direct*sunlit*gloss',' float mu=max', ''' float nv=max(dot(N,V),.001);
 float nh=max(dot(N,H),0.);
 float a2=pow(max(.22,rough),4.);
 float denom=nh*nh*(a2-1.)+1.;
 float distN=a2/(3.14159*denom*denom);
 float k=(rough+1.)*(rough+1.)*.125;
 float mask=4.*(nv*(1.-k)+k)*(cosine*(1.-k)+k);
 float F=.034+.966*pow(1.-clamp(dot(H,V),0.,1.),5.);
 float spec=min(.22,distN*F/max(mask,.001));
 color+=direct*sunlit*spec*(kind==6?.51:.49);
 float coat=pow(1.-rough,2.)*(.08+.92*dome)*(.19+.81*max(0.,N.z));
 color+=vec3(.31,.45,.67)*(.023+.32*fr)*coat;
 if(kind==6)color*=.78+.22*materialLight;''')
        between(' float fog=1.-exp',' // A soft shoulder',local('air.glsl'))
        sub('float fresnel=.14+.7*pow(1.-clamp(V.z,0.,1.),3.);','float fresnel=.10+.63*pow(1.-clamp(V.z,0.,1.),4.);')
        sub('c=(c-.28)*1.045+.28;', '''c=(c-.28)*1.055+.28;
 // Local highlights scatter weakly over dark silhouettes, in display space.
 vec3 glare=vec3(0.);
 for(int j=0;j<12;j++){
   float angle=float(j)*2.4;
   vec2 offset=vec2(cos(angle),sin(angle))*stepUV*(1.+float(j)*1.45);
   vec3 bright=texture(scene,uv+offset).rgb;
   glare+=max(bright-.68,vec3(0.));
 }
 c+=glare*.019;
 c=vec3(.016,.019,.026)+c*vec3(.965,.975,.971);''')
    if name=='actor.js':
        sub('ambient*=mix(vec3(.28,.24,.205),vec3(.82,.89,.96),skylight);',
            'ambient*=mix(vec3(.24,.21,.19),vec3(.54,.68,.84),skylight);')
    if name=='meter.js':
        sub("'模型页 '+stats.pages", "'侧向深度约 '+mb(stats.skyDepthBytes)+' MB','路边细节 '+mb(stats.verge.bytes)+' MB','模型页 '+stats.pages")
    return src
