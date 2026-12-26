// Original fixture. Usage: node examples/resource-kit.mjs <new output directory>
import {mkdirSync,writeFileSync,renameSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {deflateSync} from 'node:zlib'
import {library,verifyPackage} from '../tools/resource-kit/index.js'

const base=resolve(process.argv[2])
mkdirSync(base)
const root=join(base,'ResourceLibrary')
const kit=library(root)
const input=join(base,'source.js')
const bytes=deflateSync(Buffer.from('walkidlejump')).toString('base64')
writeFileSync(input,'document.currentScript.bank="'+bytes+'"\n')
const source={version:'1.0.0',scope:'distribute',origin:'Astra demo',license:'CC0',path:input,
  codec:'script-deflate',decodedBytes:12,segments:['walk','idle','jump'].map((name,i)=>({name,start:i*4,bytes:4}))}
const ids=['hero','scout'].map(role=>kit.register({...source,id:'animation/'+role}))
const selected=ids.map(x=>({...x,select:['walk','jump']}))
const lock=kit.lock(selected)
writeFileSync(join(base,'resources.lock.json'),JSON.stringify(lock,null,2))
console.log(kit.check(lock))
const backup=join(base,'backup'),output=join(base,'package')
kit.backup(lock,backup)
console.log(kit.pack(lock,output))
renameSync(root,root+'.offline')
console.log('Offline',verifyPackage(output))
console.log('Restored',kit.restore(lock,backup))
