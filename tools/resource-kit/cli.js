import {readFileSync,writeFileSync} from 'node:fs'
import {library,verifyPackage} from './index.js'

function main([command,file,dest,...ids]){
  if(command==='verify')return verifyPackage(file)
  const repo=library()
  const input=()=>JSON.parse(readFileSync(file,'utf8'))
  switch(command){
    case 'search':return repo.search(file)
    case 'register':return repo.register(input())
    case 'lock':{
      const lock=repo.lock(input())
      repo.check(lock)
      writeFileSync(dest,JSON.stringify(lock,null,2)+'\n',{flag:'wx'})
      return {entries:lock.resources.length}
    }
    case 'check':return repo.check(input(),dest?[dest,...ids]:undefined)
    case 'read':process.stdout.write(repo.get(input(),dest));return
    case 'pack':case 'backup':case 'restore':return repo[command](input(),dest,ids.length?ids:undefined)
    default:throw Error('register descriptor | search [term] | lock roots newLock | check lock [ids] | read lock id | pack/backup/restore lock directory [ids] | verify directory')
  }
}
try{
  const result=main(process.argv.slice(2))
  if(result)console.log(JSON.stringify(result,null,2))
}catch(e){console.error(e.message);process.exitCode=1}
