import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import carrier from '../tools/kiyosu/carrier.cjs'
import code from '../tools/kiyosu/codec.cjs'
import order from '../tools/kiyosu/order.cjs'

test('Kiyosu carrier preserves binary data across block boundaries and HTML decoding',()=>{
 const decoder=new TextDecoder('windows-1252')
 for(const length of [0,1,459,460,461,920,1025]){
  const bytes=Uint8Array.from({length},(_,i)=>i)
  const carrierBytes=carrier.encode253(bytes)
  for(const reserved of [0,13,60])assert.equal(carrierBytes.includes(reserved),false)
  assert.deepEqual(carrier.decode253(decoder.decode(carrierBytes),length),bytes)
 }
})
test('Kiyosu decodes the full byte range and reverses index order for each mesh',()=>{
 const bytes=Uint8Array.from({length:2048},(_,i)=>i)
 assert.deepEqual(code(code(null,bytes.length,bytes),bytes.length),bytes)
 const meta={keys:['a','b'],items:{a:[3,2],b:[3,1]}}
 const planar=Uint8Array.of(0,6,0,2,0,4,0,0,0)
 const encoded=order(planar,meta,false)
 assert.deepEqual(order(encoded,meta,true),planar)
 assert.throws(()=>order(Uint8Array.of(...encoded,0),meta,true),/Index stream size/)
})

// Exercise Kiyosu's per-document owner without building a WebGL context.
const source=readFileSync(new URL('../tools/kiyosu/lifetime.js',import.meta.url),'utf8')
function setup(){
 const events={},counts={loop:0,lost:0,reload:0}
 const life=vm.runInNewContext(source+';sceneLife',{structuredClone,
  addEventListener:(k,f)=>events[k]=f,location:{reload(){counts.reload++}}})
 const objects=new Set()
 const gl={canvas:{width:10,height:12},useProgram(){},bindVertexArray(){},bindFramebuffer(){},flush(){},
  getExtension(){return {loseContext(){counts.lost++}}},isContextLost(){return false}}
 for(const k of ['Buffer','Framebuffer','Program','Query','Renderbuffer','Shader','Texture','VertexArray']){
  gl['create'+k]=()=>{let t={k};objects.add(t);return t}
  gl['delete'+k]=o=>assert.ok(objects.delete(o),'double delete')
 }
 life.attach(gl)
 life.loop={dispose(){counts.loop++}}
 return {life,events,gl,objects,counts}
}
test('Kiyosu drops staging arrays independently from the live height field',()=>{
 const {life,events}=setup()
 const heights=life.hold(new Float32Array([1.25])),mesh=new Uint32Array(360)
 life.free(mesh.subarray(1));life.free(mesh)
 assert.equal(mesh.byteLength,0);assert.equal(life.released,1440);assert.equal(heights[0],1.25)
 events.pagehide()
 assert.equal(heights.byteLength,0);assert.equal(life.held.size,0)
})
test('resize, query retirement, exit and restored history do not reuse deleted GL objects',()=>{
 const {life,events,gl,objects,counts}=setup()
 events.pageshow({persisted:false});assert.equal(counts.reload,0)
 gl.deleteFramebuffer(gl.createFramebuffer())
 for(let i=0;i<100;i++)gl.deleteQuery(gl.createQuery())
 assert.equal(life.gpu.size,0)
 gl.createVertexArray();gl.createProgram();gl.createTexture();gl.createRenderbuffer();gl.createBuffer()
 assert.equal(life.gpu.size,5)
 events.pagehide();events.pagehide()
 assert.equal(objects.size,0);assert.equal(life.gpu.size,0);assert.equal(life.loop,null)
 assert.equal(counts.loop,1);assert.equal(counts.lost,1)
 events.pageshow({persisted:true});assert.equal(counts.reload,1)
})
test('prior context loss still closes Kiyosu ownership without requesting another loss',()=>{
 const {life,events,gl,counts}=setup()
 gl.createTexture();gl.isContextLost=()=>true
 events.pagehide()
 assert.equal(life.gpu.size,0);assert.equal(counts.lost,0);assert.equal(counts.loop,1)
})
