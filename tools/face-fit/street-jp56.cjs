// Consume the exact infantry contract used by Front. Only the topology and
// shared JS enter the street. No battle meshes, bind data or clips are copied.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {sha}=require('./inputs.cjs')
function infantrySource(root=process.env.TAIKOU_ROOT||'D:/AstraProjects/Taikou3d'){
 const read=file=>fs.readFileSync(path.join(root,file),'utf8').replaceAll('\r','')
 const shared=read('src/web/shared/character-render.mjs')
 const {parents}=JSON.parse(read('labs/front/assets.json'))
 const source=shared.match(/const joints=.+/)[0]+'\n'+shared.slice(shared.indexOf('export const decodeSheet'),shared.indexOf('export async function makeAtlas'))
 const hash=sha(JSON.stringify(parents)+source)
 assert.equal(hash,'91186cd4475e2594a53a4c7df05f37c3b5fa4178a8f4f083b9621181d882af11','Review JP56 topology, sockets and shared renderer together')
 return {hash,code:'(createPoseWriter=>{\n'+source.replaceAll('export ','')+
  '\nreturn {parents:'+JSON.stringify(parents)+',joints,bindInfantry,bakeInfantry}})'}
}
module.exports={infantrySource}
