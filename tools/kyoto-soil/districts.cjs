// Keep the gallery height, traversal masks and all existing terrain buffers.
module.exports=({local,before,change,text})=>{
 before('function soilChunk(i,j,network,bed){',local('strand.js').replace('export function','function'))
 before(' const nv=v.length/9,ni=idx.length',` const shore=shoreLitter(X,Y,bed,add,idx)
 rocks+=shore.stones`)
 change('return {data,ni,ridge,leaves,rocks}', 'return {data,ni,ridge,leaves,rocks,blades:shore.blades,shingle:shore.stones}')
 change('const {data,ni,rocks,leaves,ridge}=soilChunk','const {data,ni,rocks,leaves,ridge,blades,shingle}=soilChunk')
 change('gpu,ni,rocks,leaves,ridge})','gpu,ni,rocks,leaves,ridge,blades,shingle})')
 change('m.rocks=m.leaves=m.ridge=0','m.blades=m.shingle=m.rocks=m.leaves=m.ridge=0')
 change('m.ridge+=a.ridge','m.ridge+=a.ridge;m.shingle+=a.shingle;m.blades+=a.blades')
 before(' const waterWeight=sceneLife.hold(',` const coast=sceneLife.hold(new Uint8Array(n))
 for(let i=0;i<n;i++)coast[i]=Math.round(clamp((v[i*9+7]+1.92)*128,0,255))`)
 const s=text(),h=s.indexOf(' function height(x,y){'),w=s.indexOf(' function wetAt(x,y){',h)
 if(h<0||w<h)throw Error('missing ground sampler')
 before('  // Keep positions',s.slice(h,w).replace('function height(x,y){','function bank(x,y){const h=(a,b)=>coast[b*W+a]/8-16;'))
 change('return {mesh,ni,height,tiles,wetAt,blocked:', 'return {mesh,ni,height,tiles,wetAt,bank,blocked:')
 before('   albedo=pow(c*(.62+.68*g.r)',`
   if(slot==6)c=mix(vec3(.266,.253,.219),vec3(.528,.461,.354),tex.y)*(.94+.19*g.g);
   if(slot==7)c=mix(vec3(.231,.213,.092),mix(vec3(.396,.448,.174),vec3(.57,.478,.204),tex.y),smoothstep(.001,.18,track));`)
 change('   rough=.79+.15*g.g;', '   rough=slot==6?.32+.33*g.g:.79+.15*g.g;')
 before('function streetBed(page){',local('banks.js').replace('export function','function'))
 before('const {xs,ys}=kyGrid()', 'const edgeMetres=pondDistance(city.water.slice(waterside.length))')
 change('v[pos+7]=drain;v[pos+8]=tread',`const edge=edgeMetres(x+211,260-y)
   v[pos+7]=edge<16?Math.min(.08,edge/16-.92):drain
   v[pos+8]=tread`)
 before(' if(kind==2){\n   sunlit=shadow*',`
 if(kind==8&&slot>=6){
   indirect*=vec3(1.47,1.32,1.19);
   if(slot==7)sunlit=shadow*(.34+.54*abs(facing));
 }`)
 // Do not add a second (street puddle) reflection over the lake.
 change('puddle=smoothstep(.003,.21,tex.x-', 'puddle=smoothstep(-.53,-.19,tex.y)*smoothstep(.003,.21,tex.x-')
 change('1.-step(1.2,tex.x)','1.-smoothstep(.65,1.6,tex.x)*(1.-smoothstep(-1.06,-.87,tex.y))')
 change('1.-smoothstep(.93,1.84,tex.x)','1.-smoothstep(.93,1.84,tex.x)*(1.-smoothstep(-1.06,-.87,tex.y))')
 change('float bank=(tex.y+.92)*16.+(bar.g-.5)*1.95+(sand.b-.5)*.64+(pebbles.r-.5)*.17;',`
   float dBank=(tex.y+.92)*16.;
   float bank=dBank+(bar.g-.5)*1.62+(sand.b-.5)*.87+(pebbles.r-.5)*.27;
   vec4 mud=texture(craft,vec3(p*.53+bar.rg*.076,2.));
   bank+=(mud.x-.5)*.29;
   float strand=1.-smoothstep(.06,.45,abs(bank-.19));
   float soaked=1.-smoothstep(.14,1.7,bank+.35*(pebbles.r-.5));`)
 change('rgb=mix(rgb,silt,.68*wrack);',`silt*=vec3(.91,.92,.94)*(.87+.26*mud.r);
   silt=mix(silt,rgb,.79*smoothstep(-.83,.93,bank));
   silt*=1.-.12*soaked-.11*strand;
   rgb=mix(rgb,silt,wrack*.91);`)
 change('vec3 current=mix(depth,reflected,fr*(1.-.54*shallows));',`vec3 current=mix(depth,reflected,fr*(1.-.54*shallows));
   float lace=smoothstep(-.84,.16,bank+.07*ripple.g);
   current=mix(current,rgb*vec3(.76,.92,.98),lace*.52);
   current=mix(current,reflected,.18*lace);
   rgb=mix(rgb,reflected,soaked*(.14+.16*fr)*(.85+.3*pebbles.r));`)
 change('clamp(fwidth(bank)*.72,.045,.56)','clamp(fwidth(bank)*.85,.123,.56)')
 before('   float sediment=smoothstep(',local('zones.glsl'))
 change('   vec3 faceSoil=normalize(',local('grain.glsl')+'\n   vec3 faceSoil=normalize(')
}
