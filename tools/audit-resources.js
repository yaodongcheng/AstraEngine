// Review only. Never stage, untrack or delete an input.
import {execFileSync} from 'node:child_process'
import {readFileSync,lstatSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {sha256} from './resource-kit/index.js'

const readmes=new Set(['ResourceLibrary/README.md','ResourceLibrary/animation/README.md',
  'ResourceLibrary/architecture/jp-sengoku/README.md'])
export function review(file,bytes){
  const flags=[]
  if(/^(ResourceLibrary|input)\//i.test(file)&&!readmes.has(file))flags.push('local tree')
  if(/\.(?:tgz|wasm|dll|exe|node|zip)$/i.test(file))flags.push('verify package')
  if(/\.(?:ogg|wav|mp[34]|flac|webp|png|gif|jpe?g|blend|glb|ktx2|fbx|bin|dds|gltf)$/i.test(file))flags.push('asset')
  if(/\.(?:[cm]?js|ts|json|html?|css|in|svg)$/i.test(file)){
    const text=bytes.toString()
    if(/data:[^,\s]{0,120};base64,[A-Za-z0-9+/]{16}|[A-Za-z0-9+/_-]{512}/.test(text))flags.push('encoded data')
    if(/(?:-?\d+(?:\.\d+)?(?:e[+-]?\d+)?[\s,[\]]+){512}/i.test(text))flags.push('numeric array')
    if(bytes.includes(0))flags.push('binary content')
  }
  return flags
}
export function audit(dir){
  const cwd=resolve(dir)
  const git=(...args)=>execFileSync('git',args,{cwd,windowsHide:true,maxBuffer:128*1024*1024})
  const list=(...args)=>git(...args,'-z').toString().split('\0').filter(Boolean)
  const tracked=list('ls-files','--cached'),pending=list('ls-files','--others','--exclude-standard')
  const dirty=new Set(list('diff','--name-only'))
  const findings=[]
  function inspect(file,data,state){
    const flags=review(file,data)
    if(flags.length)findings.push({file,state,flags,bytes:data.length,sha256:sha256(data)})
  }
  for(const file of [...tracked,...pending]){
    const path=resolve(cwd,file)
    if(dirty.has(file))inspect(file,git('show',':'+file),'index')
    const st=lstatSync(path,{throwIfNoEntry:false})
    if(st?.isFile())inspect(file,readFileSync(path),dirty.has(file)?'edited':tracked.includes(file)?'tracked':'new')
    else if(st)findings.push({file,flags:['link or submodule']})
  }
  return {tracked:tracked.length,pending:pending.length,staged:list('diff','--cached','--name-only'),findings}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const report=audit(process.argv[2]||'.')
  console.log(JSON.stringify(report,null,2))
  if(report.findings.some(x=>x.flags.some(f=>!['verify package','asset'].includes(f))))process.exitCode=1
}
