// Keep the depth, shadow and camera passes unchanged. The reflection used to
// project the full shop beyond the point where the eye sees its distant mesh.
module.exports=({change,before,local,text})=>{
 // Exclude views of open water and elevated overlooks from the street pass.
 change('const N=32,M=18,mask=', 'let river=eye[2]>8;const N=32,M=18,mask=')
 before('   const word=bits(l,h)', '   if(w===3&&eye[0]>a-48&&eye[0]<b+48&&eye[1]>c-48&&eye[1]<d+48)river=true')
 before('  intersects(p,mat){','  river,')
 // Include the full halo of leaning blades, pebbles, snow and the LOD fade.
 before(' const add=(x,y,z,nx,ny,nz,h,t,m)=>{v.push',' let low=Infinity,high=-Infinity')
 change('m)=>{v.push(x,y,z,nx,ny,nz,h,t,m);','m)=>{low=Math.min(low,z);high=Math.max(high,z);v.push(x,y,z,nx,ny,nz,h,t,m);')
 before(' const nv=v.length/9,ni=idx.length',' if(idx.length)grit.box={center:[X+2,Y+2,(low+high)/2],half:[2.91,2.91,(high-low)/2+1.1]}')
 change('if(!a.gpu||hypot(a.x-eye[0]', 'if(!a.gpu||!visible(fr,a.grit.box)||hypot(a.x-eye[0]')
 // Use the spare blue channel for a world-space shoulder band.
 before('   let lane=0,crown=0,margin=0,cut=0,lip=0,ux=1,uy=0','   let shoulder=0,inside=0')
 before('     if(fade>lane)',`     if(s.width>=3.4){
       shoulder=Math.max(shoulder,fade*Math.max(0,1-Math.abs(edge-.51)*.95))
       inside=Math.max(inside,Math.min(1,Math.max(0,(edge-.82)*2),end))
     }`)
 before('   out[0]=lane;out[1]=crown;', '   out[7]=shoulder*(1-inside)')
 before('       traces[h+1]=', '       traces[h+2]=Math.round(s[7]*255)')
 change('vec2 trackPair=textureLod','vec3 trackPair=textureLod')
 change('32.,4.),1.).rg*','32.,4.),1.).rgb*')
 before('   vec3 faceSoil=normalize(',local('silt.glsl'))
 change('if(slot==4)c*=1.21;',`if(slot==4)c*=vec3(1.35,1.19,1.04)*(.69+.58*g.g);
   if(slot==5)c*=mix(vec3(.53,.71,.46),vec3(1.03,.84,.72),smoothstep(.17,.71,tex.y+.31*g.r))*(.68+.61*g.g);`)
 change('const rim=leaf?.002+.009*l*l:', 'const rim=leaf?.002+.011*m*m+.006*t*l:')
 // Reuse the bank blade fan on moist edges with more upright stems.
 const s=text()
 const start=s.indexOf('     const h=.065+.19*r(),hue=r()')
 const end=s.indexOf('       blades++',start)
 if(start<0||end<start)throw Error('missing blade fan')
 before(' // Respect original plot entrances.',` const tau=2*Math.PI
 let tufts=0
 if(group.some(g=>g.width>=3.4))for(let k=0;k<36;k++){
   const x=X+r()*4,y=Y+r()*4
   network.profile(x,y,group,s)
   if(s[7]<.52||s[3]>.055||s[1]>.004||bed.blocked(x,y)||bed.height(x,y)<.014||bed.wetAt(x,y)>.15)continue
   if(Math.sin(x*1.46+y*.41)+Math.sin(y*2.74-.51*x)<-.17)continue
   if(group.some(g=>g.width<3.4&&Math.abs((x-g.a)*g.dy-(y-g.b)*g.dx)<g.width*.5))continue
   tufts++;marks.push(x,y,.135,159)
   ${s.slice(start,end).replace('.065+.19*r()', '.045+.114*r()').replace('.006+.008*r()', '.003+.005*r()')}
     }
 }`)
 change('return {chips,straw,curbs}', 'return {chips,straw,curbs,tufts}')
 change('m.blades+=a.blades','m.blades+=a.blades+a.grit.tufts*13')
 change('if(slot==8)c=mix(vec3(.42,.298,.17),vec3(.79,.63,.37),tex.y);','if(slot==8)c=mix(vec3(.29,.22,.12),vec3(.66,.51,.27),tex.y);')
 change('N=normalize(N+vec3(facets*.97,0.));',`float rind=1.-smoothstep(.106,.177,track+100.+.069*(flake.g-.47));
       albedo*=mix(vec3(1.),vec3(.43,.49,.31),rind);
       N=normalize(N+vec3(facets*1.63,0.));`)
 change('if(kind==8&&slot>=6){',`if(track< -150.&&slot/16==15){
   sunlit=shadow*(.37+.62*abs(facing));
   indirect*=vec3(1.46,1.49,1.14);
 }
 if(kind==8&&slot>=6){`)
 const s0=text()
 const i=s0.indexOf('silhouettes.push([obj,base,pickRange(')
 if(i<0)throw Error('mirror pass not found')
 const line=s0.slice(i,s0.indexOf('\n',i))
 change(line,`{
      let r=${line.slice('silhouettes.push([obj,base,'.length,-2)}
      if(!mask.river&&(obj.k==='c'||obj.k==='m')&&hypot(obj.center[0]-eye[0],obj.center[1]-eye[1],obj.center[2]-eye[2])>144+obj.radius)
        r=meta.catalog.models.D[0].ranges[0]
      silhouettes.push([obj,base,r])
    }`)
}
