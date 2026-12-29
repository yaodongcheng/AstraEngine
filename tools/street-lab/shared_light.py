"""R6. Pull incident lighting directly from the assembled street shader."""
import re

def span(s,a,b):
    if s.count(a)!=1 or s.count(b)!=1: raise ValueError((a,b))
    return s[s.index(a):s.index(b,s.index(a))]

def integration(patch,local):
    world=None
    def transform(name,src):
        nonlocal world
        if name=='light.js':
            src=patch(src,'uniform sampler2D printMap;','uniform vec4 soleSamples[6]; uniform sampler2D printMap;')
            src=patch(src,span(src,' vec2 ds=vec2(distance(world.xy,steps.xy)',' pixel=vec4(rgb,coverage);'),local('sole-light.glsl'))
            world=src
        if name=='street.js':
            src=patch(src,' __CONTROL__',local('sole-light.js')+'\n const soleSamples=new Float32Array(24)\n __CONTROL__')
            src=patch(src,'hero.roofVP=roof','''hero.roofVP=roof
   sampleSoles(hero,rig,floor13,soleSamples)
   const deck=hero.feet.reduce((n,f)=>n+(floor13.top(f.X,f.Y)?.5:0),0)
   hero.deck=(hero.deck??deck)+(deck-(hero.deck??deck))*(1-Math.exp(-dt/140))
   hero.daylightInputs={matrices,fields,doors,sizes,lightMatrix,haze:conditions.fog,soleSamples,surface}''')
            src=patch(src,'groundUniforms(u)\n','''groundUniforms(u)
    gl.uniform4fv(u['soleSamples[0]'],soleSamples)
''')
        if name!='actor.js':return src

        # Same PCF kernels, near/far split, sun spectrum, door irradiance, sky,
        # GGX, air extinction and display curve. Keep scene and actor in lockstep.
        def take(a,b):return span(world,a,b)
        library=(take('float pcf(', 'uniform vec4 soleSamples[6]')+
                 take('uniform vec4 doors[11]', 'uniform float surfaceRange;')+
                 take('uniform sampler2DShadow side0','// Trace the relief')+
                 take('vec2 opening(', 'vec3 chip('))
        shade=(take(' float facing=dot(sun,N)',' shadow*=cast13')+
               ' shadow*=selfLight;\n float sunlit=shadow*cosine;\n'+
               take(' float bounce=clamp(', ' if(kind==2){\n   sunlit')+
               take(' vec3 skyPos=(roof*',' if(kind==2)indirect*=1.25;')+
               take(' vec3 direct=mix(', ' if(kind==2)albedo=mix')+
               take(' direct*=mix(.02,',' if(kind==6)color*=.78')+
               take(' float mu=max(0.,dot(-V,sun));',' if(kind==6 && puddle'))
        shade=patch(shade,'(kind==6?.51:.49)','.49')
        shade=patch(shade,' vec3 color=albedo*(indirect+direct*sunlit);',' vec3 color=albedo*(indirect+direct*sunlit)+envSpec;')
        shade=patch(shade,' vec3 color=albedo*',local('return-light.glsl')+' vec3 color=albedo*')
        shade=re.sub(r'\bN\b','normalS',shade)
        fragment=local('wear.glsl').replace('__STREET_LIBRARY__',library).replace('__ILLUMINATION__',shade)
        src=patch(src,span(src,' uniform highp sampler2DShadow road,body;', '   float alpha=layer==1'),fragment)
        src=patch(src,'pixel=vec4(pow(max(c,vec3(0)),vec3(.454545)),alpha);','pixel=vec4(rgb,alpha);')
        src=patch(src,span(src,'    gl.uniform3fv(u.air,','   }\n   gl.vertexAttrib4f'),local('wear.js'))
        src=patch(src,'items.push({vao,t:material(x),indices:j.accessors[p.indices],layer})','''// Only the original yoroi layout has calibrated texture groups.
   const yoroi=j.meshes.length===24&&j.materials.length===13
   const group=yoroi?p.material:-1
   items.push({vao,t:material(x),indices:j.accessors[p.indices],layer,group})''')
        src=patch(src,'{vao,t,indices,layer} of items','{vao,t,indices,layer,group} of items')
        return patch(src,'bind(0,texture,t);gl.uniform1i(u.layer,layer)','''if(pass===view)gl.uniform1i(u.groupID,group)
     bind(0,texture,t);gl.uniform1i(u.layer,layer)''')
    return transform
