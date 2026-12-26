// Offline library. Only operators register sources. Locks select records, never paths or grants.
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync,realpathSync,lstatSync,existsSync,statSync,readdirSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {isDeepStrictEqual as equal} from 'node:util'
import {inflateSync} from 'node:zlib'

export const categories=['animation','architecture','characters','materials','audio','effects']
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex')
const json=x=>Buffer.from(JSON.stringify(x,null,2)+'\n')
const digest=x=>sha256(json(x))
const hash=/^[0-9a-f]{64}$/
const slug=/^[a-z0-9][a-z0-9_-]{0,79}$/
const version=/^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/
function requireThat(ok,reason){if(!ok)throw Error(reason)}
function fields(value,keys){
  requireThat(value && typeof value==='object' && !Array.isArray(value) &&
    Object.keys(value).every(k=>keys.includes(k)), 'Unexpected fields, expected '+keys.join(', '))
}
function tokens(list,check,what){
  requireThat(Array.isArray(list)&&new Set(list).size===list.length&&list.every(s=>typeof s==='string'&&check(s)), 'Invalid or duplicate '+what)
}
function validId(id){
  if(typeof id!=='string'||id.length>180)return false
  const [category,...parts]=id.split('/')
  return categories.includes(category)&&parts.length>0&&parts.every(p=>slug.test(p))
}
function identity(r){
  requireThat(validId(r.id)&&typeof r.version==='string'&&version.test(r.version),'Invalid resource ID/version')
  return r.id+'@'+r.version
}
function pin(r){
  return {id:r.id,version:r.version,sha256:r.sha256,metadata:r.metadata}
}
function checkPin(r){
  identity(r)
  requireThat([r.sha256,r.metadata].every(v=>typeof v==='string'&&hash.test(v)),'Invalid hash for '+r.id)
}
function validateRecord(r){
  fields(r,['id','version','sha256','bytes','scope','origin','license','deps','segments','codec','decodedBytes','metadata','external'])
  checkPin(r)
  const {metadata,external,...meta}=r
  requireThat(digest(meta)===metadata,'Metadata mismatch')
  requireThat(['local','distribute'].includes(r.scope)&&[r.origin,r.license].every(t=>typeof t==='string'&&t.trim()),'Missing scope or provenance')
  requireThat(external===undefined||(r.scope==='local'&&typeof external==='string'&&resolve(external)===external),'Forbidden external mapping')
  requireThat(Number.isSafeInteger(r.bytes)&&r.bytes>0,'Invalid size')
  requireThat(['raw','script-deflate'].includes(r.codec)&&Number.isSafeInteger(r.decodedBytes)&&
    r.decodedBytes>0&&r.decodedBytes<=2**31&&(r.codec!=='raw'||r.bytes===r.decodedBytes),'Invalid codec or size')
  requireThat(Array.isArray(r.deps)&&Array.isArray(r.segments),'Invalid descriptor')
  for(const dep of r.deps){fields(dep,Object.keys(pin(dep)));checkPin(dep)}
  tokens(r.deps.map(d=>d.id),validId,'dependencies')
  tokens(r.segments.map(s=>s.name),s=>slug.test(s),'segments')
  for(const s of r.segments){
    fields(s,['name','start','bytes'])
    requireThat(Number.isSafeInteger(s.start)&&Number.isSafeInteger(s.bytes)&&s.start>=0&&s.bytes>0&&s.start+s.bytes<=r.decodedBytes,'Invalid segment '+s.name)
  }
}
export function libraryRoot(project=process.cwd()){
  if(process.env.ASTRA_RESOURCE_ROOT)return resolve(process.env.ASTRA_RESOURCE_ROOT)
  for(let dir=resolve(project);;dir=dirname(dir)){
    if(dirname(dir)===dir)throw Error('Set ASTRA_RESOURCE_ROOT or use an AstraProjects workspace')
    if(/[/\\]astraprojects$/i.test(dir))return join(dirname(dir),'Astra','ResourceLibrary')
    if(existsSync(join(dir,'ResourceLibrary','README.md')))return join(dir,'ResourceLibrary')
  }
}
// Fixed subtrees, filenames derived only from validated digests. No junctions or writable links.
function safe(root,...parts){
  let p=resolve(root)
  for(const part of parts){
    p=join(p,part)
    const st=lstatSync(p,{throwIfNoEntry:false})
    if(st)requireThat(!st.isSymbolicLink(),'Unexpected link '+p)
  }
  return p
}
function once(path,bytes){
  mkdirSync(dirname(path),{recursive:true})
  try{writeFileSync(path,bytes,{flag:'wx'})}
  catch(e){
    if(e.code!=='EEXIST')throw e
    requireThat(readFileSync(path).equals(bytes),'Immutable record or corrupt object '+path)
  }
}
function parse(path){return JSON.parse(readFileSync(path,'utf8'))}
function err(e){return e.code==='ENOENT'?'Missing resource':e.message}
export function validateLock(lock){
  fields(lock,['format','resources'])
  requireThat(lock.format===1&&Array.isArray(lock.resources)&&lock.resources.length,'Empty or unsupported lock')
  const map=new Map()
  for(const r of lock.resources){
    fields(r,['id','version','sha256','metadata','deps','select'])
    checkPin(r)
    requireThat(!map.has(r.id),'Duplicate ID '+r.id)
    tokens(r.deps,validId,'dependencies')
    if(r.select!==undefined){
      tokens(r.select,s=>slug.test(s),'selection')
      requireThat(r.select.length,'Empty selection')
    }
    map.set(r.id,r)
  }
  const done=new Set(),visiting=new Set()
  function visit(id){
    if(done.has(id))return
    requireThat(map.has(id),'Missing dependency '+id)
    requireThat(!visiting.has(id),'Dependency cycle '+id)
    visiting.add(id)
    for(const dep of map.get(id).deps)visit(dep)
    visiting.delete(id)
    done.add(id)
  }
  for(const id of map.keys())visit(id)
  return map
}
export function library(root=libraryRoot()){
  root=resolve(root)
  const recordFile=r=>safe(root,r.id.split('/')[0],'records',sha256(identity(r))+'.json')
  const objectFile=r=>safe(root,'objects',r.sha256.slice(0,2),r.sha256)
  function record(ref){
    const r=parse(recordFile(ref))
    validateRecord(r)
    requireThat(identity(r)===identity(ref),'Index mismatch')
    return r
  }
  function insert(r,bytes){
    validateRecord(r)
    const path=recordFile(r)
    if(existsSync(path))requireThat(equal(parse(path),r),'Immutable version '+identity(r))
    requireThat(r.bytes===bytes.length&&r.sha256===sha256(bytes),'Hash mismatch '+identity(r))
    if(!r.external)once(objectFile(r),bytes)
    once(path,json(r))
    return pin(r)
  }
  function register({id,version,scope,origin,license,deps=[],segments=[],path,reference=false,expected,codec='raw',decodedBytes}){
    identity({id,version})
    requireThat(typeof reference==='boolean'&&(reference?scope==='local':scope==='distribute'),'Invalid import scope')
    const file=realpathSync(path), bytes=readFileSync(file)
    const meta={id,version,scope,origin,license,bytes:bytes.length,sha256:sha256(bytes),deps:deps.map(pin),segments,codec,decodedBytes:decodedBytes??bytes.length}
    if(expected!==undefined)requireThat(meta.sha256===expected,'Source hash mismatch '+id)
    for(const dep of meta.deps){
      checkPin(dep)
      const source=record(dep)
      requireThat(equal(pin(source),dep),'Dependency mismatch '+dep.id)
      requireThat(scope==='local'||source.scope==='distribute','Restricted dependency '+dep.id)
    }
    return insert({...meta,metadata:digest(meta),...(reference?{external:file}:{})},bytes)
  }
  function lock(roots){
    const entries=new Map()
    tokens(roots.map(x=>x.id),validId,'roots')
    const selection=new Map(roots.map(r=>[r.id,r.select]))
    function add(ref){
      const r=record(ref)
      if(ref.sha256!==undefined)requireThat(equal(pin(r),pin(ref)),'Pin mismatch '+identity(ref))
      if(entries.has(r.id)){
        requireThat(entries.get(r.id).version===r.version,'Conflicting versions '+r.id)
        return
      }
      const select=selection.get(r.id)
      entries.set(r.id,{...pin(r),deps:r.deps.map(d=>d.id),...(select!==undefined?{select}:{})})
      for(const d of r.deps)add(d)
    }
    roots.forEach(add)
    const result={format:1,resources:[...entries.values()]}
    validateLock(result)
    return result
  }
  function plan(lock,ids,usage='dev'){
    const map=validateLock(lock),chosen=new Map(),errors=[]
    requireThat(['dev','release','backup'].includes(usage),'Unknown purpose')
    if(ids===undefined)ids=[...map.keys()]
    tokens(ids,validId,'requested IDs')
    requireThat(ids.length,'Empty request')
    function visit(id){
      if(chosen.has(id))return
      const ref=map.get(id)
      requireThat(ref,'Not locked '+id)
      for(const dep of ref.deps)visit(dep)
      try{
        const r=record(ref)
        requireThat(equal(pin(r),pin(ref)),'Version, hash or metadata mismatch')
        requireThat(equal(r.deps,ref.deps.map(d=>pin(map.get(d)))),'Dependency mismatch')
        requireThat(usage==='dev'||r.scope==='distribute','Restricted source')
        const segments=ref.select?.map(name=>{
          const s=r.segments.find(v=>v.name===name)
          requireThat(s,'Unknown segment '+name)
          return s
        })
        const file=r.external??objectFile(r)
        requireThat(lstatSync(file).isFile()&&statSync(file).size===r.bytes,'Invalid file or size')
        chosen.set(id,{file,r,segments})
      }catch(e){errors.push(identity(ref)+' ['+usage+'] '+err(e))}
    }
    for(const id of ids)visit(id)
    if(errors.length)throw Error(errors.join('\n'))
    return chosen
  }
  function read(item,usage='dev'){
    const {file,r,segments}=item
    try{
      const bytes=readFileSync(file)
      requireThat(sha256(bytes)===r.sha256,'Hash mismatch')
      if(!segments||usage==='backup')return bytes
      let decoded=bytes
      if(r.codec==='script-deflate'){
        // Parse data only. Never execute a JS wrapper supplied by an asset.
        const text=bytes.toString('ascii')
        const match=/^document\.currentScript\.bank="([A-Za-z0-9+/]+=*)";?\r?\n?$/.exec(text)
        requireThat(match,'Invalid script envelope')
        decoded=inflateSync(Buffer.from(match[1],'base64'),{maxOutputLength:r.decodedBytes})
        requireThat(decoded.length===r.decodedBytes,'Decoded size mismatch')
      }
      return Buffer.concat(segments.map(s=>decoded.subarray(s.start,s.start+s.bytes)))
    }catch(e){throw Error(identity(r)+' ['+usage+'] '+err(e))}
  }
  function get(lock,id){
    const entries=plan(lock,[id])
    let result
    for(const [key,item] of entries){
      const bytes=read(item)
      if(key===id)result=bytes
    }
    return result
  }
  function check(lock,ids){
    const entries=plan(lock,ids),errors=[],files=new Map(),objects=new Map()
    let logicalBytes=0
    for(const item of entries.values()){
      const {r,file}=item
      try{read(item)}catch(e){errors.push(e.message)}
      files.set(file,r.bytes);objects.set(r.sha256,r.bytes);logicalBytes+=r.bytes
    }
    if(errors.length)throw Error(errors.join('\n'))
    const sum=m=>[...m.values()].reduce((a,b)=>a+b,0)
    return {references:entries.size,logicalBytes,sourceFiles:files.size,sourceBytes:sum(files),uniqueHashes:objects.size,uniqueBytes:sum(objects)}
  }
  function transfer(lock,out,ids){
    const entries=plan(lock,ids,'backup')
    const target=library(out)
    for(const {file,r} of entries.values()){
      const copied=target.register({...r,path:file,expected:r.sha256})
      requireThat(equal(copied,pin(r)),'Restore mismatch '+identity(r))
    }
    return target.check(lock,ids)
  }
  function pack(lock,out,ids){
    const entries=plan(lock,ids,'release')
    mkdirSync(out) // Never merge a previous build or ship stale files.
    const resources=[],objects=new Set()
    let bytes=0
    for(const {r,file,segments} of entries.values()){
      const data=read({r,file,segments},'release'),sha=sha256(data)
      const path='objects/'+sha
      if(!objects.has(sha)){once(join(out,path),data);bytes+=data.length;objects.add(sha)}
      resources.push({id:r.id,version:r.version,deps:r.deps.map(d=>d.id),sha256:sha,bytes:data.length,path})
    }
    const manifest=json({format:1,resources})
    once(join(out,'manifest.json'),manifest)
    return {resources:resources.length,objects:objects.size,objectBytes:bytes,packageBytes:bytes+manifest.length}
  }
  function search(term=''){
    const results=[]
    for(const category of categories){
      const dir=safe(root,category,'records')
      if(!existsSync(dir))continue
      for(const name of readdirSync(dir).sort()){
        if(!/^[a-f0-9]{64}\.json$/.test(name))continue
        const r=parse(safe(dir,name))
        validateRecord(r)
        if(identity(r).includes(term))results.push({...pin(r),scope:r.scope,bytes:r.bytes})
      }
    }
    return results
  }
  return {register,lock,check,get,pack,search,backup:transfer,
    restore:(lock,from,ids)=>library(from).backup(lock,root,ids)}
}
export function verifyPackage(out){
  const manifest=parse(safe(out,'manifest.json'))
  fields(manifest,['format','resources'])
  requireThat(manifest.format===1&&Array.isArray(manifest.resources)&&manifest.resources.length,'Invalid manifest')
  const ids=manifest.resources.map(r=>r.id)
  tokens(ids,validId,'package IDs')
  const names=new Set()
  for(const r of manifest.resources){
    fields(r,['id','version','deps','sha256','bytes','path'])
    identity(r)
    tokens(r.deps,id=>ids.includes(id),'package dependencies')
    requireThat(typeof r.sha256==='string'&&hash.test(r.sha256)&&r.path==='objects/'+r.sha256,'Invalid path')
    const data=readFileSync(safe(out,'objects',r.sha256))
    requireThat(data.length===r.bytes&&sha256(data)===r.sha256,'Corrupt '+r.id)
    names.add(r.sha256)
  }
  requireThat(equal(readdirSync(out).sort(),['manifest.json','objects'])&&equal(new Set(readdirSync(join(out,'objects'))),names),'Extra files')
  return {resources:ids.length,objects:names.size}
}
