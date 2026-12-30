// In-memory browser fixtures. No project process, filesystem server or live requests.
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict')
const [pw,three,folder,run='test',fit='town']=process.argv.slice(2),out=path.join(folder,run)
const input=path.join(folder,fit,'0/face.gltf')
require('../kyoto-actor/legacy-head.cjs').checkUpstream(path.resolve(input))
const files=new Map([
 ['/face.gltf',input],['/refine-head.js',path.join(__dirname,'refine-head.js')],
 ['/export.js',path.join(three,'examples/jsm/exporters/GLTFExporter.js')],
 ...['build/three.module.js','build/three.core.js','examples/jsm/loaders/GLTFLoader.js','examples/jsm/utils/BufferGeometryUtils.js','examples/jsm/utils/SkeletonUtils.js'].map(f=>['/'+f,path.join(three,f)]),
 ...['rig','surface','hair','fibres'].map(f=>['/portrait-'+f+'.js',path.join(__dirname,'../portrait-'+f+'.js')])
])
fs.mkdirSync(out)
async function runCheck(){
 const browser=await require(pw).chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:900,height:900},offline:true})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
  await page.route('**/*',route=>{
   const u=new URL(route.request().url())
   const p=u.pathname
   if(u.origin!=='https://portrait.invalid')return route.abort()
   if(p==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/build/three.module.js"}}</script>'})
   return files.has(p)?route.fulfill({path:files.get(p),contentType:p.endsWith('.js')?'text/javascript':'model/gltf+json'}):route.abort()
  })
  await page.goto('https://portrait.invalid/')
  const info=await page.evaluate(async fit=>{
   const T=await import('three'),{GLTFLoader}=await import('/examples/jsm/loaders/GLTFLoader.js')
   const {createBust,exportBust}=await import('/portrait-rig.js')
   const {scene}=await new GLTFLoader().loadAsync('/face.gltf')
   const head=createBust(T,scene.children[0],{hairStyle:{tail:'fold',tie:.92,ribbon:0x292627},beard:'pointed'})
   if(fit){
    const {refineHead,batchBeard}=await import('/refine-head.js')
    const {mergeGeometries}=await import('/examples/jsm/utils/BufferGeometryUtils.js')
    refineHead(T,head,fit)
    batchBeard(T,head,mergeGeometries)
   }
   window.saveHead=async()=>{
    const {GLTFExporter}=await import('/export.js')
    head.root.rotation.y=0
    head.pose(0,0,{})
    for(const name of ['Lapels','Robe','Lining'])head.slots[name].visible=false
    head.root.updateMatrixWorld(true)
    const bytes=await exportBust(T,GLTFExporter,head)
    const loaded=await new GLTFLoader().parseAsync(bytes,'')
    const names=[]
    loaded.scene.traverse(obj=>{if(obj.isMesh)names.push(obj.name)})
    const mixer=new T.AnimationMixer(loaded.scene)
    mixer.clipAction(loaded.animations[0]).play()
    const replay=loaded.scene.getObjectByName('Head_and_neck')
    const gaps=[]
    for(const time of [0,2.33,4.5]){
     mixer.setTime(time)
     loaded.scene.updateMatrixWorld(true)
     const a=replay.getVertexPosition(159,new T.Vector3())
     gaps.push(a.distanceTo(replay.getVertexPosition(145,new T.Vector3()))*1000)
    }
    return {names,gaps,data:new Uint8Array(bytes).toBase64()}
   }
   const view=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true})
   renderer.setSize(900,900)
   document.body.appendChild(renderer.domElement)
   const camera=new T.PerspectiveCamera(23,1,.01,3)
   camera.position.set(0,0,.81)
   view.background=new T.Color(0x596061)
   const key=new T.DirectionalLight(0xffebd4,2.15)
   key.position.set(2,2,3)
   view.add(head.root,key,new T.HemisphereLight(0xf1f7ff,0xd4afa1,1.28))
   const {skull,rim,start,seam}=head
   window.render=(angle,yaw,close)=>{
    head.root.rotation.y=angle
    head.pose(yaw,0,{blink:close})
    renderer.render(view,camera)
    const pos=i=>skull.getVertexPosition(i,new T.Vector3())
    return {angle,yaw,close,eyeGap:10*pos(159).distanceTo(pos(145)),
     seam:Math.max(...rim.map((j,i)=>10*pos(j).distanceTo(pos(start+i)))),
     neckRadius:10*pos(seam+9).distanceTo(pos(seam+27))/2,
     draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}
   }
   return {version:T.REVISION,vertices:skull.geometry.getAttribute('position').count,targets:skull.morphTargetDictionary}
  },process.argv[7]?JSON.parse(fs.readFileSync(path.join(folder,process.argv[7]))):null)
  const poses=[]
  for(const [id,...args] of [['face',0,0,0],['closed',0,0,1],['turn',.25,.55,.1],['side',-1.5,0,0],['hair',3,0,0]]){
   const stats=await page.evaluate(v=>window.render(...v),args)
   poses.push({id,...stats})
   await page.screenshot({path:path.join(out,id+'.jpg'),quality:95})
  }
  const {names,gaps,data}=await page.evaluate(()=>window.saveHead())
  const binary=Buffer.from(data,'base64')
  fs.writeFileSync(path.join(out,'head.glb'),binary,{flag:'wx'})
  const report={browser:browser.version(),info,poses,errors,names,gaps,bytes:binary.length}
  console.log(JSON.stringify(report))
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2))
  assert.deepEqual(errors,[])
  assert(poses[0].eyeGap>1&&poses[1].eyeGap<.01)
  assert(poses.every(p=>p.seam<.01))
  assert(gaps[0]>1&&gaps[1]<gaps[0]*.2)
 }finally{await browser.close()}
}
runCheck()
