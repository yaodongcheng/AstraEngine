import {join,resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {references} from './evidence.js'
import {inspectStudies,matches,registry,studyInventory} from './studies.js'
import {town} from './studies/town.js'

// Only decisions and domain language belong here. Symbols and consumers come from disk.
const groups=[
  ['图形','core webgl stability','stability','按原镜位复查运动与释放。渲染配置交给宿主。'],
  ['环境','environment terrain water weather wind surface-fx','environment','高度、净空与材质分开。旧版单文件需匹配生成器。'],
  ['模拟与输入','simulation mass timeline input motion controls','standard-runtime','重放输入边沿、时间窗和相机。设备与规则由项目验证。'],
  ['空间与建筑','geometry navigation mesh-query mesh-sweep settlement','settlement','区分线段命中、圆柱净空、地面支撑和门态规则。'],
  ['资源和性能','resources budget mesh-buffers detail','art-pipeline','先测传输、上传、显存和释放，禁止以压缩率代替生成率。'],
  ['人物与动画','assembly animation animation-inspector pose-codec curves flipbook cloth focus','art-pipeline','复查骨架、坐标、根位移、挂点和精度。'],
  ['战斗与反应','fx effects elements fire abilities','elements','复验固定种子和事件。战果、回写与美术签收另列。'],
  ['声音','audio','quality-progress','样本、事件和音量配置由游戏维护。']
]
const docs={wind:'wind',focus:'focus',cloth:'cloth',core:'README',webgl:'README',terrain:'meadow',water:'README',weather:'art-pipeline',
  'surface-fx':'surface-fx',controls:'controls',geometry:'standard-runtime',navigation:'standard-runtime',
  'mesh-sweep':'README','mesh-query':'README','mesh-buffers':'README',resources:'README',
  detail:'detail',mass:'README',assembly:'README',animation:'README',curves:'curves',flipbook:'flipbook',effects:'effects',fx:'fx-next',audio:'README'}
const dependencies={fire:['elements','navigation']}
const links={
  town:'stability settlement detail',environment:'environment terrain',elements:'elements surface-fx fx abilities',
  art:'animation pose-codec budget', 'field-camp':'settlement', 'okehazama-field':'terrain environment',
  okehazama:'terrain navigation', 'okehazama-pass':'mesh-query simulation', 'okehazama-relief':'simulation timeline'
}
const stages={town:'兼容索引',art:'生产指南',environment:'示例源码',elements:'可运行样段',
  'field-camp':'离线工具',resources:'可复用工具',portrait:'离线工具',audio:'离线工具',qc:'验证工具',
  combat:'接入指南',meadow:'示例源码',water:'示例源码',buildings:'选材与复算', 'pc-surface':'技术原型'}
const pathList=(index,key,dir)=>(index[key]??[]).map(r=>dir+'/'+r.file)
const details=study=>study.modules??links[study.id]?.split(' ')??[]

// Never import game code. An exact byte match inherits the worktree's actual export list.
// For different bytes, report only declarations visible in the supported standalone syntax.
function consumer(root,dir,row,item,key){
  const path=row.exports['./'+key],available=!!path
  const info={project:row.path,version:row.version,available,verified:!!row.packages,
    changes:row.changes,locations:row.refs[key]??[]}
  if(!available)return info
  const installed=join(dir,'node_modules/@astra/engine')
  if(typeof path!=='string'||!/^\.\/src\/[\w-]+\.js$/.test(path))return {...info,comparison:'unknown'}
  let source
  try{source=readFileSync(join(installed,path))}
  catch(error){return {...info,comparison:'unknown',error:error.code}}
  if(source.equals(readFileSync(join(root,item.file))))return {...info,comparison:'same',symbols:item.symbols}
  const declarations=[...source.toString().matchAll(/^export (?:const|function) ([\w$]+)/gm)].map(m=>m[1])
  return {...info,comparison:'different',declarations,notFound:item.symbols.filter(s=>!declarations.includes(s))}
}
function describe(s){
  const {id,title,scope,entry,files,candidate,views,approved,rejected,compare,optionalMissing,missing,localMissing,changed,ok,unchecked}=s
  return {id,title,stage:s.stage??stages[id]??'可运行样段',entry,candidate,views,files,required:s.required,related:details(s),
    guide:s.guide,workspace:s.workspace,workspaceMissing:s.workspaceMissing,
    approved:approved??'未记录',rejected:rejected??'未记录',scope:scope??'见入口文档，另做实机验证',
    compare,ok,missing:[...missing,...localMissing],optionalMissing,changed,unchecked,
    fingerprints:Object.keys(s.fingerprints??{}),verify:'node tools/astra.js study --id '+id+' --strict'}
}
export function ledger(root,catalog,projects,projectRoot,terms=[],inspected){
  const tests=references(join(root,'tests')), examples=references(join(root,'examples'))
  const entries=projects.rows.map(r=>resolve(projectRoot,r.path))
  const consumers=projects.rows.map((row,i)=>({...row,refs:references(entries[i],{project:true,exclude:entries})}))
  const exact=terms.length===1&&catalog.find(m=>m.id===terms[0]||m.id.endsWith('/'+terms[0]))
  const direct=registry.filter(s=>s.id!=='town'&&matches([s.id,s.title,s.tags,...details(s),
    ...(s.rejected?['退回 弃用',s.rejected]:[])],terms))
  if(terms.length&&!direct.length&&matches([town.tags],terms))
    direct.push(...registry.filter(s=>['pc-contact','temple-barrel','kiyosu-speed'].includes(s.id)))
  const modules=[]
  const symbolQuery=terms.length&&catalog.some(m=>m.symbols.some(s=>terms.includes(s)))
  for(const item of catalog){
    const key=item.id.split('/').at(-1)
    const group=groups.find(g=>g[1].split(' ').includes(key))
    const category=group?.[0]??'待分类', doc=docs[key]??group?.[2]??'engine-overview'
    const hit=matches([category,key,item.tags,...item.symbols],terms)
    if(exact?item!==exact:!hit&&(symbolQuery||!direct.some(s=>details(s).includes(key))))continue
    const consumersForModule=consumers.map((c,i)=>consumer(root,entries[i],c,item,key))
    modules.push({...item,category,version:projects.version,stage:'工作树公开接口',doc:doc==='README'?'README.md':'docs/'+doc+'.md',
      dependencies:dependencies[key]??[],tests:pathList(tests,key,'tests'),examples:pathList(examples,key,'examples'),
      consumers:consumersForModule,approved:'未记录，专题认可不外推',rejected:'见关联专题',
      review:group?.[3]??'补充分类与边界',studies:registry.filter(s=>details(s).includes(key)&&s.id!=='town').map(s=>s.id)})
  }
  const chosen=!exact&&direct.length?direct:registry.filter(s=>modules.some(m=>m.studies.includes(s.id)))
  const selected=new Set(chosen.map(s=>s.id))
  const studies=(inspected?inspected.filter(s=>selected.has(s.id)):inspectStudies(root,[],chosen)).map(describe)
  const inventory=studyInventory(root)
  const folders=inventory.folders.filter(f=>matches([f.id,f.entry],terms))
  // Keep project and line together. Identical line numbers occur across games.
  const work=projects.tasks.filter(t=>!t.done&&(matches([t.text],terms)||
    projects.groups.some(g=>selected.has(g.study)&&g.project===t.project&&g.lines.includes(t.line))))
  const warnings=[...projects.errors]
  if(!projects.rows.length)warnings.push('未发现已核对消费入口，调用状态未知')
  const known=new Set(catalog.map(m=>m.id.split('/').at(-1)))
  for(const s of registry)for(const key of details(s))if(!known.has(key))warnings.push(s.id+' 未知模块 '+key)
  return {version:projects.version,modules,studies,folders,unregistered:inventory.unregistered,work,warnings,
    evidence:'locations 是源码和工具的字面引用线索。available 仅表示安装声明。verified 指归档与安装校验，ok 仅指登记文件检查。实机、正式接入和验收另证。'}
}
// Always use an unfiltered ledger. Study associations describe relevant APIs,
// while a project's installed bytes and source references are separate evidence.
export function reuseReport({modules,studies},groups=[]){
  const byKey=new Map(modules.map(m=>[m.id.split('/').at(-1),m]))
  const ids=new Set(studies.map(s=>s.id)),issues=[],projects=new Map()
  for(const s of studies){
    if(!s.related.length)issues.push(s.id+' 未关联公开模块')
    for(const key of s.related){
      const m=byKey.get(key)
      if(!m)issues.push(s.id+' 未知模块 '+key)
      else if(!m.studies.includes(s.id))issues.push(key+' 无法反查 '+s.id)
    }
  }
  for(const [key,m] of byKey){
    if(!m.studies.length)issues.push(key+' 缺少复用专题')
    for(const id of m.studies)if(!ids.has(id))issues.push(key+' 未知专题 '+id)
    for(const c of m.consumers){
      if(!projects.has(c.project))projects.set(c.project,{project:c.project,version:c.version,
        verified:c.verified,missing:[],different:[],unknown:[],referenced:[]})
      const row=projects.get(c.project)
      if(!c.available)row.missing.push(key)
      else if(c.comparison!=='same')row[c.comparison??'unknown'].push(key)
      if(c.locations.length)row.referenced.push(key)
    }
  }
  for(const g of groups)if(g.study&&!ids.has(g.study))issues.push(g.topic+' 未知专题 '+g.study)
  return {modules:modules.length,studies:studies.length,issues,projects:[...projects.values()],
    unclassified:groups.filter(g=>!g.study).map(({project,lines})=>({project,lines}))}
}

export function printLedger(result,full){
  console.log('Astra',result.version,'·',result.modules.length,'个模块 ·',result.studies.length,'个专题 ·',result.work.length,'条待办')
  for(const s of result.studies){
    console.log(s.ok?'登记齐全':'缺件或漂移',s.id,s.title,'·',s.stage)
    if(full){
      console.log('  ',s.candidate?s.candidate+' · '+s.entry:s.entry)
      console.log('   关联模块',s.related.join(' ')||'待登记')
      if(s.workspaceMissing.length)console.log('   工作站专项缺件',s.workspaceMissing.length,'· 共享入口',s.guide)
      if(s.views?.length)console.log('   机位',s.views.slice(0,2).join(' '),s.views.length>2?'等 '+s.views.length+' 个':'')
      console.log('   复核',s.verify)
      console.log('  ',s.scope)
      if(s.compare?.length)console.log('   对照',s.compare.join(' '))
      if(s.approved!=='未记录')console.log('   认可范围',s.approved)
      if(s.rejected!=='未记录')console.log('   退回记录',s.rejected)
      for(const f of [...s.changed,...s.missing])console.log('   复核',f)
    }
  }
  for(const m of result.modules){
    console.log(m.category,m.id,'·',m.file,'·',m.doc)
    if(full){
      console.log('  ',m.symbols.join(' '),'·',m.review)
      if(m.dependencies.length)console.log('   关联依赖',m.dependencies.join(' '))
      if(m.studies.length)console.log('   相关专题',m.studies.join(' '))
      console.log('   回归',m.tests.join(' '),'· 示例',m.examples.join(' ')||'未见直接引用')
      for(const c of m.consumers){
        const sites=c.locations.map(x=>x.file+':'+x.line)
        const match=c.comparison==='same'?'模块同字节':c.comparison==='different'?'模块有差异':'未核对字节'
        console.log('  ',c.project,c.version,!c.available?'缺此入口':match+' · '+(sites.length?'模块引用 '+sites.join(' '):'未见字面引用'))
        if(c.notFound?.length)console.log('   安装源码未找到声明',c.notFound.join(' '))
      }
    }
  }
  if(full){
    for(const f of result.folders)console.log('目录',f.present?'可定位':'缺件',f.entry)
    for(const t of result.work)console.log('待办',t.project+'/docs/PROGRESS.md:'+t.line,t.text)
  }
  for(const f of result.unregistered)console.log('未登记目录',f)
  for(const message of result.warnings)console.log('待核实',message)
  console.log(result.evidence)
}
