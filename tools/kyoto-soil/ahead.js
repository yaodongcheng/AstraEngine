 // Cache only casters guaranteed to participate for any arrival within the guard radius.
 let prior=null,job=null,next=null
 const work=stats.shadowWork={starts:0,swaps:0,cancel:0,draws:0,bytes:0}
 function advance(block){
  const prev=prior;prior=eye.slice()
  const now=String(block),sig=String(sun)+roadOn+precincts.map(q=>q.locked)
  function cancel(){
   for(const j of [job,next])if(j)for(const pass of j.passes)pass.map?.dispose()
   job=next=null;work.cancel++;work.bytes=0
  }
  if(job&&(job.sig!==sig||!overheadReady||stats.frames-job.age>170))cancel()
  const crossing=now!==lastBlock
  const submit=(pass,rows)=>{
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS)
   maps.use();select(cast,pass.m,0)
   pass.map.draw(()=>draw(rows,cast.loc),pass.began)
   pass.began=true;work.draws++
  }
  if(crossing){
   if(!job)return
   if(job.key!==now||hypot(eye[0]-job.x,eye[1]-job.y)>4||job.passes.some(p=>!p.complete))return cancel()
   for(const p of job.passes){
    const add=[]
    for(const [o,part,range] of p.all){
     const d=hypot(o.center[0]-eye[0],o.center[1]-eye[1])-o.radius
     if(!inReach(o,d))continue
     const r=pickRange(part,o,100,480,true)
     if(!range)add.push([o,base,r])
     else if(r!==range)return cancel()
    }
    if(add.length)submit(p,add)
   }
   overhead.dispose();farMap.dispose()
   ;[{map:overhead,m:roof},{map:farMap,m:lightMatrix}]=job.passes
   shadowKey=String(sun);localKey='';lastBlock=now
   work.swaps++;work.bytes-=overhead.size**2*8;job=next;next=null
   return
  }
  if(!prev||!overheadReady||handheld)return
  const dx=eye[0]-prev[0],dy=eye[1]-prev[1],speed=hypot(dx,dy)
  if(job&&speed<.001&&stats.frames-job.moved>12)cancel()
  if(job&&speed>.001)job.moved=stats.frames
  if(speed>.001&&speed<3){
   const a=dx?(block[0]+Math.sign(dx)*50-eye[0])/dx:Infinity
   const b=dy?(block[1]+Math.sign(dy)*50-eye[1])/dy:Infinity
   const n=min(a,b),x=eye[0]+dx*n,y=eye[1]+dy*n
   if(job&&hypot(x-job.x,y-job.y)>3)cancel()
   const f=n*speed/(air?.467:.08)
   if(!job&&f>=16&&f<=98){
    const dest=block.slice(),k=a<b?0:1
    function plan(i,t){
     dest[i]+=Math.sign(i?dy:dx)*100
     work.starts++
     return {key:String(dest),age:stats.frames,moved:stats.frames,x:eye[0]+dx*t,y:eye[1]+dy*t,sig,passes:[sunShadowMatrix([0,0,1],dest,167),sunShadowMatrix(sun,dest,177)].map(m=>({m,all:[],rows:[],at:0}))}
    }
    job=plan(k,n)
    if((max(a,b)-n)*speed<(air?17:3))next=plan(1-k,max(a,b))
   }
  }
  if(!job)return
  const task=job.passes[1].complete?next:job
  const p=task?.passes.find(p=>!p.complete)
  if(!p)return
  if(!p.map){
   p.map=gpu.shadowMap(gl,overhead.size)
   work.bytes+=p.map.size**2*4;work.peak=max(work.peak||0,work.bytes)
   const fr=planes(p.m)
   for(const c of clusters)if(visible(fr,c))for(const o of c.items)if(visible(fr,o)){
    const d=hypot(o.center[0]-task.x,o.center[1]-task.y)-o.radius
    if(!inReach(o,d-4.01))continue
    for(const part of o.parts)if(visible(fr,part)){
     const q=part.q
     let r=null
     if(inReach(o,d+4.01)){
      if(!q.levels)r=q.ranges[0]
      else if(q.thresholds[0]*480*o.pose[3]<=124.9)r=q.levels[0]
     }
     p.all.push([o,part,r])
     if(r)p.rows.push([o,base,r])
    }
   }
   p.rows.sort((a,b)=>a[2][0]-b[2][0])
  }
  const gap=hypot(task.x-eye[0],task.y-eye[1])
  const budget=gap<(air?10:2)?1150000:gap<(air?24:4)?735000:465000
  const start=p.at
  let count=0
  while(p.at<p.rows.length&&count<budget)count+=p.rows[p.at++][2][1]
  submit(p,p.rows.slice(start,p.at))
  p.complete=p.at===p.rows.length
 }