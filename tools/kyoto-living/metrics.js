// Read-only live window. No GL work or counters are added to frames when hidden.
function liveProfile(){
 const box=document.createElement('section')
 box.id='profile';box.hidden=true
 const css=document.createElement('style')
 css.textContent=`
 #profile{position:absolute;right:18px;bottom:78px;width:338px;max-width:90vw;z-index:9;padding:17px 20px;background:#101917ee;color:#f2ebdb;border-top:2px solid #d1b374;font:13px/1.65 Consolas,'Microsoft Yahei',monospace}
 #profile output{white-space:pre-wrap}#profile button,#profile select{padding:4px 8px;margin-top:9px;font-size:13px}
 #profile svg{display:block;width:100%;height:58px;background:#0002;margin:8px 0}
 #profile small{letter-spacing:0}#profile .profile-right{float:right}
 `
 document.head.append(css)
 box.innerHTML=`<small>帧耗时　/　最近 5 秒</small><small class="profile-right">P 收起</small>
 <svg viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label="帧耗时曲线，虚线为六十分之一秒">
 <path d="M0 35H300" stroke="#da9e62" stroke-dasharray="3 3" /><path id="spark" stroke="#a5daca" fill="none" stroke-width="1.1"/></svg>
 <output id="fields"></output><br><button id="startSample">记录 10 秒</button> <button id="downloadSample" disabled>导出 JSON</button> <button id="hideProfile">收起</button>`
 $('panel').append(box)
 const rows=[],samples=[]
 let start=-1,serial=0,tick=0,clip,save
 function toggle(on){
  box.hidden=!on
  if(on){$('panel').hidden=false;serial=stats.gpuSerial||0;rows.length=samples.length=0}
 }
 $('hideProfile').onclick=()=>toggle(false)
 addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyP'&&!life.fitting)toggle(box.hidden)})
 $('startSample').onclick=()=>{
  if(start>=0)return
  clip={source:location.href,width:stats.width,height:stats.height,device:stats.device,samples:stats.msaa,mode:life.mode,frames:[],gpu:[]}
  start=performance.now();$('downloadSample').disabled=true
 }
 $('downloadSample').onclick=()=>{
  if(!save)return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(save)],{type:'application/json'}))
  a.download='kyoto-'+Date.now()+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 const pct=(arr,p)=>arr.length?arr[Math.ceil(arr.length*p)-1].toFixed(2):'—'
 const out=$('fields')
 function update(dt){
  if(start<0&&(box.hidden||$('panel').hidden)||dt<=0)return
  const now=performance.now(),k=stats.performance,a=stats.people,i=life.info
  const item={ms:now,dt,frame:stats.frames,cpu:k.cpuMs,ai:i.aiMs,route:i.routeMs,avoid:i.avoidMs,pose:a.animationMs,visible:a.visible,updated:a.updated,logic:life.actors.length,
   triangles:k.triangles,calls:k.calls,characterTris:a.triangles,characterCalls:a.draws,heap:performance.memory?.usedJSHeapSize,resident:stats.resident,missing:stats.missing}
  rows.push(item)
  if(start>=0)clip.frames.push({...item,eye:stats.eye,yaw:stats.yaw,pitch:stats.pitch})
  const results=stats.gpuResults||[]
  for(let j=results.length-1;j>=0&&results[j][0]>serial;j--){
   if(j&&results[j-1][0]>serial)continue
   for(let v=j;v<results.length;v++){
    const record=[now,...results[v]]
    samples.push(record)
    if(start>=0)clip.gpu.push(record)
   }
  }
  serial=stats.gpuSerial||0
  while(rows.length&&now-rows[0].ms>5000)rows.shift()
  while(samples.length&&now-samples[0][0]>5000)samples.shift()
  if(tick>now-250)return
  tick=now
  if(start>=0){
   $('startSample').textContent='记录中 '+Math.ceil(max(0,10-(now-start)*.001))+' 秒'
   if(now-start>=1e4){
    start=-1;save=clip;$('downloadSample').disabled=false
    $('startSample').textContent='再次记录'
   }
  }
  const asc=(x,y)=>x-y,frame=rows.map(r=>r.dt).sort(asc)
  const low=frame.slice(-Math.ceil(frame.length*.01)),fps=a=>(a.length*1000/a.reduce((n,x)=>n+x,0)).toFixed(1)
  const p95=k=>pct(rows.map(x=>x[k]).sort(asc),.95)
  $('spark').setAttribute('d',rows.map((r,j)=>(j?'L':'M')+(300+(r.ms-now)*.06).toFixed(2)+' '+max(0,60-r.dt*1.5).toFixed(1)).join(''))
  out.textContent=[
   stats.width+' × '+stats.height+'　'+stats.msaa+'×MSAA　'+life.mode,
   '平均 '+fps(frame)+' FPS　1% Low '+fps(low),
   '帧 P95 '+p95('dt')+'　P99 '+pct(frame,.99)+' ms',
   '最慢 '+pct(frame,1)+'　>17 ms '+frame.filter(x=>x>17).length+' / '+frame.length,
   'CPU '+p95('cpu')+'　GPU '+pct(samples.map(x=>x[2]).sort(asc),.95)+' ms　P95',
   'AI '+p95('ai')+'　规划 '+p95('route')+'　避让 '+p95('avoid'),
   '动画提交 '+p95('pose')+' ms　骨架 '+a.bones+' 骨',
   '全城 '+life.actors.length+'　入镜 '+a.visible+'　更新 '+a.updated,
   '绘制 '+k.calls+'　人物 '+a.draws+'　'+(k.triangles/1e6).toFixed(2)+' M 面',
   '场景缓存 '+Math.round(stats.resident/1048576)+' MiB　缺件 '+stats.missing
  ].join('\n')
 }
 return {toggle,update,get active(){return !box.hidden||start>=0}}
}
