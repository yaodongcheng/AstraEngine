// Millimetre-size ballistic drops, depth-tested before MSAA resolve.
const spray=program(`
uniform mat4 vp;
uniform vec4 bead[48];
uniform float scale;
out float fade;
void main(){
 vec4 q=bead[gl_VertexID];
 gl_Position=vp*vec4(q.xyz,1.);
 float d=q.w*scale/max(gl_Position.w,.08);
 gl_PointSize=clamp(d,1.,8.);
 fade=smoothstep(.48,1.86,d);
}`,`
in float fade;
uniform float day;
out vec4 pixel;
void main(){
 vec2 u=2.*gl_PointCoord-1.;
 float r=dot(u,u);
 if(r>1.)discard;
 float sparkle=exp(-6.*dot(u+vec2(.21,.34),u+vec2(.21,.34)));
 vec3 c=mix(vec3(.15,.205,.23),vec3(.86,.93,1.),sparkle+.19*r);
 pixel=vec4(c*day,fade*(.37+.44*sparkle)*(1.-smoothstep(.65,1.,r)));
}`)
const beadData=new Float32Array(4*48)
function drawSpray(matrix,level,day,width){
 const n=wake.points(beadData,level)
 stats.wake.drops=n
 if(!n)return
 gl.useProgram(spray.id)
 gl.uniformMatrix4fv(spray.loc.vp,false,matrix)
 gl.uniform4fv(spray.loc['bead[0]'],beadData)
 gl.uniform1f(spray.loc.scale,width*Math.hypot(matrix[0],matrix[4],matrix[8]))
 gl.uniform1f(spray.loc.day,day)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 gl.depthMask(false)
 gl.drawArrays(gl.POINTS,0,n)
 gl.depthMask(true);gl.disable(gl.BLEND)
}
