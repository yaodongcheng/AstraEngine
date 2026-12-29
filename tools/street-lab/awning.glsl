 if(m==31 && id>=25){
   rough=.86;
   if(id>=28){
     vec2 uv=st*vec2(3.1,1.8);
     float pulp=texture(craft,vec3(uv,1.)).g;
     return pow(vec3(.80,.742,.598)*(.851+.22*pulp+.13*l),vec3(2.18));
   }
   vec2 q=abs(st-.5);
   vec3 yarn=id==25?vec3(.096,.202,.244):vec3(.462,.205,.105);
   float edge=dyeLine(q.x-.468,.009,fwidth(st.x));
   float stripe=dyeLine(st.y-.928,.008,fwidth(st.y))+dyeLine(st.y-.965,.014,fwidth(st.y));
   yarn=mix(yarn,vec3(.82,.71,.493),clamp(.66*edge+.89*stripe,0.,1.));
   return pow(yarn*(1.+.32*l),vec3(2.18));
 }
