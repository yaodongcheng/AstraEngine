// Planar metres. (c,s) is the frontage tangent, (s,-c) the outward normal.
function ensure(ok,why){if(!ok)throw Error(why)}
function frame({x,y,c,s}){
  ensure([x,y,c,s].every(Number.isFinite)&&Math.abs(c*c+s*s-1)<1e-8,'Invalid frame')
}
function positive(...args){return args.every(n=>Number.isFinite(n)&&n>0)}
export function localBox(lot,u,v,width,depth){
  frame(lot)
  ensure([u,v,width,depth].every(Number.isFinite)&&width>=0&&depth>=0,'Invalid bounds')
  const {x,y,c,s}=lot
  const box={x:x+c*u+s*v,y:y+s*u-c*v,w:Math.abs(c)*width+Math.abs(s)*depth,d:Math.abs(s)*width+Math.abs(c)*depth}
  if(c*s!==0)box.axes={c,s,width,depth}
  return box
}
export function inside(b,x,y,r=0){
  const dx=x-b.x,dy=y-b.y
  if(!b.axes)return Math.abs(dx)<b.w/2+r&&Math.abs(dy)<b.d/2+r
  const {c,s,width,depth}=b.axes
  return Math.abs(c*dx+s*dy)<width/2+r&&Math.abs(s*dx-c*dy)<depth/2+r
}
function axes(b){return b.axes||{c:1,s:0,width:b.w,depth:b.d}}
export function overlaps(a,b){
  const left=axes(a),right=axes(b)
  function separated(x,y){
    const span=t=>Math.abs(x*t.c+y*t.s)*t.width+Math.abs(x*t.s-y*t.c)*t.depth
    return 2*Math.abs((b.x-a.x)*x+(b.y-a.y)*y)>=span(left)+span(right)-1e-9
  }
  for(const {c,s} of [left,right])if(separated(c,s)||separated(s,-c))return false
  return true
}

export function foundation(lot,heightAt,maxRise){
  const {width,depth,id}=lot
  ensure(positive(width,depth)&&Number.isFinite(maxRise)&&maxRise>=0,'Footprint '+id)
  const heights=[]
  for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
    const p=localBox(lot,i*width,j*depth,0,0)
    heights.push(heightAt(p.x,p.y))
  }
  ensure(heights.every(Number.isFinite),'Missing elevation '+id)
  const min=Math.min(...heights),max=Math.max(...heights)
  ensure(max-min<=maxRise,'Slope '+id)
  return {level:max,min,fill:max-min}
}

// Divide the buildable frontage from its left edge. Never move a protected site.
export function divideFrontage({id,x,y,c,s,length,bay,depth,choices,seed,alley=0,eave=0,reserved=[],heightAt=()=>0,maxRise=0}){
  const origin={x,y,c,s}
  frame(origin)
  ensure(id&&positive(length,bay,depth)&&choices.length&&choices.every(k=>Number.isSafeInteger(k)&&k>0)&&
    Number.isSafeInteger(seed)&&[alley,eave].every(n=>Number.isFinite(n)&&n>=0),'Frontage '+id)
  let at=0,state=seed>>>0
  const lots=[],conflicts=[]
  for(let i=0;at<length;i++){
    const name=id+'-'+i,usable=choices.filter(k=>at+k*bay+2*eave<=length+1e-8)
    if(!usable.length){conflicts.push({id:name,reason:'Narrow frontage',remaining:length-at});break}
    state=(Math.imul(state,1664525)+1013904223)>>>0
    const bays=usable[Math.floor(state/4294967296*usable.length)],width=bays*bay
    const centre=localBox(origin,at+eave+width/2,-depth/2,width,depth)
    const lot={...centre,id:name,c,s,width,depth,bays}
    const envelope=localBox(lot,0,0,width+2*eave,depth+2*eave)
    const hit=reserved.find(r=>overlaps(r,envelope))
    if(hit)conflicts.push({id:name,reason:'Reserved',other:hit.id})
    else {
      try{lots.push({...lot,base:foundation(lot,heightAt,maxRise)})}
      catch(error){conflicts.push({id:name,reason:error.message})}
    }
    at+=width+alley+2*eave
  }
  return {lots,conflicts}
}

export function partition(lot,{gap=0,offset=0,radius=.44,approach=.6}={}){
  const {width,depth,id}=lot
  ensure(positive(width,depth,radius)&&[gap,offset,approach].every(Number.isFinite)&&approach>=0&&
    (!gap||gap>=2*radius&&Math.abs(offset)+gap/2<width/2),'Opening '+id)
  const left=offset-gap/2,right=offset+gap/2
  const rooms=gap?[[-width/2,left],[right,width/2]]:[[-width/2,width/2]]
  const entries=gap?[1,-1].map(side=>({...localBox(lot,offset,side*(depth/2+approach),gap,.1),
    id:id+(side===1?'/front':'/rear')})):[]
  return {rooms,entries,left,right,walls:rooms.map(([a,b])=>localBox(lot,(a+b)/2,0,b-a,depth))}
}

export function validateLots(lots,radius=.44){
  ensure(positive(radius),'Radius')
  const ids=new Set()
  for(const a of lots){
    ensure(a.id&&!ids.has(a.id),'Duplicate '+a.id)
    ids.add(a.id)
    ensure(positive(a.w,a.d),'Bounds '+a.id)
  }
  for(const a of lots){
    const court=a.yard&&localBox(a,0,-(a.depth+a.yard)/2,a.width,a.yard+.2)
    for(const b of lots){
      if(a===b)continue
      const pair=a.id+' / '+b.id
      ensure(!overlaps(a,b),'Overlap '+pair)
      for(const e of a.entries||[])ensure(!inside(b,e.x,e.y,radius),'Entrance '+pair)
      if(court)ensure(![b,...(b.fittings||[]).map(f=>f.foot),...(b.entries||[])].some(p=>overlaps(court,p)),'Court '+pair)
    }
    if(a.gap){
      const corridor=localBox(a,a.offset,0,2*radius,a.depth+1.2)
      for(const b of lots)for(const p of [...b.walls||[],...(b.fittings||[]).map(f=>f.foot)])
        ensure(!overlaps(corridor,p),'Entrance '+a.id+' / '+b.id)
    }
  }
  return lots
}

// One selection per authored socket. IDs describe the socket, so substitutions preserve identity.
export function connectParts(lot,sockets,choices,kit){
  const used=new Set(),parts=[]
  for(const {id,type,u,v,z,span,clearance=0} of sockets){
    const key=lot.id+'/'+id,ref=choices[id]
    ensure(id&&!used.has(id)&&type&&positive(span)&&[u,v,z,clearance].every(Number.isFinite),'Socket '+key)
    used.add(id)
    const piece=Object.hasOwn(kit.pieces,ref)&&kit.pieces[ref]
    ensure(piece&&piece.type===type&&span>=piece.min&&span<=piece.max,'Part '+key)
    ensure(positive(piece.depth,piece.height)&&z>=clearance,'Clearance '+key)
    ensure(piece.material&&Object.hasOwn(kit.materials,piece.material)&&kit.materials[piece.material]!=null,'Material '+key)
    const foot=localBox(lot,u,v,span,piece.depth)
    parts.push({id:key,socket:id,ref,type,u,v,z,span,foot,material:piece.material,
      solid:!!piece.solid,opaque:!!piece.opaque,height:piece.height})
  }
  for(const id of Object.keys(choices))ensure(used.has(id),'Missing socket '+lot.id+'/'+id)
  return parts
}

// Shared spatial data for movement and visibility. Door state is supplied by the simulation.
export function districtSpace(solids,doors=[]){
  const ids=new Set()
  const gates=doors.map(({id,x,y,c,s,width,depth,approach})=>{
    ensure(id&&!ids.has(id)&&positive(width,depth,approach)&&approach>depth/2,'Door '+id)
    ids.add(id)
    const door={x,y,c,s}
    return {id,x,y,foot:localBox(door,0,0,width,depth),
      outside:localBox(door,0,approach,0,0),inside:localBox(door,0,-approach,0,0),
      beyond:(px,py)=>(px-x)*s-(py-y)*c<=0}
  })
  return {gates,blocked(x,y,r,states,sight=false){
    for(const g of gates)if(!(states&&Object.hasOwn(states,g.id)&&states[g.id]===true)&&inside(g.foot,x,y,r))return true
    for(const b of solids)if(!(sight?b.low||b.opaque===false:b.solid===false)&&inside(b,x,y,r))return true
    return false
  }}
}
