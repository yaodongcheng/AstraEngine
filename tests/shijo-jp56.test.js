import {test} from 'node:test'
import assert from 'node:assert/strict'
import {streetMotionAtlas} from '../tools/kyoto-actor/shijo-jp56.js'
import {packAffine} from '../tools/kyoto-living/affine.js'
import {townPlayer} from '../tools/kyoto-actor/town-player.js'
import {gzipSync} from 'node:zlib'
import * as anim from '../src/animation.js'

test('A wrapped animation texture keeps each visible pose and per-instance controls independent',()=>{
 const stats={},limit=4,n=63,stride=28+16*n
 const profile={n,sample:(clip,row)=>[row+clip.offset],pack:(out,offset,pose)=>{
  for(let i=0;i<n;i++)out[offset+i*16]=pose[0]+i
 }}
 const bank=streetMotionAtlas(profile,limit,stats),pixels=10+3*n
 const texture=new Float32Array(bank.rows*pixels*4)
 let rowLength=0
 const gl={
  pixelStorei(_,v){rowLength=v},
  texSubImage2D(t,l,x,y,w,h,f,k,buf,offset=0){
   assert(x+w<=pixels&&y+h<=bank.rows)
   for(let j=0;j<h;j++){
    const start=offset+j*(rowLength||w)*4
    texture.set(buf.subarray(start,start+4*w),4*((y+j)*pixels+x))
   }
  }
 }
 const poses=new Float32Array(stride*limit),controls=new Float32Array(limit*12)
 const walk={name:'walk',offset:100},carry={name:'carry',offset:200}
 let hits=0,wraps=0
 for(let frame=0;frame<240;frame++){
  bank.begin()
  const expected=[]
  for(let i=0;i<limit;i++){
   poses[stride*i]=frame+i;controls[i*12+11]=frame-i
   const row=Math.floor(frame/2)%11,clip=i===2&&frame%3?carry:walk
   const child=i===1&&frame%4!==0
   if(i===3){
    bank.write(i,[500+frame])
    expected.push(500+frame)
   }else{
    bank.write(i,{clip,row,level:2,kind:child?5:1},child?pose=>{pose[0]+=1000}:null)
    expected.push(clip.offset+row+(child?1000:0))
   }
  }
  bank.upload(gl,poses,controls,limit,packAffine)
  assert.equal(rowLength,0)
  hits+=stats.poseHits
  if(Math.floor(bank.ids[3]/limit)<Math.floor(bank.ids[0]/limit))wraps++
  for(let i=0;i<limit;i++){
   const instance=bank.ids[i],row=Math.floor(instance/limit)
   assert.equal(instance%limit,i)
   assert.equal(texture[4*pixels*i],frame+i)
   assert.equal(texture[4*pixels*i+39],frame-i)
   for(const j of [0,11,20,21,55,56,57,58,62])assert.equal(texture[(row*pixels+10+3*j)*4],expected[i]+j)
  }
  assert.equal(stats.livePoses,1)
  assert.equal(stats.poseUploadBytes,(limit*10+(limit-stats.poseHits)*189)*16)
 }
 assert(hits>120&&wraps>3)
})

test('Returning from a shared row restores the actor clock before blending or inspection',async()=>{
 const human={n:1,parents:[-1],names:['root'],index:{root:0},
  bind:Float32Array.of(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),rest:Float32Array.of(0,0,0,0,0,0,1)}
 const clips=Array.from({length:49},(_,i)=>({name:'clip'+i,aliases:i<3?['alias'+i]:[],duration:1,frames:2}))
 const data=new Float32Array(clips.flatMap((c,i)=>[i,0,0,0,0,0,1,i+1,0,0,0,0,0,1]))
 const bank={manifest:{clips},data:gzipSync(Buffer.from(data.buffer)).toString('base64')}
 await assert.rejects(townPlayer(anim,human,bank,{human:{...human}}),/same human rig/)
 const player=await townPlayer(anim,human,bank,{human,live:p=>p.slice(),select:(clip,frame)=>({clip,frame})})
 const actor={motion:'clip0',motionTime:.75,blendClips:true}
 assert.equal(player.sample(actor,0,false,2).frame,.75)
 actor.motion='clip1';actor.motionTime=.25
 assert.equal(player.sample(actor,.05,false,2)[0],.75)
 assert.equal(player.sample(actor,.12,false,2)[0],1)
 assert.equal(player.sample(actor,.22,false,2).frame,.25)
 assert.equal(player.sample(actor,.23)[0],1.25)
 assert.equal(actor.motionTime,.25)
})
