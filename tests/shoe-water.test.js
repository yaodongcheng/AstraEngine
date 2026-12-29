import {test} from 'node:test'
import assert from 'node:assert/strict'
import {shoeWater} from '../tools/street-lab/wake.js'

const pool=()=>shoeWater(()=>.022)
const advance=(p,n)=>{for(let i=0;i<n;i++)p.advance(1/60)}
const peak=z=>z.reduce((a,v)=>Math.max(a,Math.abs(v)),0)
test('shoe waves respect isolated water, stay finite, and calm down',()=>{
 const p=shoeWater(x=>Math.abs(x-.16)<.014?0:.041)
 p.hit(0,0,Math.PI/2,1.37,0,1)
 advance(p,18)
 assert.ok(peak(p.height)>.0001&&peak(p.height)<.02)
 assert.ok(p.height.every((v,i)=>i%256<150||v===0))
 assert.ok(p.height.some((v,i)=>i%256<106&&Math.abs(v)>.00001))
 advance(p,90)
 assert.equal(p.active,false)
 assert.equal(peak(p.height),0)
})
test('water field tracks the sole axis, release, clock and reset without altering rain',()=>{
 const a=pool(),b=pool(),turn=pool()
 for(const p of [a,b,turn])p.hit(0,0,p===turn?1.57:0,1.4,0,1)
 advance(a,12);advance(turn,12)
 for(let i=0;i<6;i++)b.advance(1/30)
 assert.ok(a.height.every((v,i)=>b.height[i]===v))
 assert.ok(a.height.some((v,i)=>Math.abs(v-turn.height[i])>.0001))
 a.release(0,0,0)
 advance(a,4);advance(b,4)
 assert.ok(a.height.some((v,i)=>Math.abs(v-b.height[i])>.0001))
 const map=new Uint8Array(256*256*4).fill(41)
 a.slopes(map)
 assert.ok(map.every((v,i)=>i%4>=2||v===41))
 assert.ok(map.some((v,i)=>i%4>=2&&v!==128))
 a.reset();a.slopes(map)
 assert.ok(map.every((v,i)=>v===(i%4<2?41:128)))
})
test('drops arc above the surface, settle, and do not launch off a dry patch',()=>{
 const p=pool(),land=shoeWater(()=>0),dst=new Float32Array(48*4)
 for(const q of [p,land])q.hit(0,0,1.57,1.37,-.012,1)
 advance(p,6);advance(land,6)
 assert.equal(land.points(dst,-.012),0)
 const drops=p.points(dst,-.012)
 assert.ok(drops>0&&drops<=15)
 for(let j=0;j<drops;j++){
   assert.ok(dst[j*4+2]>=-.0121&&dst[j*4+2]<.024)
   assert.ok(dst[j*4+3]<.0024)
 }
 advance(p,23)
 assert.equal(p.points(dst,-.012),0)
 p.release(0,0,1.57);advance(p,6)
 assert.ok(p.points(dst,-.012)>0)
 p.reset()
 assert.equal(p.points(dst,-.012),0)
})
test('successive contacts preserve the old world-space disturbance without tiling',()=>{
 for(const sign of [-1,1]){
   const p=pool()
   p.hit(0,0,0,1,0,1);advance(p,11)
   const old=p.height.slice()
   p.hit(.36*sign,.45*sign,0,1,0,1)
   for(let i=0;i<p.height.length;i++){
     const x=i%256+sign*48,y=(i>>8)+sign*60
     if(x>0&&x<255&&y>0&&y<255)assert.equal(p.height[i],old[x+y*256])
     else assert.equal(p.height[i],0)
   }
   p.hit(-5,1,0,1,0,1)
   assert.equal(peak(p.height),0)
 }
})
