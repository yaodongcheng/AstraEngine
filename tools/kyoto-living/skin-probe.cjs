// Isolated transform feedback on Astra-owned test vertices and motion only.
// No character render, vendor data or timing measurement.
const assert=require('node:assert/strict')
const {manifest}=require('../kyoto-actor/bind.cjs')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {cityRigOrder}=require('./rig-order.js')
const {livingRig}=require('./motion.js')
const {packAffine,affineBones}=require('./affine.js')
const {skinStream}=require('./skin-pack.cjs')
const {skinGLSL,bindSkin}=require('./skin-stream.js')
const {verifyGPU}=require('./pose-capacity.cjs')

function fixture(h,hash,width){
 const jointNames=h.names.slice().reverse()
 const sets=Array.from({length:width/4},()=>({joints:[],weights:[]}))
 const vertices=[]
 for(let i=0;i<h.n;i++){
  const j=h.index[jointNames[i]]*16+12
  vertices.push(-h.bind[j]+.012,-h.bind[j+1]-.013,-h.bind[j+2]+.008,.36,.48,.8)
  for(let k=0;k<width;k++){
   const s=sets[k>>2]
   s.joints.push((i+k*13)%h.n)
   s.weights.push(2*(width-k)/(width*(width+1)))
  }
 }
 return {jointNames,hash,sets,vertices}
}

function garment(h,hash){
 const part=require('./wardrobe.js').wardrobe(h).parts.find(p=>p.id==='haori')
 const {v}=part,vertices=[],joints=[],weights=[]
 for(let i=0;i<v.length;i+=18){
  vertices.push(...v.subarray(i,i+6))
  joints.push(v[i+9],v[i+10],0,0)
  weights.push(1-v[i+11],v[i+11],0,0)
 }
 return {hash,jointNames:h.names,sets:[{joints,weights}],vertices}
}

async function probe(browser){
 const h=cityRigOrder(humanoid()).human,hash=manifest(h).hash,n=h.n
 const rig=livingRig(require('@astra/engine/animation'),h),poses=[],table=[],motions=['静立','行走','回头','行礼','正坐','盘坐']
 for(const motion of motions)for(let i=0;i<24;i++){
  const t=i/8,frame=poses.length
  table.push((frame%8)*.125,.25,-.125,frame,...Array(24).fill(0))
  poses.push(rig.sample({id:2,motion,lod:0,motionTime:t},t).slice())
 }
 const rows=poses.length,stride=n*16+28,temp=new Float32Array(stride*rows)
 poses.forEach((m,i)=>temp.set(m,i*stride+28))
 const length=packAffine(temp,rows,n),packed=Buffer.from(temp.buffer,0,length*4).toString('base64')
 const reports=[]
 for(const [label,width] of [['four',4],['eight',8],['haori',4]]){
  const src=label==='haori'?garment(h,hash):fixture(h,hash,width),skin=skinStream(h,src,hash)
  assert.equal(skin.width,width)
  const stream={...skin,vertices:src.vertices,joints:[...skin.joints],weights:[...skin.weights]}
  const page=await browser.newPage({offline:true})
  let result
  try{
   await page.addScriptTag({content:bindSkin.toString()+'\n'+verifyGPU.toString()})
   result=await page.evaluate(data=>window.verifyGPU(data,window.bindSkin),
    {n,rows,table,packed,stream,glsl:affineBones()+'\n'+skinGLSL(width)})
  }finally{await page.close()}
  const raw=Buffer.from(result.feedback,'base64'),out=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
  assert.equal(out.length,8*rows*skin.count)
  let maxPosition=0,maxNormal=0
  // Independent oracle uses the source names and original unsorted weights.
  for(const [f,m] of poses.entries())for(let i=0;i<skin.count;i++){
   const p=table.slice(f*28,f*28+3),d=[0,0,0]
   for(const set of src.sets)for(let l=i*4;l<i*4+4;l++){
    const j=h.index[src.jointNames[set.joints[l]]]*16,w=set.weights[l]
    for(let c=0;c<3;c++){
     p[c]+=m[j+c+12]*w
     for(let k=0;k<3;k++){
      const a=w*m[j+c+4*k]
      p[c]+=a*src.vertices[i*6+k];d[c]+=a*src.vertices[i*6+3+k]
     }
    }
   }
   const offset=(f*skin.count+i)*8,norm=Math.hypot(...d)
   for(let c=0;c<3;c++){
    maxPosition=Math.max(maxPosition,Math.abs(out[offset+c]-p[c]))
    maxNormal=Math.max(maxNormal,Math.abs(out[offset+4+c]-d[c]/norm))
   }
  }
  assert(maxPosition<1e-5&&maxNormal<1e-5,JSON.stringify({maxPosition,maxNormal}))
  reports.push({label,gpu:result.gpu,width,vertices:skin.count,rows,points:rows*skin.count,maxPosition,maxNormal})
 }
 return {hash,motions,reports}
}
async function main(){
 const browser=await require(process.argv[2]).chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{console.log(JSON.stringify(await probe(browser),null,2))}
 finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={fixture,probe}
