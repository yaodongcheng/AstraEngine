// Read only. A textual reference or an embedded module never proves execution.
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {join,resolve,relative,sep,isAbsolute} from 'node:path'
import {execFileSync} from 'node:child_process'

export function references(dir,{project=false,exclude=[]}={}){
  const result=Object.create(null)
  function walk(folder){
    for(const file of readdirSync(folder,{withFileTypes:true})){
      const path=join(folder,file.name), rel=relative(dir,path).split(sep).join('/')
      if(file.isDirectory()){
        if(exclude.includes(resolve(path))||file.name.startsWith('.')||
          /^(node_modules|vendor|candidate|dist|release|build|assets|coverage|input|_archive|backups|tests)$/i.test(file.name))continue
        walk(path)
      }else if(file.isFile()&&/\.(?:[cm]?js|html|py)$/.test(file.name)){
        if(project&&/(?:^test[._]|\.test\.)/.test(file.name))continue
        const source=readFileSync(path,'utf8')
        const pattern=project?/@astra\/engine\/([\w-]+)['"]/g:/(?:@astra\/engine\/|\.\.\/src\/)([\w-]+)(?:\.js)?['"]/g
        const names=new Set()
        for(const hit of source.matchAll(pattern)){
          const name=hit[1]
          if(names.has(name))continue
          names.add(name)
          const kind=rel.startsWith('src/')?'src':rel.startsWith('tools/')||/\bbuild\./.test(rel)?'tool':'other'
          ;(result[name]??=[]).push({file:rel,line:source.slice(0,hit.index).split('\n').length,kind})
        }
      }
    }
  }
  walk(dir)
  return result
}

const hash=b=>createHash('sha256').update(b).digest('hex')
export function inspectArtifact(root,rows,page,report){
  const file=resolve(page)
  const owner=rows.map(r=>({dir:resolve(root,r.path),row:r})).filter(({dir})=>{
    const name=relative(dir,file)
    return !isAbsolute(name)&&!name.startsWith('..'+sep)
  }).sort((a,b)=>b.dir.length-a.dir.length)[0]
  if(!owner)throw Error('页面不在已核对的项目入口下')
  const installed=join(owner.dir,'node_modules/@astra/engine')
  const pkg=JSON.parse(readFileSync(join(installed,'package.json'),'utf8').replace(/^\uFEFF/,''))
  const bytes=readFileSync(file), sha256=hash(bytes), modules=[]
  const html=bytes.toString('utf8')
  for(const m of html.matchAll(/<script\b[^>]*\btype\s*=\s*["']?importmap\b[^>]*>([\s\S]*?)<\/script\s*>/gi)){
    for(const [key,url] of Object.entries(JSON.parse(m[1]).imports??{})){
      if(!key.startsWith('@astra/engine/'))continue
      const name=key.slice('@astra/engine/'.length),path=pkg.exports?.['./'+name]
      const data=typeof url==='string'&&/^data:[^,]*;base64,([a-z0-9+/]+=*)$/i.exec(url)
      if(!data||!/^\.\/src\/[\w-]+\.js$/.test(path)){
        modules.push({name,state:'unknown'})
        continue
      }
      const digest=hash(Buffer.from(data[1],'base64'))
      modules.push({name,sha256:digest,state:digest===hash(readFileSync(join(installed,path)))?'same':'different'})
    }
  }
  let qc
  if(report){
    const info=JSON.parse(readFileSync(report,'utf8'))
    qc=info.candidate===sha256?{matches:true,status:info.status,utc:info.utc}:{matches:false}
  }
  const modulesMatch=modules.length>0&&modules.every(m=>m.state==='same')
  return {page,sha256,project:owner.row.path,version:owner.row.version,modules,qc,modulesMatch,
    consistent:modulesMatch&&(!report||qc.matches&&qc.status==='PASS')}
}

// A local handoff reads this checkout only. No git configuration or index refresh.
export function handoff(root,studies,inventory){
  const cwd=resolve(root)
  const git=(...args)=>execFileSync('git',['--no-optional-locks','-c','safe.directory='+cwd.split(sep).join('/'),...args],
    {cwd,encoding:'utf8',stdio:'pipe',windowsHide:true})
  const result={unregistered:inventory.unregistered,unavailable:inventory.folders.filter(f=>!f.present).map(f=>f.id),
    studies:studies.filter(s=>!s.ok||s.optionalMissing.length).map(s=>({
      id:s.id,missing:[...s.missing,...s.localMissing],changed:s.changed,optionalMissing:s.optionalMissing}))}
  if(existsSync(join(root,'.git'))){
    const status=git('status','--porcelain=v1','--no-renames','-z','-uall').split('\0').filter(Boolean)
    result.head=git('rev-parse','HEAD').trim()
    const workspace=[...new Set(studies.flatMap(s=>s.workspace??[]))]
    if(workspace.length){
      const tracked=new Set(git('ls-tree','-r','--name-only','-z','HEAD','--',...workspace).split('\0'))
      result.workspace={outsideHead:workspace.filter(f=>!tracked.has(f)),reviewForShared:workspace.filter(f=>tracked.has(f))}
    }
    result.changes=status.map(line=>{
      const file=line.slice(3), kind=line.slice(0,2)
      const affected=studies.filter(s=>s.required.includes(file)||s.optional?.includes(file)).map(s=>s.id)
      const module=/^src\/(.+)\.js$/.exec(file)?.[1]
      return {file,kind,affected,module,review:module?'复查接口、测试、版本和消费方':
        file.startsWith('tools/')&&!affected.length?'核对登记与工具回归':undefined}
    })
  }else result.git='无 Git 元数据，无法判断未交接文件'
  return result
}
