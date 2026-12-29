// Six diffuse patches per room. Positions in the local frame of the shop,
// with y pointing inside from the sill. Area, orientation and diffuse albedo.
function roomTransfer(){
 const panels=[
   [[0,1.45,.44],[0,0,1],24,[.34,.208,.113]],
   [[0,5.91,.44],[0,0,1],48,[.29,.177,.096]],
   [[-4.92,4,1.88],[1,0,0],23,[.52,.41,.30]],
   [[4.92,4,1.88],[-1,0,0],23,[.52,.41,.30]],
   [[0,8.44,1.91],[0,-1,0],28,[.52,.49,.435]],
   [[0,4,3.57],[0,0,-1],76,[.203,.125,.077]]
 ]
 const dot=(a,b)=>a.reduce((s,x,k)=>s+x*b[k],0)
 const form=panels.map(([p,n])=>{
   const row=panels.map(([q,m,area])=>{
     const d=q.map((v,k)=>v-p[k]),r2=dot(d,d)
     return r2?Math.max(0,dot(n,d))*Math.max(0,-dot(m,d))*area/(r2*(Math.PI*r2+area)):0
   })
   const f=Math.max(1,row.reduce((a,b)=>a+b,0)/.86)
   return row.map(v=>v/f)
 })
 function solve(direct,out,at,passes=3){
   let incoming=direct
   for(let step=0;step<passes;step++){
     const next=new Float64Array(18)
     for(let i=0;i<6;i++)for(let c=0;c<3;c++){
       const k=i*3+c
       const energy=panels[i][3][c]*incoming[k]
       out[at+k]+=energy
       for(let j=0;j<6;j++)next[j*3+c]+=form[j][i]*energy
     }
     incoming=next
   }
 }
 return {form,solve}
}
function shopLighting(shops,sight){
 const field=new Float32Array(11*18),transfer=roomTransfer()
 let prior=null,casts=0
 // Trace against the same detailed roofs, stalls and furniture as the camera.
 function update(sun,daylight,intensity){
   const state=[...sun,daylight,intensity]
   if(prior&&state.every((x,k)=>Math.abs(x-prior[k])<.002))return
   prior=state;field.fill(0);casts=0
   for(const [i,r] of shops.entries()){
     sight.prepare(r.x,r.y,27)
     const front=-r.h*sun[0]+r.c*sun[1]
     const lit=(x,y,z,direction)=>{
       const p=[r.x+(x*r.c-y*r.h)*r.s,r.y+(x*r.h+y*r.c)*r.s,r.z+z*r.s]
       casts++
       return sight.cast(p,p.map((v,k)=>v+direction[k]*18))?0:1
     }
     let threshold=0,street=0
     if(sun[2]>.02){
       for(const x of [-.9,.59,1.64]){
         street+=lit(x,7.38,.21,sun)/3
         if(front>0)threshold+=lit(x,3.75,.51,sun)/3
       }
     }
     const facing=Math.max(0,front),sky=.38+.62*daylight
     const direct=new Float64Array(18)
     const side=i===2||i===7||i===9?3:2
     const hasScreen=[1,2,3,6,7,9].includes(i)
     for(let c=0;c<3;c++){
       const sunlight=[3.1,2.48,1.83][c]*intensity
       const reflection=[.37,.251,.148][c]*street*Math.max(0,sun[2])*sunlight
       const ambient=[.37,.475,.61][c]*sky
       direct[c]=ambient+.84*reflection+threshold*sunlight*Math.max(0,sun[2])
       direct[3+c]=ambient*.115+reflection*.13
       direct[6+c]=direct[9+c]=ambient*.25+reflection*.41
       if(hasScreen)direct[side*3+c]+=[.36,.286,.183][c]*sky
       direct[12+c]=ambient*.148+reflection*.17
       direct[15+c]=ambient*.122+reflection*.43
     }
     transfer.solve(direct,field,i*18)
   }
 }
 return {field,update,get casts(){return casts}}
}
