// Build a portable demonstration from a consumer's installed, locked engine.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'

const root=resolve(process.argv[2])
const file=resolve(process.argv[3])
const consumer=createRequire(join(root,'package.json'))
const read=path=>readFileSync(path,'utf8')
const lock=JSON.parse(read(join(root,'package-lock.json')))
const version=lock.packages['node_modules/@astra/engine']?.version
const gallery=process.argv[4]==='environment'
if(version!=='0.13.0' && (gallery || version!=='0.12.0'))throw Error('Unexpected Astra lock')
const directory=new URL(gallery?'../environment/':'./',import.meta.url)
function inline(url){
  const source=read(url)
  return source.replace(/from '([^']+)'/g,(_,specifier)=>{
    const entry=specifier.match(/^\.\.\/\.\.\/src\/(\w+)\.js$/)
    const code=entry?read(consumer.resolve('@astra/engine/'+entry[1])):
      inline(new URL(specifier,url))
    return "from 'data:text/javascript;base64,"+Buffer.from(code).toString('base64')+"'"
  })
}
const html=read(new URL('index.html',directory))
const script=inline(new URL('main.js',directory))
writeFileSync(file,html.replace(' src="./main.js">',()=>'>'+script),{flag:'wx'})
