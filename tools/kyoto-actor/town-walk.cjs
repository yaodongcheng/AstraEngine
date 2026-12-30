const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')

module.exports=function townWalk(rig){
 const folder=path.resolve(__dirname,'../../ResourceLibrary/animation/jp-sengoku/packages/town-1.0.0')
 const bytes=execFileSync('python',['-B',path.join(__dirname,'town-walk.py'),folder],{
  input:JSON.stringify({names:rig.names,parents:Array.from(rig.parents),rest:Array.from(rig.rest)})
 })
 const split=bytes.indexOf(10),track=JSON.parse(bytes.subarray(0,split)),cycle=bytes.subarray(split+1)
 if(cycle.length!==track.frames*rig.n*7*4)throw Error('Incomplete town walk')
 track.hash=createHash('sha256').update(cycle).digest('hex')
 return {track,cycle}
}
