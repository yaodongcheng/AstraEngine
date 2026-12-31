import {test} from 'node:test'
import assert from 'node:assert/strict'
import {splitScalp} from '../tools/face-fit/catalog-seam.js'

function triangle(z, u=.25) {
 const point=(x,t)=>[x,.05,z,0,0,1,t,.011,1,0,0,0]
 return new Float32Array([...point(0,u),...point(-.008,.74),...point(-.012,.76),
                          ...point(.013,.27),...point(.017,.24)])
}

test('Crown seam separates two texture islands without changing any triangle in 3D',()=>{
 const src=triangle(1.65)
 const index=new Uint16Array([0,1,2,0,3,4,1,0,2])
 const input=src.slice(),original=index.slice()
 const [out,faces]=splitScalp(src,index)
 assert.deepEqual(src,input)
 assert.deepEqual(index,original)
 assert.equal(out.length,src.length+12)
 assert.deepEqual([...faces],[5,1,2,0,3,4,1,5,2])
 for(let i=0;i<index.length;i++)for(let k=0;k<12;k++){
  const t=src[index[i]*12+k]
  assert.equal(out[faces[i]*12+k],faces[i]===5&&k===6?1-t:t)
 }
})

test('Lip corners and continuous head UVs remain untouched',()=>{
 const index=new Uint16Array([0,1,2])
 for(const src of [triangle(1.47),triangle(1.66,.73)]){
  const [out,faces]=splitScalp(src,index)
  assert.deepEqual(out,src)
  assert.deepEqual(faces,index)
 }
})
