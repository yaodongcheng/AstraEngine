import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { area, town } from './studies/town.js'
import { battle, battleGuide, pendingBattleFiles } from './studies/battle.js'
import { topics, history } from './studies/topics.js'

export const registry=[
  town,...battle.map(s=>({...s,guide:battleGuide})),
  {id:'environment',title:'自然环境与建筑渲染示例',tags:'环境 植被 天空 地形 光照 渲染 environment terrain',entry:'examples/environment/index.html',files:['docs/environment.md','docs/stability.md']},
  {id:'elements',title:'三维元素反应实验场',tags:'元素 反应 地表 积水 粒子 特效 elements weather',entry:'examples/elements/index.html',files:['examples/elements/README.md','docs/quality-progress.md']},
  {id:'art',title:'美术资源与动作管线',tags:'资源 美术 角色 动画 动作 音频 战斗 art motion audio',entry:'docs/art-pipeline.md',files:['docs/quality-progress.md','ResourceLibrary/README.md']},
  ...topics
]

const filename=url=>url.split(/[?#]/)[0]
const local=p=>/^(input|preview)\//.test(p)||p.startsWith(area)||/^ResourceLibrary\/(characters|reference)\/studies\//.test(p)
const legacyPaths=r=>Object.values(r).filter(x=>typeof x==='string'&&
  /^(ResourceLibrary|input|preview|docs|tools|examples|tests)\/[^\n]+\.[\w-]+(?:[?#].*)?$/.test(x))

export function matches(values,terms){
  const text=values.join(' ').toLowerCase()
  return terms.every(t=>t.toLowerCase()==='ai'?/\bai\b/.test(text):text.includes(t.toLowerCase()))
}

// Resolve only registered files. Never recursively scan or follow local resource junctions.
function regular(root,path){
  let file=root
  const parts=path.split('/')
  for(const [i,part] of parts.entries()){
    if(!part||part==='.'||part==='..'||/[\\:]/.test(part))throw Error('Invalid study path '+path)
    file=join(file,part)
    const stat=lstatSync(file,{throwIfNoEntry:false})
    if(!stat||stat.isSymbolicLink())return false
    if(i===parts.length-1)return stat.isFile()
    if(!stat.isDirectory())return false
  }
}

export function inspectStudies(root,terms=[],entries=registry,{shared=false,exact=false}={}){
  const hashes=new Map()
  return entries.filter(r=>exact?r.id===terms[0]:matches([
    ...Object.values(r).filter(x=>typeof x==='string'),...(r.views??[]),...(r.files??[]),
    ...(r.modules??[]),...Object.keys(r.fingerprints??{})
  ],terms)).map(r=>{
    const missing=[],changed=[],unchecked=[],optionalMissing=[],localMissing=[]
    const pins=new Map()
    for(const [url,hash] of Object.entries(r.fingerprints??{})){
      const path=filename(url)
      if(pins.has(path)&&pins.get(path)!==hash)throw Error('Conflicting fingerprints '+path)
      pins.set(path,hash)
    }
    const required=new Set([r.entry,...(r.views??[]),...(r.files??[]),...legacyPaths(r),
      ...pins.keys()].map(filename))
    const candidate=r.candidate&&filename(r.candidate)
    if(candidate)required.add(candidate)
    const workspace=[...required].filter(path=>pendingBattleFiles.has(path))
    const workspaceMissing=workspace.filter(path=>!regular(root,path))
    const present=new Set()
    for(const path of required){
      if(shared&&(local(path)||workspace.includes(path))){unchecked.push(path);continue}
      if(!regular(root,path)){
        // The regional map is local. Keep the legacy shared-document result separate.
        if(r.localCandidate&&path===candidate)localMissing.push(path)
        else missing.push(path)
        continue
      }
      present.add(path)
      const expected=pins.get(path)
      if(expected!==undefined){
        if(!hashes.has(path))hashes.set(path,createHash('sha256').update(readFileSync(join(root,path))).digest('hex'))
        if(hashes.get(path)!==expected)changed.push(path)
      }
    }
    for(const path of r.optional??[]){
      if(shared)unchecked.push(path)
      else if(!regular(root,path))optionalMissing.push(path)
    }
    const candidatePresent=candidate&&!unchecked.includes(candidate)?present.has(candidate):undefined
    return {...r,required:[...required],workspace,workspaceMissing,missing,localMissing,changed,optionalMissing,unchecked,candidatePresent,
      ok:!missing.length&&!localMissing.length&&!changed.length&&candidatePresent!==false}
  })
}

export function studyInventory(root){
  const known=Object.keys(history)
  let dirs=[]
  try{dirs=readdirSync(join(root,area),{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name)}
  catch(e){if(e.code!=='ENOENT')throw e}
  return {folders:known.map(id=>({id,entry:history[id],present:regular(root,history[id])})),
    unregistered:dirs.filter(id=>!known.includes(id))}
}
