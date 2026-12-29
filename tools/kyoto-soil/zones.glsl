   // Ground cover reacts to use, vegetation and moisture. Vary mineral
   // grain with the surrounding plot, not with a per-street material ID.
   float verge=(1.-trail)*(1.-fieldMask);
   float streamSide=1.-smoothstep(-.88,-.37,tex.y);
   float loamBand=smoothstep(.19,.76,.35*growth+.21*roots+.34*large.b+.27*small.g+.12*blend);
   float loamMix=verge*loamBand*(1.-streamSide);
   float gravelMix=verge*(1.-loamBand*.73);
   vec2 coarseUV=turn*p*.76+.21*large.rg+.046*small.yx;
   vec4 silicate=textureGrad(strata,vec3(coarseUV,3.),turn*dx*1.73,turn*dy*1.73);
