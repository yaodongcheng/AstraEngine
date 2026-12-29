function makeResidency(data,groups,stats){
  const spans=indexedSpans(data,groups), seen=new Set()
  const info=stats.stream={sourceCPU:data.byteLength,loads:0,reloads:0,evictions:0,uploaded:0,freed:0,peak:0,budget:21*1024*1024}
  const warmup=new Set(), recent=new Map()
  let cold=true
  const pool=createResourcePool({
    budget:info.budget,
    load(k){
      const span=spans.get(k)
      const pg=upload(span.vertices,span.indices())
      info.loads++;info.uploaded+=pg.byteLength
      if(seen.has(k))info.reloads++
      seen.add(k)
      info.peak=Math.max(info.peak,info.uploaded-info.freed)
      return pg
    },
    dispose(pg){pg.dispose();info.evictions++;info.freed+=pg.byteLength}
  })
  const pages=createPassPages(pool)
  function attach(list,get){
    for(const row of list){
      const k=String(row[0].k), span=spans.get(k)
      if(row[2][0]!==span.first||row[2][1]!==span.count)throw Error('unmapped span '+k)
      row[1]=get(k)
      if(!row[1])throw Error('missing page '+k)
    }
  }
  const keysOf=list=>list.map(row=>String(row[0].k))
  return {
    byteLength:0, pool, pages,
    async prepare(list,mirror,clusters,eye){
      const keys=new Set([...keysOf(list),...keysOf(mirror)])
      info.drawKeys=keys.size
      for(const c of clusters){
        if(Math.hypot(...c.center.map((n,i)=>n-eye[i]))>c.radius+7)continue
        for(const obj of c.items)if(Math.hypot(...obj.center.map((n,i)=>n-eye[i]))<obj.radius+7)keys.add(String(obj.k))
      }
      cold=false
      warmup.clear()
      // Retain recently visible prototypes for a short turn. No idle pins on a settled view.
      for(const key of keys)recent.set(key,stats.frames)
      for(const [key,f] of recent)if(stats.frames-f>10)recent.delete(key)
      await pages.update(recent.keys())
      attach(list,pages.get);attach(mirror,pages.get)
      Object.assign(info,pool.stats(),{pinned:recent.size})
      stats.baseBytes=info.bytes
    },
    async shadow(list,render){
      if(cold){
        for(const key of keysOf(list))warmup.add(key)
        await pages.update(warmup)
        attach(list,pages.get)
        render()
        return
      }
      await pages.temporary(keysOf(list),get=>{attach(list,get);render()})
    }
  }
}
