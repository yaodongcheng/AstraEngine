import test from 'node:test'
import assert from 'node:assert/strict'
import {dimensions, facialMotion, fitCollar, skullRows} from '../tools/portrait-rig.js'
import {hairStyles,resolveHair,hairGuide,hairSlot,hairRecipe} from '../tools/portrait-hair.js'
import {comb} from '../tools/portrait-fibres.js'

test('transparent roots precede and overlap solid hair on the same guides',()=>{
  // Straight guides on a cylinder. Track the distance along each strand
  // independently of the radial displacement applied to the outer wisps.
  class Point {
    constructor(t){this.t=t}
    set(x,y,z){Object.assign(this,{x,y,z});return this}
    normalize(){return this.set(...[this.x,this.y,this.z].map(v=>v/Math.hypot(this.x,this.y,this.z)))}
    addScaledVector(p,k){return this.set(this.x+p.x*k,this.y+p.y*k,this.z+p.z*k)}
    lerp(p,k){return this.set(this.x*(1-k)+p.x*k,this.y*(1-k)+p.y*k,this.z*(1-k)+p.z*k)}
  }
  const curves=Array.from({length:161},(_,j)=>{
    const a=j*Math.PI/80
    return {getPoint:t=>new Point(t).set(8*Math.cos(a),t*10,8*Math.sin(a))}
  })
  let firstSolid=1,firstRoot=1,lastRoot=0
  function capture(solid){
    return (n,m,vertex,strip=0)=>{
      for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
        const [p,,gain]=vertex(i/n,j/m,i,j)
        assert.ok([p.x,p.y,p.z,gain].every(Number.isFinite))
        if(solid)firstSolid=Math.min(firstSolid,p.t)
        else if(strip===1){
          firstRoot=Math.min(firstRoot,p.t)
          lastRoot=Math.max(lastRoot,p.t)
        }
      }
    }
  }
  comb({Vector3:Point},curves,capture(false),capture(true),null,()=>.5)
  assert.equal(firstRoot,0)
  assert.ok(firstSolid>.1 && firstSolid<lastRoot)
})

test('hair slots preserve the parent and release only the replaced component',()=>{
  const children=new Set(),disposed=[]
  const parent={visible:false,add:child=>children.add(child),remove:child=>children.delete(child)}
  const resource=id=>({dispose:()=>disposed.push(id)})
  const slot=hairSlot(parent,style=>({
    spec:resolveHair(style),
    traverse:fn=>fn({geometry:resource(1),material:{map:resource(2),...resource(3)}})
  }))
  slot.set('crest')
  const first=slot.current
  assert.throws(()=>slot.set('invalid'),RangeError)
  assert.equal(slot.current,first)
  assert.deepEqual(disposed,[])
  slot.set('parted')
  assert.equal(parent.visible,false)
  assert.equal(children.size,1)
  assert.equal(children.has(first),false)
  assert.deepEqual(disposed,[1,2,3])
  slot.set(null)
  slot.set(null)
  assert.equal(children.size,0)
  assert.equal(disposed.length,6)
})

test('hair guides are finite, meet at the nape and fit the new scalp',()=>{
  const rows=skullRows(new Array(468*3).fill(0),5)
  for(const id of Object.keys(hairStyles)){
    const style=resolveHair(id)
    for(let i=-40;i<=40;i++){
      const guide=hairGuide(rows,i/40,style)
      assert.ok(guide.flat().every(Number.isFinite))
    }
    const left=hairGuide(rows,-1,style),right=hairGuide(rows,1,style)
    left.forEach((p,i)=>p.forEach((x,j)=>assert.ok(Math.abs(x-right[i][j])<1e-10)))
  }
  const original=hairGuide(rows,0,hairStyles.crest)
  rows[0][0][1]+=1
  const changed=hairGuide(rows,0,hairStyles.crest)
  assert.equal(changed[0][1]-original[0][1],1)
  assert.deepEqual(changed.at(-1),original.at(-1))
})

test('only supported hair recipes can be restored from a GLB',()=>{
  function file(meta){
    const text=Buffer.from(JSON.stringify({nodes:[{extras:{astraHair:meta}}]}))
    const buf=new ArrayBuffer(20+text.length)
    new Uint32Array(buf,0,5).set([0x46546c67,2,buf.byteLength,text.length,0x4e4f534a])
    new Uint8Array(buf,20).set(text)
    return buf
  }
  const data={spec:hairStyles.high,color:0x231f15}
  assert.deepEqual(hairRecipe(file({...data,version:1})),data)
  assert.throws(()=>hairRecipe(file({...data,version:2})))
  assert.throws(()=>hairRecipe(file({...data,version:1,spec:{...data.spec,tie:1e9}})))
  assert.throws(()=>hairRecipe(new ArrayBuffer(0)))
})

test('neck fit preserves the neutral socket, source heights and skin weights',()=>{
  const vertices=Array.from({length:36},(_,i)=>[i/4,-7,2,.5])
  const profile={vertices,triangles:[[0,1,2]],shoulder:20}
  assert.deepEqual(fitCollar(profile,0),vertices)
  const thick=fitCollar(profile,1)
  assert.ok(thick[8][0]>vertices[8][0])
  assert.equal(thick[8][3],.5)
  assert.equal(thick[8][1],-7)
  assert.throws(()=>fitCollar({...profile,triangles:[[0,1,36]]},0))
  for(const build of [-1,0,1]){
    const {neck,collar}=dimensions(build)
    const rows=skullRows(new Array(468*3).fill(0),neck)
    assert.equal(rows[0].length,36)
    assert.ok(collar>neck)
    assert.ok(Math.abs(rows.at(-1)[9][0]-neck)<1e-6)
  }
  assert.throws(()=>dimensions(2))
})

test('expressions blend over time, blink independently and hold when paused',()=>{
  const sequence=facialMotion()
  const first=sequence(1/60,'happy').happy
  const second=sequence(1/60,'happy').happy
  assert.ok(first>0 && first<second && second<1)
  const transition={...sequence(.05,'angry')}
  assert.ok(transition.happy>0 && transition.angry>0)
  assert.deepEqual(sequence(0,'angry'),transition)
  const a=facialMotion(),b=facialMotion()
  let peak=0
  for(let i=0;i<180;i++)peak=Math.max(peak,a(1/60,'sad').blink)
  for(let i=0;i<90;i++)b(1/30,'sad')
  assert.ok(peak>.9)
  assert.ok(Math.abs(a(0,'sad').sad-b(0,'sad').sad)<1e-6)
  assert.throws(()=>a(-1,'happy'))
})
