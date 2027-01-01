import {resolve} from 'node:path'
import {projectStatus} from './project-status.js'
import {inspectStudies,studyInventory} from './studies.js'
import {handoff,inspectArtifact} from './evidence.js'
import {ledger,printLedger,reuseReport} from './ledger.js'

function options(args,flags,params=[]){
  const terms=[],opts={}
  for(let i=0;i<args.length;i++){
    const word=args[i]
    if(!word.startsWith('--'))terms.push(word)
    else if(flags.includes(word))opts[word]=true
    else if(params.includes(word)&&args[i+1]&&!args[i+1].startsWith('--'))opts[word]=args[++i]
    else throw Error('未知选项或缺参数 '+word)
  }
  return {terms,opts}
}
const json=data=>console.log(JSON.stringify(data,null,2))
export async function governance(command,args,root,catalog){
  if(command==='study'){
    const {terms,opts}=options(args,['--strict','--id','--shared','--inventory'])
    if(opts['--inventory']){
      if(terms.length||opts['--shared']||opts['--id'])throw Error('study --inventory [--strict]')
      const info=studyInventory(root)
      json(info)
      if(opts['--strict']&&(info.unregistered.length||info.folders.some(f=>!f.present)))process.exitCode=1
      return
    }
    if(opts['--id']&&terms.length!==1)throw Error('study --id <id>')
    const report=inspectStudies(root,terms,undefined,{shared:opts['--shared'],exact:opts['--id']})
    json(report)
    if(!report.length||opts['--strict']&&report.some(s=>!s.ok))process.exitCode=1
    return
  }
  const status=command==='status'
  const {terms,opts}=options(args,['--json','--verify',...(status?['--strict','--tasks']:[])],
    status?['--artifact','--report']:['--project'])
  if(status&&(terms.length>1||terms[0]?.startsWith('-')||opts['--report']&&!opts['--artifact']))
    throw Error('status [directory] [--strict] [--verify] [--json] [--artifact page [--report report.json]]')
  if(command==='handoff'&&terms.length)throw Error('handoff [--project directory] [--verify] [--json]')
  const dir=resolve((status?terms[0]:opts['--project'])??resolve(root,'../AstraProjects'))
  const report=projectStatus(dir,root,{verifyPackages:opts['--verify']})
  if(command==='ledger'){
    const data=ledger(root,await catalog(),report,dir,terms)
    if(opts['--json'])json(data)
    else printLedger(data,terms.length>0)
    if(!(data.modules.length||data.studies.length||data.work.length||data.folders.length)||
       opts['--verify']&&(!report.rows.length||report.errors.length))process.exitCode=1
    return
  }
  if(command==='handoff'){
    const studies=inspectStudies(root)
    report.handoff=handoff(root,studies,studyInventory(root))
    const data=ledger(root,await catalog(),report,dir,[],studies)
    report.handoff.reuse=reuseReport(data,report.groups)
    if(opts['--verify'])report.errors.push(...report.handoff.reuse.issues)
  }
  if(opts['--artifact'])report.artifact=inspectArtifact(dir,report.rows,opts['--artifact'],opts['--report'])
  if(opts['--json'])json(report)
  else {
    console.log('Astra 工作树',report.version,'·',dir,'·',report.rows.length,'个已核对入口')
    console.log('开工复用 · node tools/astra.js ledger 关键词 · 城镇先看寺前町 shop / walk / barrel，运行 study town --strict · docs/reuse.md')
    for(const row of report.rows){
      const state=row.version!==report.version?'版本不同':row.changes.length?'同版差异 '+row.changes.join(', '):'一致'
      console.log(state,row.version,row.path,row.packages?'已核归档 '+Object.keys(row.packages).join(' '):'')
      if(row.lineEndings.length)console.log('  仅换行不同，仍保留字节差异',row.lineEndings.join(', '))
    }
    if(opts['--tasks']||report.handoff){
      for(const g of report.groups){
        console.log(g.topic,g.project+'/docs/PROGRESS.md',g.lines.join(', '),g.study??'')
        if(g.duplicates.length)console.log('  疑似重复',g.duplicates.join(', '))
        for(const {line,reason} of g.review)console.log('  复查',line,reason)
      }
    }else if(status)for(const item of report.pending)console.log('待跟进',item)
    for(const error of report.errors)console.error('异常',error)
    if(report.artifact)json(report.artifact)
    if(report.handoff){
      console.log('待办',report.pending.length,'· 旧格式',report.tasks.filter(t=>!t.done&&t.legacy).length)
      json(report.handoff)
    }
  }
  const a=report.artifact
  if(report.errors.length||opts['--verify']&&!report.rows.length||
    opts['--strict']&&(!report.aligned||a&&!a.consistent))process.exitCode=1
}
