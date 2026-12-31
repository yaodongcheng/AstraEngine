// Shijo portrait. All distances are metres in the unposed head.
// The common pass supplies view, shadow, weather and tone mapping.
if(streetMask==-1 && part==1 && skinStudy){
 vec2 zone=vec2(abs(rest.x),rest.z-1.541);
 float frontFace=smoothstep(.055,.092,rest.y);
 vec2 mouthUV=vec2(zone.x,zone.y+.0637)/vec2(.022,.0078);
 float corners=exp(-dot((mouthUV-vec2(.96,.08))*vec2(4.,1.62),(mouthUV-vec2(.96,.08))*vec2(4.,1.62)))*frontFace;
 float lips=(1.-smoothstep(.73,1.14,length(mouthUV)))*frontFace*smoothstep(.065,.163,tex.r-tex.g);
 vec2 socketUV=(zone-vec2(.032,.001))/vec2(.024,.012);
 float orbit=exp(-dot(socketUV,socketUV)) * frontFace;
 float lids=exp(-dot(socketUV*vec2(1.,1.57),socketUV*vec2(1.,1.57)))*frontFace;
 vec2 cheekUV=(zone-vec2(.041,-.030))/vec2(.027,.021);
 float blush=exp(-dot(cheekUV,cheekUV))*frontFace;
 vec2 noseUV=vec2(zone.x,zone.y+.039)/vec2(.011,.008);
 float tip=exp(-dot(noseUV,noseUV))*frontFace;
 float ear=smoothstep(.061,.078,zone.x)*(1.-smoothstep(.008,.034,abs(zone.y+.022)));
 float neck=1.-smoothstep(1.411,1.464,rest.z);
 float hairline=smoothstep(.034,.066,zone.y);
 float brow=smoothstep(.005,.014,zone.y)*(1.-smoothstep(.014,.026,zone.y));
 float occ=mix(.61,1.,smoothstep(.1,.97,ao));
 occ*=1.-.20*orbit-.25*hairline-.11*brow*frontFace;
 float jawShadow=exp(-pow(abs((rest.z-1.432)*30.),2.))*(1.-smoothstep(.043,.077,rest.y));
 occ*=mix(1.,.64+.24*smoothstep(.01,.058,rest.y),neck)*(1.-.32*jawShadow);

 // Read the artist's roughness at two scales. Keep broad changes while
 // suppressing JPEG-like speckle in the gloss response at portrait distance.
 float broad=texture(shine,uv,1.7).r;
 float grain=texture(shine,uv).r-broad;
 float alpha=clamp(.316+.235*broad+.057*grain-.046*tip-.129*lips,.285,.64);
 alpha=mix(alpha,.30,wet*.47);
 vec3 baseN=normalize(geometric);
 vec2 pores=vec2(yarn(uv*1367.),yarn(uv*1367.+9.91));
 vec2 slopeSkin=texture(detailNormal,uv).rg*2.-1.;
 vec3 micro=normalize(baseN+frame*vec3(slopeSkin*.86+pores*.048*fine,0.));
 // Wider red scattering, narrow blue. Estimate the change in angle over
 // a few millimetres using the local surface curvature. Smooth only light,
 // preserving the texture, edge of the face, and lash silhouette.
 float curvature=clamp(length(fwidth(baseN))/max(length(fwidth(P)),.00025),4.,125.);
 vec3 widthRGB=vec3(.135,.096,.075)+curvature*vec3(.00295,.00128,.00058);
 float NoL=dot(baseN,sun);
 vec3 fwd=vec3(NoL)+vec3(.13,.063,.037);
 vec3 irradiance=(fwd+sqrt(fwd*fwd+widthRGB*widthRGB))*.5/(1.+vec3(.13,.063,.037));
 // Diffuse-only prefilter around the vermilion border and lid crease.
 // Leave the normal, tear line and roughness maps at full resolution.
 vec3 softPigment=pigment(uv);
 float softness=clamp(.40*corners+.15*lips+.33*lids,0.,.55);
 vec3 skinTex=pow(max(mix(tex.rgb,softPigment,softness*vec3(1.,.83,.67)),vec3(.001)),vec3(2.2));
 skinTex=mix(skinTex,vec3(dot(skinTex,vec3(.25,.64,.11))),.078+.054*blush);
 skinTex*=vec3(.932,.829,.726)*mix(vec3(1.),vec3(1.01,.968,.962),blush);
 skinTex*=mix(vec3(1.),vec3(.86,.81,.772),lips);
 skinTex*=1.+clamp(grain,-.21,.21)*.044*fine;
 vec3 skyBounce=mix(vec3(.236,.141,.085),vec3(.403,.479,.575),.56+.4*baseN.z);
 skyBounce*=mix(.30,.89,openSky)*mix(vec3(.058,.099,.197),vec3(.97),weather.x);
 float day=weather.x;
 float softSky=1.-smoothstep(.15,.86,sh*weather.y*day);
 // A broad sky aperture continues to model the face in overcast weather.
 float fillLobe=clamp(.5+.5*dot(baseN,normalize(vec3(.63,.28,.78))),0.,1.);
 vec3 bounce=skyBounce+vec3(.108,.078,.058)*day*(1.-.65*sh*max(NoL,0.));
 bounce+=vec3(.181,.142,.114)*softSky*day*openSky*fillLobe*fillLobe;
 bounce+=vec3(.096,.046,.019)*day*(1.-day)*(.45+.55*fillLobe);
 vec3 through=vec3(.59,.092,.038)*max(0.,dot(-sun,v))*max(0.,-NoL)*(.51*ear+.083*tip);
 color=skinTex*(bounce*occ+direct*(irradiance*.475*mix(occ,1.,.37)+through)*occ);

 // Two oily dielectric lobes. No metallic tint and no white edge light
 // under the jaw. Shine follows illumination, not the albedo texture.
 float nL=max(0.,dot(micro,sun)),nV=clamp(dot(micro,v),.001,1.);
 float nh=max(dot(micro,H),0.);
 float vh=clamp(dot(v,H),0.,1.);
 float fr=.028+.972*pow(1.-vh,5.);
 float spec=0.;
 for(int layer=0;layer<2;layer++){
  float r=layer==0?alpha:min(.85,alpha+.22);
  float a2=r*r*r*r;
  float d=nh*nh*(a2-1.)+1.;
  float visibility=.5/max(.001,nL*sqrt(nV*nV*(1.-a2)+a2)+nV*sqrt(nL*nL*(1.-a2)+a2));
  spec+=(layer==0?.34:.66)*a2*visibility/(3.141593*d*d);
 }
 float sheen=pow(1.-nV,3.)*smoothstep(-.18,.29,baseN.z);
 color+=direct*spec*fr*nL*occ*(.93+.95*lips+.52*tip+.18*orbit)*(1.-.77*corners-.42*lids);
 vec3 reflected=reflect(-v,micro);
 float skyLobe=smoothstep(.11,.84,reflected.z);
 float wetLip=lips*smoothstep(-.12,.23,-mouthUV.y);
 color+=skyBounce*(.006+.046*sheen+skyLobe*(.038+.055*tip+.079*wetLip+.015*blush))*occ;
 // Inner canthus and tear meniscus. Follow the lower margin in head
 // space and fade the glint with the lid, even during an expression.
 float u=(zone.x-.032)/.016;
 float lowerRim=zone.y+.0052-.0044*u*u-.0006*u;
 float film=exp(-abs(lowerRim)*1460.)*(1.-smoothstep(.55,1.,abs(u)));
 color+=skyBounce*film*.058*frontFace*(1.-clamp(iris.x,0.,1.));
 color*=1.-.13*corners-.087*lids;
}
if(streetMask==-1 && part==7 && skinStudy){
 // Contact shade from lids and a small catchlight on a dark cornea.
 float shadeLid=smoothstep(.28,.64,uv.y);
 float limbus=1.-smoothstep(.219,.272,length(uv-.5));
 color*=mix(vec3(.66,.565,.49),vec3(.93,.77,.68),limbus)*(.54+.5*shadeLid);
 vec2 spark=uv-vec2(.425,.44);
 color+=amb*exp(-dot(spark,spark)*1175.)*1.95*(.38+.62*openSky);
 color+=amb*vec3(.078,.031,.012)*limbus*shadeLid;
}
if(streetMask==-1 && part==8 && skinStudy){
 // Retain the artist's lash alpha, with less black fringe below the eye.
 coverage*=mix(.41,.89,smoothstep(-.004,.002,rest.z-1.541));
 color+=amb*vec3(.024,.013,.01);
}
