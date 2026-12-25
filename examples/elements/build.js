// Embed only the public modules used by this example. Normalize checkouts with CRLF.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
const req=createRequire(import.meta.url)
const local=name=>new URL(name,import.meta.url)
const read=file=>readFileSync(file,'utf8').replaceAll('\r\n','\n')
export function standalone(){
  const imports={}
  function module(id,path){
    const code=read(path).replace(/from '\.\/(lab|scene|court|passes)\.js'/g,"from 'demo/$1'")
    imports[id]='data:text/javascript;base64,'+Buffer.from(code).toString('base64')
  }
  for(const name of ['abilities','elements','simulation','fx','environment','webgl','surface-fx']){
    const id='@astra/engine/'+name
    module(id,req.resolve(id))
  }
  for(const name of ['lab','court','passes','scene','main'])module('demo/'+name,local(name+'.js'))
  return read(local('page.html.in')).replace('<script type="module" src="./main.js"></script>',
    '<script type="importmap">'+JSON.stringify({imports},null,2)+'</script>\n<script type="module">import "demo/main"</script>')
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))writeFileSync(local('index.html'),standalone())
