// Dense row-major passability, zero is blocked. Edge weights and heuristic are host policy.
// Positive heuristic weights may trade optimality for speed. Zero gives uniform cost search.
export function createGridPlanner(width,height,cost){
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<=0||height<=0||
      cost.length!==width*height)throw RangeError('grid')
  const directions=[-1,1,-width,width,-width-1,-width+1,width-1,width+1]
  const open=k=>Number.isInteger(k)&&k>=0&&k<cost.length&&cost[k]>0
  return function plan(start,goal,{bias=0,budget=Infinity,extra}={}){
    if(!Number.isFinite(bias)||bias<0||!(budget===Infinity||Number.isSafeInteger(budget)&&budget>0))
      throw RangeError('options')
    if(!open(start)||!open(goal))return {status:'blocked',visited:0}
    const seen=new Map(),heap=[]
    const x1=goal%width,y1=Math.floor(goal/width)
    function offer(k,g,parent){
      const old=seen.get(k)
      if(old&&(old.closed||old.g<=g))return
      const x=Math.abs(k%width-x1),y=Math.abs(Math.floor(k/width)-y1)
      const node={k,g,parent,closed:false,f:g+bias*(Math.max(x,y)+.41421356*Math.min(x,y))}
      seen.set(k,node)
      let i=heap.length
      while(i){
        const j=(i-1)>>1
        if(heap[j].f<=node.f)break
        heap[i]=heap[j]
        i=j
      }
      heap[i]=node
    }
    offer(start,0,null)
    while(heap.length){
      const n=heap[0],tail=heap.pop()
      if(heap.length){
        let i=0
        while(i*2+1<heap.length){
          let j=i*2+1
          if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++
          if(heap[j].f>=tail.f)break
          heap[i]=heap[j]
          i=j
        }
        heap[i]=tail
      }
      if(n!==seen.get(n.k))continue
      n.closed=true
      if(n.k===goal){
        const path=[]
        for(let q=n;q;q=q.parent)path.push(q.k)
        return {status:'found',cost:n.g,path:path.reverse(),visited:seen.size}
      }
      if(seen.size>budget)return {status:'budgetExceeded',visited:seen.size}
      const k=n.k,col=k%width
      for(let i=0;i<8;i++){
        const j=k+directions[i],diag=i>=4
        if(!open(j))continue
        if((i===0||i===4||i===6)&&!col)continue
        if((i===1||i===5||i===7)&&col===width-1)continue
        if(diag){
          const up=i<6?-width:width
          if(!open(k+up)||!open(j-up))continue
        }
        const delta=extra?extra(k,j):0
        if(delta===Infinity)continue
        if(!Number.isFinite(delta)||delta<0||!Number.isFinite(cost[j]))throw RangeError('cost')
        offer(j,n.g+cost[j]*(diag?Math.SQRT2:1)+delta,n)
      }
    }
    return {status:'unreachable',visited:seen.size}
  }
}

// Insertion order within a cell is stable. Recycle arrays on rebuild.
export function createSpatialGrid(size){
  if(!Number.isFinite(size)||size<=0)throw RangeError('size')
  const columns=new Map(),free=[],rows=[]
  function cell(p){
    const i=Math.floor(p/size)
    if(!Number.isSafeInteger(i))throw RangeError('position')
    return i
  }
  function clear(){
    for(const col of columns.values()){
      for(const list of col.values()){list.length=0;free.push(list)}
      col.clear();rows.push(col)
    }
    columns.clear()
  }
  return {
    clear,
    add(x,y,item){
      const i=cell(x),j=cell(y)
      let col=columns.get(i)
      if(!col)columns.set(i,col=rows.pop()??new Map())
      let list=col.get(j)
      if(!list)col.set(j,list=free.pop()??[])
      list.push(item)
    },
    visit(x,y,range,fn){
      if(!Number.isFinite(range)||range<0)throw RangeError('range')
      const i=cell(x),j=cell(y),r=Math.ceil(range/size)
      if(!Number.isSafeInteger(Math.max(Math.abs(i),Math.abs(j))+r))throw RangeError('range')
      for(let a=i-r;a<=i+r;a++){
        const col=columns.get(a)
        if(!col)continue
        for(let b=j-r;b<=j+r;b++){
          const list=col.get(b)
          if(list)for(const item of list)fn(item)
        }
      }
    }
  }
}

// Preserve an index per original step so game events and timing stay aligned.
// The host verifies each replacement edge, including terrain and clearance.
export function smoothRoute(points,accept,{passes=3}={}){
  if(!Array.isArray(points)||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))||
      typeof accept!=='function'||!Number.isInteger(passes)||passes<0||passes>16)throw RangeError('route')
  const out=points.map(p=>p.slice())
  for(let a=0;a+2<out.length;){
    let b=out.length-1
    for(;b>a+1;b--){
      const line=[out[a]]
      for(let j=a+1;j<=b;j++){
        const t=(j-a)/(b-a)
        const p=j===b?out[b]:out[a].map((v,k)=>v+(out[b][k]-v)*t)
        if(!accept(line.at(-1),p,j))break
        line.push(p)
      }
      if(line.length!==b-a+1)continue
      for(let j=a+1;j<b;j++)out[j]=line[j-a]
      break
    }
    a=b
  }
  for(let n=0;n<passes;n++){
    for(let i=1;i+1<out.length;i++){
      const a=out[i-1],b=out[i+1]
      const p=out[i].map((x,k)=>(a[k]+2*x+b[k])*.25)
      if(accept(a,p,i)&&accept(p,b,i+1))out[i]=p
    }
  }
  return out
}
