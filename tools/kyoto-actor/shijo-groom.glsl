// One tint for both the existing coiffure and the additional locks.
// Follow the projected skylight and sun along the actual comb direction.
if(streetMask==-2 || part==16){
 bool cut=part==16;
 float seed=restSurface.w;
 if(seed>2.975)seed=floor(seed+.5);
 bool root=cut && seed>0. && seed<1.;
 float u=uv.x;
 float freq=seed==3.?188.:seed==0.?60.:seed<2.?13.:4.;
 float phase=u*freq+seed*26.+.21*sin(uv.y*8.+seed);
 float fineLine=1.-smoothstep(.16,.61,fwidth(phase));
 float grain=sin(phase*6.283)*fineLine;
 float fibre=sin(phase*1.714)*(1.-smoothstep(.52,2.,fwidth(phase)));
 float value=cut?.84+.21*grain+.24*fibre+.24*sin(seed*43.):clamp(tex.r*7.,.44,1.54);
 vec3 T=cut?normalize(propColor):normalize(frame[1]);
 vec3 strand=normalize(T+n*(.10+.044*fibre+.052*sin(seed*57.)));
 float tilt=dot(strand,H),skyTilt=dot(strand,normalize(v+vec3(-.23,.26,.91)));
 float gleam=exp(-tilt*tilt*52.);
 float skyBand=exp(-skyTilt*skyTilt*18.);
 float backscatter=exp(-pow(abs(tilt-.22),2.)*28.);
 vec3 pigment=vec3(.022,.014,.011)*value;
 float occH=cut?(seed==0.?.71:seed==3.?.47:.95):mix(.48,.97,ao);
 color=pigment*(amb+direct*lit*.54);
 color+=amb*(.017+.018*rim+.064*skyBand)*value*vec3(1.,.921,.843);
 color+=direct*lit*value*(vec3(.026,.021,.018)*gleam+vec3(.011,.007,.005)*backscatter);
 if(cut && seed<3.){
  float streak=sin(phase*.81+uv.y*2.);
  float scatter=smoothstep(.61,.99,streak)*(1.-smoothstep(.92,3.6,fwidth(phase)));
  color*=mix(.46,.92,smoothstep(.16,.55,uv.y))*(1.+.64*scatter+.24*grain);
 }
 color*=occH;
 if(cut && seed<3.){
  float edge=min(u,1.-u);
  float end=smoothstep(.68,1.,uv.y);
  float detail=smoothstep(.0,seed==0.?.016:.126,edge-.013*grain-.014*fibre);
  coverage=detail*(1.-end*(.73-.14*grain))*(seed>=2.?.74:1.);
  if(root){
   float rootEdge=seed<.15?smoothstep(.0,.40,u):1.;
   float density=smoothstep(.06,.43,uv.y);
   coverage*=mix(.37,.98,density)*mix(.24,1.,rootEdge)*(seed>.80?.68:1.);
   color+=amb*vec3(.049,.024,.015)*(1.-density);
  }
  if(coverage<.11||uv.y>.992-.08*abs(u-.5))discard;
 }
 if(cut && seed>3.){
  vec3 dye=seed==5.?vec3(.59,.275,.073):vec3(.369,.026,.018);
  color=(dye*(amb+direct*lit*.7)+direct*lit*.044*gleam)*(.91+.085*sin(u*157.));
 }
}
