// Deform the imported surface in its own neutral frame. No substitute face.
function sourceCast(a,k,travelling=false,profile){
 const {coat,trousers}=a
 shijoCast(a,k)
 if(profile){
  a.strideScale=profile.stride
  a.eyeHeight=profile.eyeHeight
 }
 a.suit=[1,1,1]
 if(travelling&&a.id%3===1){
  a.coat=coat
  a.trousers=trousers
  a.suit=[0,0,0]
 }else if(travelling){
  // Preserve the garment pattern. Keep the six inspection subjects undyed.
  a.streetDye=[...coat.slice(0,3),.35+.44*(a.seed%1)]
 }
}
function sourceVertex(){
 return `
 if(readRow(3).w>=4.&&part>=9&&part<=11){
  float arm=smoothstep(.147,.211,abs(pos.x))*smoothstep(.67,.87,pos.z);
  q.x*=mix(.85,.78,arm);
  q.z+=arm*mix(.041,-.03,smoothstep(.851,1.35,pos.z));
  q.y-=arm*.012;
 }
 if(part==3){
  float forearm=smoothstep(.827,.942,pos.z);
  float centreY=.055*(1.-smoothstep(.808,1.055,pos.z));
  q.xy=mix(q.xy,vec2(sign(pos.x)*.275,centreY),.74*forearm);
  if(pos.z<.55)q.x=mix(q.x,sign(pos.x)*.093,.44);
 }
 if(part==1||part==2||part==0||part==7||part==8){
  int extra=textureSize(poseMap,0).x-3;
  vec4 accent=readRow(extra+2);
  float detail=accent.w;
  iris=vec2(0.);
  if(detail>0.){
  float fine=max(0.,detail-1.);
  float dx=abs(q.x)-shape.x;
  float dz=q.z-shape.z;
  float mouth=q.z-shape.w;
  float smile=face.y, jaw=face.z, question=face.w;
  float kind=readRow(3).w;
  float elder=float(kind==2.||kind==3.);
  float boyGirl=step(4.,kind);
  float stern=float(kind==0.);
  float joy=smoothstep(.16,1.,smile);
  float side=sign(q.x);
  float focus=readRow(2).w;
  vec4 eyeAct=readRow(extra),lipAct=readRow(extra+1);
  float blink=max(face.x,side>0.?accent.y:0.);
  float gaze=readRow(0).w;
  float up=readRow(1).w;
  float radius=.024+.003*elder+.001*stern;
  float lip=abs(q.x)/radius;
  // Smooth across the midline. A peak on either side of abs(x) creates
  // a cusp at the philtrum and pinches the lower lip into a V.
  float oral=exp(-pow(abs(mouth)*38.,2.))*faceDelta.w*(1.-smoothstep(1.16,2.45,lip));
  float corner=oral*(1.-exp(-1.1*lip*lip));
  if(part==7){
   vec3 centre=vec3(side*shape.x,shape.y,shape.z);
   vec3 d=q-centre;
   float h=gaze*.31,v=up*.19;
   d.xy=mat2(cos(h),-sin(h),sin(h),cos(h))*d.xy;
   d.yz=mat2(cos(v),sin(v),-sin(v),cos(v))*d.yz;
   q=d+centre;
   // Small globe clearance as the upper rim passes over the cornea.
   q.y-=.0011*blink*blink;
   iris.x=max(eyeAct.x*.45,blink);
  }else{
   float lid=part==8?1.:part==1?eyeRegion.x:max(0.,faceDelta.z);
   float squint=clamp(eyeAct.x*(1.+.025*boyGirl-.024*elder+.025*side),0.,1.);
   float closing=mix(squint*(.84-.32*joy),1.,blink);
   if(part==1||part==8){
    // Contact is fitted to each eye, with most travel in the upper lid.
    // Pressure adds a separate lower-lid lift. A gentle blink has none.
    float gap=.016*lidFit.z;
    float upper=step(lidFit.x,0.);
    float pressure=squint*(.19+.09*joy);
    float opening=eyeAct.y*mix(-.15,.33,upper);
    q.z+=.016*lidFit.x*closing+gap*(pressure+(1.-closing)*(.08*up+.055*joy+opening));
    q.y+=.004*lidFit.y*closing+gap*(.18*closing*(1.-closing)+.055*squint);
    // Unroll the upper margin with the globe. The rim normal in the
    // open pose points down into the eye socket, not out at the viewer.
    float roll=closing*upper*min(1.,gap*105.);
    localNormal=mix(localNormal,vec3(side*dx*30.,1.,dz*25.),.65*roll);
    if(part==8)iris.x=closing;
   }
   if(fine>0.&&(part==1||part==0)){
   vec3 coarse=q;
   float inner=part==1?lipBrow.z:exp(-pow(abs(abs(q.x)-.016)*56.,2.)-pow(abs(dz-.021)*68.,2.))*faceDelta.w;
   float brows=part==1?lipBrow.w:exp(-pow(abs(dz-.024)*81.,2.)-pow(abs(dx)*41.,2.))*faceDelta.w;
   q.z+=brows*(.0046*question*(1.+.44*side)-focus*.0038+.001*joy*(1.+1.8*stern));
   q.z+=inner*smile*(.001+.0065*stern);
   q.z+=(inner*(.0068*eyeAct.z-.003*focus)+brows*(.0063*eyeAct.w-.0018*eyeAct.z))*(1.-lid);
   q.x-=side*.0025*inner*(focus+.52*eyeAct.z);
   q.x+=side*(inner*smile*(.001+.0036*stern)-brows*focus*.002);
   if(part==1){
    float cheek=eyeRegion.z*smile;
    float lower=eyeRegion.y*joy*(1.-blink);
    q.z+=.008*cheek*(1.-lid)+.0017*lower;
    q.y+=.005*cheek*(1.-lid)+.0014*lower-.0017*eyeRegion.w*joy;
    q.x+=side*.002*cheek;
    localNormal.z+=fine*.32*cheek*clamp((dz+.028)*74.,-1.,1.);
    localNormal.x+=fine*side*(.16*cheek-.11*eyeRegion.w*joy);
    q.y-=lipBrow.x*.003*smile;
    q.z+=lipBrow.x*.0032*smile;
   }
   q=mix(coarse,q,fine);
   }
   // Pull the corners back along the cheeks while the lip centre parts.
   // Oral shells and teeth do not stretch sideways with the skin.
   float bias=clamp(q.x/radius,-1.,1.);
   float pull=smile*(1.+.033*bias);
   float spread=1.-exp(-1.1*lip*lip);
   // The commissures can move back without continuing to climb as
   // the jaw opens. Keep the sides of the lower lip on the jaw longer.
   float grin=smoothstep(.50,.88,smile);
   float openingJaw=smoothstep(.04,.8,jaw);
   float laugh=grin*openingJaw;
   q.x+=q.x*oral*pull*(.39+.12*joy-.056*boyGirl-.028*elder-.048*stern)/(1.+.54*lip*lip);
   q.y-=corner*pull*(.004-.0009*grin);
   q.z+=corner*pull*(.012+.0035*elder+.0005*stern-.0003*boyGirl-.002*joy)+.0013*oral*pull;
   // Reuse the smooth radial falloff. Avoid flat spots either side of
   // the lip midpoint, and blend back into the closed smile on release.
   q.z+=oral*(.0006*grin+.00065*laugh)-corner*(.0024*grin+.0030*laugh);
   q.z+=corner*(.0065*lipAct.w*bias-.011*lipAct.x);
   q.x-=q.x*oral*(.19*lipAct.z+.09*lipAct.y);
   q.y+=oral*(.006*lipAct.z+.001*lipAct.y);
   q.z+=accent.x*oral*.006*(1.-faceDelta.x);
   q.z+=faceDelta.y*(mouth*-.27*lipAct.y+.006*accent.z*(.5-faceDelta.x));
   float angle=-(.084+joy*(.033-.024*elder))*jaw*faceDelta.x*(1.-.48*smile*spread*faceDelta.y+.23*laugh*corner);
   mat2 hinge=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
   vec2 pivot=vec2(.003,shape.z-.038);
   q.yz=pivot+hinge*(q.yz-pivot);
   localNormal.yz=hinge*localNormal.yz;
   float parting=smoothstep(.02,.65,jaw);
   if(part!=2)q.z+=faceDelta.y*(1.-faceDelta.x)*(.0039-.0012*elder)*joy*parting*(1.-.6*spread);
   if(part==1)q.z+=fine*lipBrow.y*(faceDelta.x-.5)*.0018*smile*(1.-parting);
   if(part==2)iris.x=joy*(1.-faceDelta.x)*(1.-stern);
   if(part==1)iris=faceDelta.z<0.?vec2(0.,-1.):vec2(max(lidFit.z,lid*.52)*closing,lidFit.w*closing);
  }
  if(detail<1.){
   q=mix(pos,q,detail);
   localNormal=mix(normal,localNormal,detail);
   if(iris.y>=0.)iris*=detail;
  }
  }
 }`
}
function sourceMaterial(){
 return `
 if(part==13){
  c=mix(c,c*vec3(1.07,1.03,1.01),.52);
  float thread=dot(c,vec3(.24,.62,.14));
  c=mix(c,thread*clothDye.rgb,clothDye.a);
 }
 if(part==7)c=max(vec3(.034),c*1.05)*(1.-.64*iris.x);
 if(part==8)coverage*=1.-.34*iris.x;
 if(part==2)c*=1.1+.19*smoothstep(.5,1.,iris.x);
 if(part==1){
  if(iris.y<0.)c=mix(c,c*vec3(1.39,1.55,1.58),smoothstep(.12,.26,c.g));
  else c=mix(c,sqrt(c),clamp(iris.x*.67-.13*iris.y,0.,.46));
 }
 `
}
