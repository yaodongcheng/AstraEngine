// R15 additions are applied only to a new book or native comparison.
module.exports=({local,before,change})=>{
 before('function soilChunk(i,j,network,bed){',local('litter.js').replace('export function','function'))
 change('let lane=0,crown=0,margin=0,cut=0','let lane=0,crown=0,margin=0,cut=0,lip=0,ux=1,uy=0')
 before('     lane=Math.max(lane,fade)','     if(fade>lane){ux=s.dx;uy=s.dy}')
 change('e+.124*Math.sin(.66*x+.43*y)+.035*Math.sin','e+.21*Math.sin(.44*x+.31*y)+.119*Math.sin(.79*y-.23*x)+.04*Math.sin')
 change('w*w*(.045+.02*grain)*flow*move','w*(.052+.018*grain)*(.32+.81*flow)*move')
 before('     cut=Math.max(cut,','     lip=Math.max(lip,w*move)')
 change('out[3]=cut','out[3]=cut;out[4]=lip;out[5]=ux;out[6]=uy')
 before(' let ridge=0,rocks=0,leaves=0',' const marks=[]')
 change('const R=leaf?.028+.042*r():.006+(.03+.022*s[2])*r()**3','const R=leaf?.036+.06*r():.008+(.041+.025*s[2])*r()**3')
 before('     const type=leaf?5:4','     marks.push(x,y,R*(leaf?1.39:2.18)+.01,leaf?112:185)')
 change('shoreLitter(X,Y,bed,add,idx){','shoreLitter(X,Y,bed,add,idx,marks){')
 before('     const hub=add(u,v,z0+H','     marks.push(u,v,2.04*R+.01,191)')
 change('const shore=shoreLitter(X,Y,bed,add,idx)',`const shore=shoreLitter(X,Y,bed,add,idx,marks)
 const grit=deposits(X,Y,group,network,bed,add,idx,marks)
 rocks+=grit.chips`)
 change('shingle:shore.stones}', 'shingle:shore.stones,grit,marks:new Float32Array(marks)}')
 change('ridge,blades,shingle}=soilChunk','ridge,blades,shingle,grit,marks}=soilChunk')
 change('ridge,blades,shingle})','ridge,blades,shingle,grit,marks})')
 change('m.blades=m.shingle=','m.curbs=m.chips=m.straw=m.blades=m.shingle=')
 change('m.shingle+=a.shingle','m.shingle+=a.shingle;m.curbs+=a.grit.curbs;m.chips+=a.grit.chips;m.straw+=a.grit.straw')
 change('gl.RGBA8,1024,1024,4)','gl.RGBA8,1024,1024,5)')
 change('stats.strataBytes=16*(4**11-1)/3',`stats.strataBytes=20*(4**11-1)/3
 ${local('printbed.js').replace('export function','function')}
 const stampBed=printBed((x,y,pixels)=>{
   bind(0,strataTarget,soilMap)
   gl.texSubImage3D(strataTarget,0,x,y,4,256,256,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
 })`)
 change('const soilPages=nearSoil.update(eye)','const soilPages=nearSoil.update(eye);stats.soilTiles.uploads=stampBed(soilPages,eye)')
 before('vec3 earth(inout vec3 N',local('../street-lab/impress.glsl'))
 before('   vec3 faceSoil=normalize(',local('traffic.glsl'))
 change('if(slot==5)c=mix(vec3(.243,.097,.043),vec3(.53,.337,.119),tex.y);',`if(slot==5)c=mix(vec3(.316,.078,.049),vec3(.657,.266,.084),tex.y);
   if(slot==8)c=mix(vec3(.42,.298,.17),vec3(.79,.63,.37),tex.y);
   if(slot==4)c*=1.21;
   if(slot==9){
     vec2 uvRock=(world.xy+vec2(.43,.59)*world.z)*1.25;
     vec4 slate=texture(strata,vec3(uvRock,2.));
     c=mix(vec3(.27,.26,.238),vec3(.465,.429,.38),tex.y)*(.38+1.51*slate.g);
     N=normalize(N+vec3(.85*(texture(strata,vec3(uvRock,3.)).xy-.5),0.));
   }`)
 change('mat2(.43,-.11,.11,.43),uvStone','mat2(.55,-.141,.141,.55),uvStone')
 change('float scale=1.01+.45*smoothstep','float scale=.86+.51*smoothstep')
 // Use spare pose parameters for the original roadside assets. Leave
 // coordinates, draw ranges, material IDs and city placement counts alone.
 change('rotation:[a,b],parts,center:transform', "rotation:[a,b,String(k).startsWith('revet')?1:String(k).startsWith('verge')?2:0],parts,center:transform")
 before('   if(kind==7&&slot/32==27)',`
    if(posesK[2*gl_InstanceID+1].z>.5){
      track=-100.*posesK[2*gl_InstanceID+1].z+p.z;
    }`)
 before('if(kind!=2 && world.z<2.4){',`
   if(kind!=6&&track< -90.){
     if(track> -150.){
       vec2 bedUV=(world.xy+vec2(.54,.75)*world.z)*.96;
       vec4 flake=texture(strata,vec3(bedUV,2.));
       vec2 facets=texture(strata,vec3(bedUV,3.)).xy-.5;
       vec3 granite=mix(vec3(.27,.26,.246),vec3(.51,.49,.461),smoothstep(.17,.69,flake.g));
       albedo=pow(granite*(.62+.43*smoothstep(.05,.153,track+100.))*(.76+.26*flake.a),vec3(2.16));
       rough=.58+.31*flake.r;
       N=normalize(N+vec3(facets*.97,0.));
     }else if(slot/16==15){
       vec3 leaf=mix(vec3(.224,.225,.082),vec3(.498,.493,.183),smoothstep(-.012,.23,track+200.));
       albedo=mix(albedo,pow(leaf,vec3(2.16)),.7);
       N=normalize(N+vec3(0.,0.,.53));
     }
   }`)
 change('w=.013+r()*.014,H=h*(.54+.48*r())','w=.006+r()*.008,H=h*(.54+.48*r())')
 change('x+.39*d*u-v*w,y+.39*d*v+u*w,H*.73','x+.31*d*u-.65*v*w,y+.31*d*v+.65*u*w,H*.68')

}
