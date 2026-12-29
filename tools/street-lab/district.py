"""Optional street scene layer over R7d. Every substitution requires the pinned PC shape."""
def deepen(name,src,patch,local):
    def sub(a,b):
        nonlocal src
        src=patch(src,a,b)
    if name=='house.js':
        src=src.replace('stockOnly?110000','stockOnly?149000').replace('stockOnly?270000','stockOnly?410000')
    if name=='town.js':
        sub(' const {v,idx}=kit.stock()',local('bays.js')+'\n const {v,idx}=kit.stock()')
    if name=='site.js':
        # Bed, water mask and controller all consume the same height samples.
        sub('const z=fade*(','''const bank=pit(-2.78,-32.17,.66,2.41)+pit(2.88,-38.4,.74,1.78)
    +pit(2.85,-10.3,.92,2.04)+pit(-2.8,-46.2,.77,2.14)
  const basin=pit(-1.77,-30.9,.64,1.22)+pit(1.82,-37.8,.62,1.25)
    +pit(-1.95,-43.2,.77,1.53)+pit(.81,-14.56,1.17,.86)
  const z=fade*((.068+.019*grit)*bank-(.088+.021*grit)*basin+''')
    if name=='street.js':
        sub('/Rack$|Chest$/','/Rack$|Chest$|Table$/')
        sub('if(furniture.length>20)','if(furniture.length>24)')
        sub('furniturePos=new Float32Array(80),furnitureAxis=new Float32Array(80)','furniturePos=new Float32Array(96),furnitureAxis=new Float32Array(96)')
        sub("name.endsWith('Rack')?1.62:1.47","name.endsWith('Table')?1.13:name.endsWith('Rack')?1.62:1.47")
        sub(' const page=upload(new Float32Array(v),new Uint32Array(idx))',local('grove.js')+'\n const page=upload(new Float32Array(v),new Uint32Array(idx))')
    if name in ('actor.js','light.js'):
        # Read by both materials, including reflected passes.
        normal='normalS' if name=='actor.js' else 'N'
        sub('vec2 opening(vec3 p, vec3 n){',local('paper.glsl')+'\nvec2 opening(vec3 p, vec3 n){')
        sub(' float dome=.52*openSky+.48*access;', ''' float dome=.52*openSky+.48*access;
 vec4 paper=paperFlux(world,'''+normal+''');''')
        sub(' vec3 direct=mix(',''' indirect+=paper.rgb;
 vec3 direct=mix(''')
        sub(' float extinction=1.-exp', ''' float valley=(1.-smoothstep(1.2,8.,world.z))*(1.-smoothstep(3.,14.,eye.z));
 float dampAir=valley*smoothstep(8.,56.,dist)*(.041+.046*climate.w);
 color=mix(color,mix(skyTint,vec3(.56,.61,.63),.64*climate.x),dampAir*(.41+.59*lightPath));
 float extinction=1.-exp''')
    if name=='actor.js':
        sub(' indirect*=occlusion;', ''' // Backlit cloth catches the sky and skin scatters light at grazing angles.
 float wrap=pow(1.-max(0.,dot(geo,V)),2.)*max(0.,dot(-V,sun))*shadow;
 indirect+=climate.x*(vec3(.154,.091,.053)*wrap*(.72+skin)+
             vec3(.11,.134,.157)*access*(.33+.67*max(geo.z,0.))*(1.-sunlit));
 indirect*=occlusion;''')
    if name=='light.js':
        sub('casePos[20],caseAxis[20]','casePos[24],caseAxis[24]')
        sub('for(int i=0;i<20;i++){\n     vec4 place','for(int i=0;i<24;i++){\n     vec4 place')
        sub('     float along=1.-smoothstep',local('table.glsl')+'\n     float along=1.-smoothstep')
        sub(' vec3 trail=kind==6?', ''' if(kind==7 && slot/32==15){
   float rib=exp(-abs(tex.x-.5)*35.);
   albedo*=.33+.74*tex.y+.18*rib;
   albedo+=vec3(.027,.036,.008)*tex.y*(.4+.6*rib);
 }
 vec3 trail=kind==6?''')
        sub(' if(m==30){',local('awning.glsl')+'\n if(m==30){')
        sub(' vec3 color=albedo*(indirect+direct*sunlit);',local('spill.glsl')+'\n vec3 color=albedo*(indirect+direct*sunlit)+transmitted;')
        sub(' col*=.82+.27*microHeight+.12*relief;', ''' col*=.82+.27*microHeight+.12*relief;
 float bankCover=smoothstep(1.87,3.39,abs(p.x)+.58*ridge+.26*mottle);
 float moss=bankCover*smoothstep(.25,.71,wet+.28*ridge+.19*microHeight)*(1.-puddle);
 col=mix(col,vec3(.19,.205,.116)*(.71+.64*earthColor.r),.66*moss);
 float drying=4.*wet*(1.-wet);
 col*=1.+.18*drying*max(.0,.8-abs(relief)*1.9);
 puddle=mix(puddle,1.,smoothstep(.46,1.,tex.x)*.86);''')
        sub('float fresnel=.10+.63*pow(1.-clamp(V.z,0.,1.),4.);','float fresnel=.145+.72*pow(1.-clamp(V.z,0.,1.),3.3);')
    return src
