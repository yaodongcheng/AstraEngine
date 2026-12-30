// Non-nested queries. Profiling uses more fences and must run independently of throughput tests.
module.exports=function timers(change,before){
 before(' let current,start,calls=0,triangles=0,peak=0',`
 const split=paramsK.has('split')&&ext
 let batch=null,index=0
 const stages=['prepare','skinShadow','reflect','skinMirror','environment','skinMain','finish']
 if(split)stats.split=[]
 function mark(){
  if(!split||!current)return
  gl.endQuery(ext.TIME_ELAPSED_EXT)
  batch.push(current)
  current=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,current)
 }`)
 change('   begin(){\n     calls=triangles=0;', '   mark,begin(){\n     batch=[];calls=triangles=0;')
 change('while(pending.length)gl.deleteQuery(pending.pop())','while(pending.length)for(const q of pending.pop())gl.deleteQuery(q)')
 change('gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)','gl.getQueryParameter(pending[0].at(-1),gl.QUERY_RESULT_AVAILABLE)')
 change('const q=pending.shift()\n       p.gpuMs=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)',`const list=pending.shift()
       const values=list.map(q=>{const v=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q);return v})
       p.gpuMs=values.reduce((a,b)=>a+b,0)
       if(split&&values.length===stages.length){
        stats.split.push(Object.fromEntries(stages.map((k,i)=>[k,values[i]])))
        if(stats.split.length>480)stats.split.shift()
       }`)
 change('pending.push(current);current=null','batch.push(current);pending.push(batch);current=null')
 for(const a of ['people.prepare(life,fr,pixels,','const mask=surveyTiles(bed,fr,camera.matrix,level,state,eye,keepCover,solid)','people.show(mirrored,reflectedEye,water)','scene(camera.matrix,eye,target.aa?.fb||target.fb,w,h,false)','people.show(camera.matrix,eye,-500)','drawSpray(camera.matrix,level,daylight,w)'])before(a,'counter.mark();')
}
