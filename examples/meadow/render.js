import {sunDirection} from '../../src/core.js'
import {createProgram,noiseTexture,shadowMap} from '../../src/webgl.js'
import {landscape} from './land.js'
import {foliage} from './foliage.js'
import {bladeVertex,bladeFragment,skyVertex,skyFragment,groundVertex,groundFragment,plantVertex,plantFragment} from './light.js'

export function meadowRenderer(gl){
  const land=landscape()
  const blade=createProgram(gl,bladeVertex,bladeFragment)
  const sky=createProgram(gl,skyVertex,skyFragment)
  const ground=createProgram(gl,groundVertex,groundFragment)
  const plant=createProgram(gl,plantVertex,plantFragment)
  gl.activeTexture(gl.TEXTURE0)
  const grain=noiseTexture(gl,341)
  gl.activeTexture(gl.TEXTURE1)
  const atlas=foliage(gl)
  gl.activeTexture(gl.TEXTURE2)
  const shadows=shadowMap(gl,4096)
  const depth=createProgram(gl,groundVertex,`void main(){}`)
  const grassDepth=createProgram(gl,bladeVertex,`void main(){}`)
  function buffer(target,data){
    const handle=gl.createBuffer()
    gl.bindBuffer(target,handle)
    gl.bufferData(target,data,gl.STATIC_DRAW)
    return handle
  }
  function geometry(data,instances=false,indices=null,ribbons=false){
    const vao=gl.createVertexArray()
    gl.bindVertexArray(vao)
    const vertices=buffer(gl.ARRAY_BUFFER,instances?new Float32Array(data):data)
    for(let i=0;i<(instances?2:1);i++){
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,4,gl.FLOAT,false,instances?32:16,16*i)
      gl.vertexAttribDivisor(i,instances?1:0)
    }
    if(indices)buffer(gl.ELEMENT_ARRAY_BUFFER,indices)
    function draw(){
      gl.bindVertexArray(vao)
      if(indices)gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0)
      else if(ribbons)gl.drawArraysInstanced(gl.TRIANGLES,0,81,data.length/8)
      else if(instances)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,data.length/8)
      else gl.drawArrays(gl.TRIANGLES,0,data.length/4)
    }
    draw.vertices=vertices
    return draw
  }
  const surface=geometry(land.ground,false,land.indices), stones=geometry(land.stones)
  const blades=geometry(land.blades,true,null,true)
  const plants=[land.trees,land.grass].map(list=>geometry(list,true))
  const reeds=geometry(land.reeds,true)
  const order=Uint32Array.from({length:land.reeds.length/8},(_,i)=>i*8)
  const sorted=new Float32Array(land.reeds.length)
  let sortedYaw
  function drawReeds(yaw){
    // Back-to-front by horizontal depth. Camera translation cannot change this order.
    if(sortedYaw!==yaw){
      const dx=Math.sin(yaw),dy=Math.cos(yaw),data=land.reeds
      order.sort((a,b)=>(data[b]-data[a])*dx+(data[b+1]-data[a+1])*dy)
      let k=0
      for(const start of order)for(let j=0;j<8;j++)sorted[k++]=data[start+j]
      gl.bindBuffer(gl.ARRAY_BUFFER,reeds.vertices)
      gl.bufferData(gl.ARRAY_BUFFER,sorted,gl.DYNAMIC_DRAW)
      sortedYaw=yaw
    }
    gl.depthMask(false)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    reeds()
    gl.disable(gl.BLEND)
    gl.depthMask(true)
  }
  let shadowHour=-1
  function draw({camera,center,forward,sx,aspect,yaw,time,hour,w,h}){
    gl.viewport(0,0,w,h)
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,grain)
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,atlas)
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,shadows.texture)
    const sun=hour===0?sunDirection(-63,43):hour===1?sunDirection(100,6):sunDirection(-154,25)
    function use(program){
      gl.useProgram(program)
      const loc=name=>gl.getUniformLocation(program,name)
      gl.uniform1f(loc('time'),time)
      gl.uniform1i(loc('hour'),hour)
      gl.uniform3fv(loc('eye'),center)
      gl.uniform3fv(loc('sun'),sun)
      gl.uniformMatrix4fv(loc('matrix'),false,camera.matrix)
      return loc
    }
    // Cache the road's cast shadows at the resting blade pose for each light.
    const lightSpace=[1/12,0,0,0, 0,1/34,0,0,
      -sun[0]/sun[2]/12,-sun[1]/sun[2]/34,-.25,0, 0,0,0,1]
    if(hour!==shadowHour){
      gl.enable(gl.DEPTH_TEST)
      shadows.draw(()=>{
        for(const [program,draw] of [[depth,stones],[grassDepth,blades]]){
          const loc=use(program)
          gl.uniformMatrix4fv(loc('matrix'),false,lightSpace)
          gl.uniform1f(loc('time'),0)
          draw()
        }
      })
      shadowHour=hour
      gl.viewport(0,0,w,h)
    }
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(null)
    let loc=use(sky)
    gl.uniform3fv(loc('forward'),forward)
    gl.uniform3fv(loc('right'),camera.right.map(v=>v/sx))
    gl.uniform3fv(loc('up'),camera.up.map(v=>v/(sx*aspect)))
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.enable(gl.DEPTH_TEST)
    loc=use(ground)
    gl.uniform1i(loc('shadow'),2)
    gl.uniformMatrix4fv(loc('lightSpace'),false,lightSpace)
    gl.uniform1i(loc('stone'),0);surface()
    gl.uniform1i(loc('stone'),1);stones()
    use(blade);blades()
    loc=use(plant)
    gl.uniform3fv(loc('side'),camera.right)
    gl.uniform1i(loc('atlas'),1)
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    for(const draw of plants)draw()
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    drawReeds(yaw)
  }
  return {draw,height:land.heightAt}
}
