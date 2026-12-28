// Staging buffers are single-owner and never detached while a consumer is active.
const sceneLife={
 closed:false,released:0,held:new Set(),gpu:new Map(),loop:null,
 hold(a){this.held.add(a.buffer||a);return a},
 free(a){
  const b=a.buffer||a,n=b.byteLength
  this.held.delete(b)
  if(!n)return
  if(typeof b.transfer==='function')b.transfer(0)
  else if(typeof structuredClone==='function')structuredClone(b,{transfer:[b]})
  if(!b.byteLength)this.released+=n
 },
 attach(gl){
  if(!gl)return
  const loss=gl.getExtension('WEBGL_lose_context')
  for(const type of ['Buffer','Framebuffer','Program','Query','Renderbuffer','Shader','Texture','VertexArray']){
   const alloc=gl['create'+type].bind(gl),del=gl['delete'+type].bind(gl)
   gl['create'+type]=(...args)=>{
    const obj=alloc(...args)
    if(obj)this.gpu.set(obj,del)
    return obj
   }
   gl['delete'+type]=obj=>{this.gpu.delete(obj);del(obj)}
  }
  addEventListener('pagehide',()=>{
   if(this.closed)return
   this.closed=true
   this.loop?.dispose()
   this.loop=null
   for(const b of this.held)this.free(b)
   if(!gl.isContextLost()){
    gl.useProgram(null)
    gl.bindVertexArray(null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    for(const [obj,del] of this.gpu)del(obj)
    gl.canvas.width=gl.canvas.height=1
    gl.flush()
    loss?.loseContext()
   }
   this.gpu.clear()
  },{once:true})
  // A restored page has deliberately dropped its GPU objects.
  addEventListener('pageshow',e=>{if(e.persisted&&this.closed)location.reload()})
 }
}
