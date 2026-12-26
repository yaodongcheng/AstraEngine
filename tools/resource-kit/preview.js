import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'

// Page buffers and routes come from the build, never from URL-to-disk translation.
export async function preview(repo,lock,{pages,resources}){
  const prefix='/'+randomBytes(18).toString('hex')+'/'
  const routes=new Map()
  function allow(path,type,read){
    if(!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.(?:html|js|bin|json)$/.test(path)||routes.has(path))
      throw Error('Invalid route '+path)
    routes.set(path,{type,read})
  }
  for(const [path,body] of Object.entries(pages))allow(path,'text/html; charset=utf-8',()=>body)
  const mime={js:'text/javascript',json:'application/json',bin:'application/octet-stream'}
  for(const [path,id] of Object.entries(resources)){
    const type=mime[path.split('.').at(-1)]
    if(!type||!lock.resources.some(r=>r.id===id))throw Error('Not locked '+id)
    allow(path,type,()=>repo.get(lock,id))
  }
  const server=createServer((req,res)=>{
    const path=req.url.split('?')[0]
    const route=path.startsWith(prefix)&&routes.get(path.slice(prefix.length))
    if(!route||req.method!=='GET'||req.headers.host!=='127.0.0.1:'+server.address().port){
      res.writeHead(404).end()
      return
    }
    try{
      const body=route.read()
      res.writeHead(200,{'Content-Type':route.type,'Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',
        'Referrer-Policy':'no-referrer'}).end(body)
    }catch{res.writeHead(409).end('Resource unavailable or changed')}
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return {url:'http://127.0.0.1:'+server.address().port+prefix,close:()=>server.close()}
}
