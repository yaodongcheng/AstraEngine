module.exports=({local,before,change,text})=>{
 function replace(start,end,body){
   const s=text(),a=s.indexOf(start),b=s.indexOf(end,a)
   if(a<0||b<=a)throw Error(start)
   change(s.slice(a,b),body+'\n')
 }
 before('function roadNetwork(city){',local('axles.js').replaceAll('export function','function'))
 before('     for(let v=Math.floor((Math.min(b,d)-reach)/4);','     seg.spans=cartSpans(seg)')
 replace('     const side=e+.21','   }\n   out[0]=lane;',`     const cars=s.spans[t|0]
     if(!cars)continue
     for(const f of cars){
       const a=t-f.t,u0=a/f.L
       if(u0<=0||u0>=1)continue
       const off=e-cartLine(f,u0),d=Math.abs(Math.abs(off)-f.g)
       if(d>.36)continue
       const grain=Math.sin(x*16.3-7.1*y)*Math.sin(y*18.6+4.7*x)
       const damp=.47+.36*Math.sin(.72*x+1.41*y)+.24*Math.sin(2.18*x-.63*y+e*5)+.19*Math.cos(.52*x-2.69*y)+.15*grain
       const force=f.load*Math.min(1,end*.8,edge*2,a*.71,(f.L-a)*.62)*Math.min(1,Math.max(0,damp+.19*Math.sin(a*1.24+f.phase+off)))
       const w=Math.max(0,1-Math.abs(d-f.w-.043+.026*grain+.015*Math.sin(a*3-e*7))*8.8)
       const h=w*force*(.047+.018*grain)
       crown=Math.max(crown,h)
       lip=Math.max(lip,w*force)
       cut=Math.max(cut,Math.max(0,1-d/(f.w+.019))*force)
     }`)
 before('   const width=67,q=', '   traces=new Uint8Array(16384)')
 before(' if(group.some(s=>s.width>=3.4)){',' let traces')
 before('     q[a+1+(b+1)*width]=',`     if((a|b)>>>6===0){
       const h=(a+b*64)*4
       traces[h]=Math.min(255,s[3]*300)
       traces[h+1]=Math.min(255,s[4]*260)
     }`)
 change('const grit=deposits(X,Y,group,network,bed,add,idx,marks)','const grit=deposits(X,Y,group,network,bed,add,idx,marks);grit.traces=traces')
 before(' const stampBed=printBed(',` const stampCarts=cartAtlas((x,y,data)=>{
   bind(0,strataTarget,soilMap)
   gl.texSubImage3D(strataTarget,1,x,y,4,64,64,1,gl.RGBA,gl.UNSIGNED_BYTE,data)
 })`)
 change('stats.soilTiles.uploads=stampBed(soilPages,eye)','stampCarts(soilPages,eye);stats.soilTiles.uploads=stampBed(soilPages,eye)')
 // Suppress the baked centre pair on the old repeated paint strip.
 change('vec4 paint=laneA*paintA+laneB*paintB.grba;',`vec4 paint=laneA*paintA+laneB*paintB.grba;
 paint=mix(paint,vec4(.502,.502,0.,.502)*laneA+vec4(.502,.502,0.,.502)*laneB,.86*(1.-smoothstep(1.1,2.35,abs(crossRoad))));`)
 replace('   float furrow=abs(abs(crossRoad','   mixDirt*=1.-.183*tram;',`   vec2 trackPair=textureLod(strata,vec3((p+.03125)/32.,4.),1.).rg*(1.-smoothstep(9.,13.7,radius));
   float tram=trackPair.r;`)
 replace('   float wheel=crossRoad','   float soot=textureLod',`   float wheel=crossRoad+.16*sin(.44*p.x+.31*p.y);
   float traffic=lane*nearSoil*(1.-smoothstep(.83,1.1,abs(tex.y)));
   float clayMix=clamp(.54+.49*blend+.46*mottle+.27*grainRoad+.32*(height-.45),.05,.98);
   float wash=.24*sin(.81*run+1.95*crossRoad)+.13*sin(1.54*run-.81*crossRoad);
   float rut=nearSoil*smoothstep(.018,.85,trackPair.x*(1.22+.41*grainRoad+.51*(.5-height)));
   float thrown=nearSoil*trackPair.y;`)
}
