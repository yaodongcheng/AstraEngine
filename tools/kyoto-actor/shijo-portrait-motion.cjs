// Fit only the local portrait. Both passes use the same deformed vertices.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const root=path.resolve(__dirname,'../../ResourceLibrary/reference/studies/kyoto-cast-local')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version),prior=path.join(root,'r102')
assert(!fs.existsSync(out),'Choose a new revision')
let page=fs.readFileSync(path.join(prior,'京之町.html'),'utf8')
const baseline=sha(page)
assert.equal(baseline,'99ed3e04fdc8cf229a262822c5b082ddd04b177cdf673b7593226d83a097acd7')
const portrait=sha(fs.readFileSync(path.join(root,'r96/portrait.js')))
assert.equal(portrait,'5ff44fc258cd42aee48e48742380217154bd81157963bad70a5c70b8191147f3')
function replace(key,value){
 const i=page.indexOf(key)
 assert(i>=0&&page.indexOf(key,i+1)<0,key)
 page=page.slice(0,i)+value+page.slice(i+key.length)
}
replace('uniform float itemState;', 'uniform float itemState; uniform bool portraitMotion;')
replace('if(mesh.shape)gl.uniform4fv(u.shape,mesh.shape)',`
    gl.uniform1i(u.portraitMotion,+(mesh.model===54&&window.portraitMotion))
    if(mesh.shape)gl.uniform4fv(u.shape,mesh.shape)`)
replace('uniform int streetMask; uniform bool skinStudy;', 'uniform int streetMask; uniform bool skinStudy; uniform bool portraitMotion;')
replace('const blackCap=finish&&fitShijoCap(input.meshes[index],new Float32Array(verts))',`
  if(model===54&&part===8){
   // Assign entire lash cards to one lid. A single triangle must never
   // bridge the two independent displacements during a blink.
   const rows=new Float32Array(verts),ids=new Uint16Array(indices)
   const parents=Uint16Array.from({length:count},(_,i)=>i)
   function find(i){
    while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}
    return i
   }
   for(let i=0;i<ids.length;i+=3){
    parents[find(ids[i+1])]=find(ids[i])
    parents[find(ids[i+2])]=find(ids[i])
   }
   const top=new Set()
   for(let i=0;i<count;i++)if(rows[12*i+2]>shape[2])top.add(find(i))
   if(top.size!==14)throw Error('Unexpected eyelash topology')
   for(let i=0;i<count;i++)rows[12*i+10]=Number(top.has(find(i)))
  }
  const blackCap=finish&&fitShijoCap(input.meshes[index],new Float32Array(verts))`)
replace('if(part==8)iris.x=closing;',`
    if(portraitMotion){
     // Lid rims on the fitted FBX extend past the apparent gap measured
     // through the recessed socket. Move the actual outer skin and lashes.
     float x=dx*1000., z=dz*1000.;
     float u=clamp((x+.6)/16.,-1.,1.);
     float arch=max(0.,1.-u*u);
     float mid=-2.42+1.77*u+1.74*arch;
     float seam=-4.02+1.48*u+2.03*u*u;
     float top=step(mid,z);
     float upperEdge=mid+6.32*arch;
     float lowerEdge=mid-6.41*arch;
     float weight=smoothstep(.085,.094,pos.y)*(1.-smoothstep(13.,17.3,abs(x)));
     float dist=mix(lowerEdge-z,z-upperEdge,top);
     weight*=1.-smoothstep(.25,mix(10.,6.8,top),dist);
     float drop=seam+mix(.61,-.68,top)-mix(lowerEdge,upperEdge,top);
     if(part==8){
      // Lash tips rotate down as a unit. Avoid splitting a card at
      // the centre of the opening as the lids converge.
      top=faceDelta.z;
      drop=seam+mix(.52,-.28,top)-mix(lowerEdge,upperEdge,top);
      weight=1.-smoothstep(12.,18.,abs(x));
     }
     float press=squint*mix(.27,-.23,top)*arch;
     float travel=mix(press*10.9+top*eyeAct.y*arch*2.1,drop,blink);
     float curl=top*blink*smoothstep(.104,.112,pos.y);
     q.z=pos.z+.001*weight*(travel-(part==8?1.03*curl:0.));
     q.y=pos.y+.001*weight*(top*(1.2*blink+1.65*blink*(1.-blink))+.47*squint);
     if(part==8){
      float closed=seam+clamp(z-mix(lowerEdge,upperEdge,top),-4.,2.)*.36;
      q.z=mix(q.z,shape.z+.001*(closed-1.12*curl),blink*weight);
      q.y-=.0022*curl*weight;
     }
     float rollWeight=top*blink*max(weight,(1.-smoothstep(.008,.013,dz))*(1.-smoothstep(10.,16.,abs(x)))*smoothstep(.087,.098,pos.y));
     localNormal=normalize(mix(normal,normalize(vec3(side*u*.54,1.,.055*(z-2.))),min(.97,1.32*rollWeight)));
     closing=max(.70*squint,blink);
    }
    if(part==8)iris.x=closing;`)
replace('float oral=exp(-pow(abs(mouth)*38.,2.))*faceDelta.w*(1.-smoothstep(1.16,2.45,lip));',`
  float oral=exp(-pow(abs(mouth)*38.,2.))*faceDelta.w*(1.-smoothstep(1.16,2.45,lip));
  if(portraitMotion)oral*=1.-smoothstep(.010,.027,mouth);`)
replace('float cheek=eyeRegion.z*smile;',`
    float cheek=eyeRegion.z*smile;
    if(portraitMotion)cheek*=.62*smoothstep(.008,.027,abs(q.x));`)
replace('float pull=smile*(1.+.033*bias);',`
   float pull=smile*(1.+.033*bias);
   if(portraitMotion){
    pull*=.85-.21*joy+.053*bias;
    // Broader support in the cheek avoids a pinch one vertex from the lip.
    float cheekLift=exp(-pow(abs(abs(q.x)-.030)*53.,2.)-pow(abs(mouth-.011)*51.,2.))*faceDelta.w;
    q.z+=.0022*cheekLift*smile;
    q.y+=.0011*cheekLift*smile;
   }`)
replace('mat2 hinge=mat2(cos(angle)',`
   if(portraitMotion){
    angle*=1.-.23*joy;
    // Keep the interior lining behind the incisors during jaw rotation.
    float open=smoothstep(.0,.29,jaw);
    if(part==1&&texcoord.x>.83&&texcoord.y<.1)q.y-=.012*open;
    if(part==2){
     if(texcoord.y>.33&&texcoord.y<.62&&texcoord.x<.84)q.y-=.011*open;
     q.y+=.0008*open;
     q.z+=mix(-.0022+.0032*joy,-.0016,faceDelta.x)*open;
     if(texcoord.x>.839)q.z-=.0018*open;
    }
   }
   mat2 hinge=mat2(cos(angle)`)
replace('if(part==2)color*=.34+.44*oralLight;',`
  if(part==2){
   color*=.34+.44*oralLight;
   if(portraitMotion){
    float center=1.-smoothstep(.004,.022,abs(rest.x));
    float lower=smoothstep(.48,.70,uv.y);
    float recess=smoothstep(.069,.105,rest.y);
    color*=mix(.144,.46,center)*(.23+.77*recess)*(1.-.51*lower)*vec3(.87,.89,.91);
    if(uv.x<.79&&uv.y<.265)color+=amb*vec3(.058,.046,.033)*center*recess;
   }
  }`)
replace('pitch:m===5?.178:0,roll:m===5?.03:0',`pitch:m===5?(window.portraitMotion&&a.faceId===54?.093:.178):0,roll:m===5?.03:0`)
replace('if(part==1)iris=faceDelta.z<0.?',`
   if(portraitMotion&&part==1)iris=vec2(max(lidFit.z,lid*.52)*closing,blink);
   else if(part==1)iris=faceDelta.z<0.?`)
replace('float softness=clamp(.40*corners+.15*lips+.33*lids,0.,.55);',`
 float softness=clamp(.40*corners+.15*lips+.33*lids,0.,.55);
 if(portraitMotion){
  // A crease in the open-eye colour map flattens when the lid unrolls.
  float roll=smoothstep(.3,.97,iris.y)*frontFace;
  float border=smoothstep(-.003,.001,zone.y)*(1.-smoothstep(.008,.013,zone.y));
  float relaxed=roll*border*(1.-smoothstep(.011,.018,abs(zone.x-.032)));
  // The open lid has a painted shadow below the crease. Cross-fade to
  // nearby skin from this face's own cheek when the fold is flattened.
  vec3 shade=pigment(vec2(uv.x,.404))*vec3(.91,.88,.89);
  softPigment=mix(softPigment,shade,relaxed*.81);
  softness=mix(softness,.94,relaxed);
  occ=mix(occ,.79,relaxed);
 }`)
replace('color*=1.-.13*corners-.087*lids;',`
 color*=1.-.13*corners-.087*lids;
 if(portraitMotion&&uv.x>.83&&uv.y<.1)color*=.24;`)
replace("window.shijoSkin=paramsK.get('skin')!=='old'",`
 window.shijoSkin=paramsK.get('skin')!=='old'
 window.portraitMotion=paramsK.get('motion')!=='old'
 const motionToggle=document.createElement('button')
 motionToggle.onclick=()=>{window.portraitMotion=!window.portraitMotion;sync(sim.camera);motionToggle.blur()}
 tools.prepend(motionToggle)`)
replace("finishToggle.hidden=toggle.hidden||actor().faceId!==54",`
  finishToggle.hidden=toggle.hidden||actor().faceId!==54
  motionToggle.hidden=finishToggle.hidden||mode!=='portrait'
  motionToggle.textContent=window.portraitMotion?'看旧表情':'看新表情'`)
replace('四条市 · 女子肤质试装 | Astra','四条市 · 女子表情 | Astra')
// An optional portrait performance. The existing mood presets keep their
// indices and the crowd, walking and spoken reactions keep their own tracks.
const acting=fs.readFileSync(path.join(__dirname,'shijo-portrait-acting.js'),'utf8').replace('export function','function')
replace('function shijoFace(a,actors,t,pose){',acting+'\nfunction shijoFace(a,actors,t,pose){')
replace('const m=a.previewMood',`const m=a.previewMood
  if(m===-1)return shijoPortraitActing(t-a.moodStart,a.lensAngle)`)
replace('const isLaugh=()=>mood.selectedIndex===13||mood.selectedIndex>=8+shijoStudies.length',`
 const living=new Option('顾盼')
 mood.add(living)
 if(pick.selectedIndex===1&&!paramsK.has('reaction'))mood.selectedIndex=living.index
 const isLaugh=()=>mood.selectedIndex===13||mood.selectedIndex>=8+shijoStudies.length&&mood.selectedIndex!==living.index`)
replace('previewMood:laughStyle?13:mood.selectedIndex||1,laughStyle',`
    previewMood:mood.selectedIndex===living.index?-1:laughStyle?13:mood.selectedIndex||1,lensAngle:angle,laughStyle`)
replace('mood.hidden=mode',`
  living.hidden=actor().faceId!==54
  if(living.hidden&&mood.selectedIndex===living.index)mood.selectedIndex=1
  mood.hidden=mode`)
fs.mkdirSync(out)
fs.cpSync(path.join(prior,'voice'),path.join(out,'voice'),{recursive:true})
fs.writeFileSync(path.join(out,'京之町.html'),page)
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({version,baseline,portrait,page:sha(page)},null,2))
console.log(version,sha(page))
