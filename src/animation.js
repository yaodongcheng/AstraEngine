// Times are seconds. Each player evaluates at most one edge per simulation step.
const unit = x => Math.max(0, Math.min(1, x))
const valid = x => Number.isFinite(x) && x >= 0

export function animationGraph(config) {
  return graphPlan(config)
}

// Controllers already know the winning state. Avoid a second scan and a
// quadratic wildcard edge table for large clip banks.
function graphPlan({initial,states,edges=[]},commands) {
  const nodes = new Map()
  for (const [name, def] of Object.entries(states)) {
    if (!name || name.split('/').some(s => !s || s === '*') ||
        !valid(def.duration) || def.duration === 0) throw RangeError('Invalid state '+name)
    const events = (def.events ?? []).map(e => {
      if (!valid(e.at) || e.at > def.duration) throw RangeError('Invalid event in '+name)
      return {...e}
    }).sort((a,b) => a.at - b.at)
    nodes.set(name, {name, duration:def.duration, loop:!!def.loop, events, edges:[]})
  }
  function get(name) {
    if (!nodes.has(name)) throw RangeError('Unknown state '+name)
    return nodes.get(name)
  }
  const start = get(initial)
  for (const {from,to,when,priority=0,fade=0,exit=0} of edges) {
    const target = get(to)
    if (!valid(fade) || !valid(exit) || !Number.isFinite(priority) ||
        typeof when !== 'function') throw RangeError('Invalid edge')
    let matches = 0
    for (const n of nodes.values()) {
      if (from === '*' || n.name === from || n.name.startsWith(from+'/')) {
        n.edges.push({target,when,priority,fade,exit})
        matches++
      }
    }
    if (!matches) throw RangeError('Unknown source '+from)
  }
  for (const n of nodes.values()) n.edges.sort((a,b) => b.priority-a.priority)
  return function createPlayer(emit, first = initial) {
    let node = first === initial ? start : get(first)
    let time = 0, cursor = 0, cycle = 0, previous = null, fade = 0, elapsed = 0, instance = 1
    const player = {
      get state(){ return node.name },
      get instance(){ return instance },
      get time(){ return time },
      get cycle(){ return cycle },
      get ended(){ return time === node.duration && !node.loop },
      get previous(){ return previous },
      get weight(){ return previous ? unit(elapsed/fade) : 1 },
      step(dt, input, fadeSeconds=dt) {
        if (!valid(dt) || !valid(fadeSeconds)) throw RangeError('Invalid time step')
        if(commands){
          if(input!=null)enter(get(input),commands.get(input).fade)
        }else for (const edge of node.edges) {
          if (time < edge.exit || !edge.when(input,player)) continue
          enter(edge.target,edge.fade)
          break
        }
        function enter(target,seconds){
          fade=seconds
          previous=fade?{state:node.name,time}:null
          elapsed=time=cursor=cycle=0
          node=target
          instance++
        }
        elapsed += fadeSeconds
        if (elapsed >= fade) previous = null
        // Consume all crossed markers, including both sides of a loop seam.
        if (node.loop && dt/node.duration > 10000) throw RangeError('Too many cycles in one step')
        const epsilon = node.duration * 1e-12
        while (true) {
          const left = node.duration - time
          const complete = dt >= left - epsilon
          time = complete ? node.duration : time + dt
          while (cursor < node.events.length && node.events[cursor].at <= time + epsilon) {
            const event = node.events[cursor++]
            emit?.(event, node.name, cycle)
          }
          if (!node.loop || !complete) break
          dt = Math.max(0, dt-left)
          time = cursor = 0
          cycle++
        }
        return player
      }
    }
    return player
  }
}

// Convert increasing object-space deformation errors to pixels-per-unit thresholds.
export function deformationThresholds(errors, pixels) {
  if (!valid(pixels) || !pixels) throw RangeError('Invalid pixel budget')
  return Array.from(errors, (error,i) => {
    if (!valid(error) || error <= (i ? errors[i-1] : 0)) throw RangeError('Expected increasing errors')
    return pixels/error
  })
}

// Screen-space extent, descending boundaries. Promote priority objects externally.
export function animationLOD(size, thresholds, last = -1, margin = .1) {
  if (!valid(size) || !valid(margin) || margin >= 1) throw RangeError('Invalid LOD')
  let level = 0
  for (const threshold of thresholds) {
    const factor = last < 0 ? 1 : last <= level ? 1-margin : 1+margin
    if (size >= threshold*factor) break
    level++
  }
  return level
}

// Packed local poses: xyz + quaternion xyzw. Additive inputs contain deltas.
export function mixPose(out, a, b, weight, mask, additive = false) {
  if (a.length % 7 || b.length !== a.length || out.length !== a.length ||
      !valid(weight) || (mask && mask.length !== a.length/7)) throw RangeError('Invalid pose')
  for (let i=0; i<a.length; i+=7) {
    const t = unit(weight * (mask ? mask[i/7] : 1))
    if(!t&&out===a&&mask)continue
    for (let j=i; j<i+3; j++) out[j] = a[j] + t*(b[j] - (additive ? 0 : a[j]))
    const j=i+3, x=a[j], y=a[j+1], z=a[j+2], w=a[j+3]
    let u=b[j], v=b[j+1], r=b[j+2], s=b[j+3]
    if (additive) {
      const X=w*u+x*s+y*r-z*v, Y=w*v+y*s+z*u-x*r
      const Z=w*r+z*s+x*v-y*u, W=w*s-x*u-y*v-z*r
      u=X; v=Y; r=Z; s=W
    }
    const f = x*u+y*v+z*r+w*s < 0 ? -t : t
    u=x*(1-t)+u*f; v=y*(1-t)+v*f; r=z*(1-t)+r*f; s=w*(1-t)+s*f
    const len = Math.hypot(u,v,r,s)
    if (!len || !Number.isFinite(len)) throw RangeError('Invalid quaternion')
    out[j]=u/len; out[j+1]=v/len; out[j+2]=r/len; out[j+3]=s/len
  }
  return out
}

// The caller converts local seconds to a fractional sample index.
export function samplePose(out,data,count,frame,loop=false,normalize=false){
  const size=out.length
  if(!size||size%7||!Number.isSafeInteger(count)||count<1||count*size>data.length||!valid(frame))
    throw RangeError('pose track')
  const f=loop?frame:Math.min(count-1,frame),i=Math.floor(f)%count
  const j=i+1<count?i+1:loop?0:i
  const a=data.subarray(i*size,(i+1)*size)
  if(f%1===0){out.set(a);return normalize?mixPose(out,out,out,0):out}
  return mixPose(out,a,data.subarray(j*size,(j+1)*size),f%1)
}

// Cumulative interleaved translation. The last sample is the closed cycle endpoint.
export function rootDelta(out,data,from,to,cycles=0){
  const stride=out.length,n=data.length/stride
  if(!stride||!Number.isSafeInteger(n)||!n||!valid(from)||!valid(to)||
      !Number.isSafeInteger(cycles)||cycles<0||(!cycles&&to<from))throw RangeError('root track')
  const a=Math.min(n-1,from),b=Math.min(n-1,to)
  const i=Math.floor(a)*stride,j=Math.floor(b)*stride,last=(n-1)*stride
  for(let k=0;k<stride;k++){
    const p=data[i+k],q=data[j+k]
    const start=p+((data[i+stride+k]??p)-p)*(a%1)
    const end=q+((data[j+stride+k]??q)-q)*(b%1)
    out[k]=end-start+cycles*(data[last+k]-data[k])
  }
  return out
}

// Packed column-major matrices. The caller may lend existing matrix storage.
export function createPoseWriter(parents,inverse,sockets=[],matrices){
  const n=parents.length,order=Array.from(parents),links=Array.from(sockets)
  if(!n||inverse.length!==16*n||order.some((p,i)=>!Number.isInteger(p)||p< -1||p>=i)||
      links.some(i=>!Number.isInteger(i)||i<0||i>=n))throw RangeError('skeleton')
  matrices??=order.map(()=>new Float64Array(16))
  if(matrices.length!==n||matrices.some(m=>m.length!==16))throw RangeError('matrix')
  const local=new Float64Array(16),stride=16*(n+links.length)
  // Left operand is always affine. Cache its rows before traversing columns.
  function multiply(out,offset,a,b,start){
    const xx=a[0],xy=a[4],xz=a[8],tx=a[12]
    const yx=a[1],yy=a[5],yz=a[9],ty=a[13]
    const zx=a[2],zy=a[6],zz=a[10],tz=a[14]
    for(let i=0;i<16;i+=4){
      const x=b[start+i],y=b[start+i+1],z=b[start+i+2],w=b[start+i+3]
      out[offset+i]=xx*x+xy*y+xz*z+tx*w
      out[offset+i+1]=yx*x+yy*y+yz*z+ty*w
      out[offset+i+2]=zx*x+zy*y+zz*z+tz*w
      out[offset+i+3]=w
    }
  }
  function write(out,row,pose,offset=0){
    if(!Number.isSafeInteger(row)||row<0||(row+1)*stride>out.length||
        !Number.isSafeInteger(offset)||offset<0||offset+7*n>pose.length)throw RangeError('pose row')
    const base=row*stride
    for(let i=0;i<n;i++){
      const k=offset+i*7
      let x=pose[k+3],y=pose[k+4],z=pose[k+5],w=pose[k+6]
      const len=Math.sqrt(x*x+y*y+z*z+w*w)
      if(!len||!Number.isFinite(len))throw RangeError('rotation')
      const f=1/len
      x*=f;y*=f;z*=f;w*=f
      const m=order[i]<0?matrices[i]:local
      m[0]=1-2*(y*y+z*z);m[1]=2*(x*y+w*z);m[2]=2*(x*z-w*y);m[3]=0
      m[4]=2*(x*y-w*z);m[5]=1-2*(x*x+z*z);m[6]=2*(y*z+w*x);m[7]=0
      m[8]=2*(x*z+w*y);m[9]=2*(y*z-w*x);m[10]=1-2*(x*x+y*y);m[11]=0
      m[12]=pose[k];m[13]=pose[k+1];m[14]=pose[k+2];m[15]=1
      if(order[i]>=0)multiply(matrices[i],0,matrices[order[i]],m,0)
      multiply(out,base+i*16,matrices[i],inverse,i*16)
    }
    for(let i=0;i<links.length;i++)out.set(matrices[links[i]],base+(n+i)*16)
    return out
  }
  return {stride,matrices,write}
}

// A rectangular cell of a blend space. Three scratch buffers may be reused.
export function blendCell(out, tmp, corners, x, y) {
  mixPose(tmp,corners[0],corners[1],unit(x))
  mixPose(out,corners[2],corners[3],unit(x))
  return mixPose(out,tmp,out,unit(y))
}

// Solve the elbow/knee and end positions in a common Cartesian frame.
export function twoBoneIK(base, target, pole, upper, lower) {
  if (![upper,lower].every(v => valid(v) && v > 0)) throw RangeError('Invalid limb')
  const sub = p => p.map((v,i) => v-base[i])
  const delta=sub(target), length=Math.hypot(...delta)
  const axis = length ? delta.map(v=>v/length) : [1,0,0]
  const project = p => {
    const dot = p.reduce((sum,v,i)=>sum+v*axis[i],0)
    return p.map((v,i)=>v-axis[i]*dot)
  }
  let bend = project(sub(pole))
  if (Math.hypot(...bend)<1e-7) bend = project(Math.abs(axis[0])<.9?[1,0,0]:[0,1,0])
  const dist=Math.max(Math.abs(upper-lower),Math.min(length,upper+lower))
  const along=dist ? (upper*upper-lower*lower+dist*dist)/(2*dist) : 0
  const height=Math.sqrt(Math.max(0,upper*upper-along*along))/Math.hypot(...bend)
  return {
    joint:axis.map((v,i)=>base[i]+v*along+bend[i]*height),
    end:axis.map((v,i)=>base[i]+v*dist)
  }
}

const plus = (a,b) => a.map((v,i)=>v+b[i])
const minus = (a,b) => a.map((v,i)=>v-b[i])
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x]
function normalized(v) {
  const n=Math.hypot(...v)
  if (!n || !Number.isFinite(n)) throw RangeError('Degenerate rotation or limb')
  return v.map(x=>x/n)
}
const invert = ([x,y,z,w]) => [-x,-y,-z,w]
function product([x,y,z,w],[a,b,c,d]) {
  return [w*a+x*d+y*c-z*b,w*b-x*c+y*d+z*a,w*c+x*b-y*a+z*d,w*d-x*a-y*b-z*c]
}
function rotate(q,v) {
  const t=cross(q,v)
  return plus(v,cross(q,t).map((x,i)=>2*(x+q[3]*t[i])))
}
function align(rotation,local,desired) {
  const a=normalized(rotate(rotation,local)), b=normalized(desired)
  const scalar=1+a.reduce((v,x,i)=>v+x*b[i],0)
  const delta=scalar<1e-12 ? [...cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]),0]
                           : [...cross(a,b),scalar]
  return normalized(product(normalized(delta),rotation))
}

// Resolve the parent chain once. Each solve updates a sampled local pose in place.
// Targets, poles and optional end orientation are in unscaled skeleton space.
export function createLimbIK(parents,tip) {
  return limbSolver(parents,tip,false)
}
// Advance the whole limb by the same fraction of its shortest joint arcs.
// Limit the fully solved target, then apply the independent contact envelope.
function slewLimb(history,goals,limit){
  if(history.length){
    const arcs=goals.map((q,i)=>{
      const from=history[i],dot=from.reduce((s,x,j)=>s+x*q[j],0)
      if(dot<0)goals[i]=q.map(x=>-x)
      return Math.acos(unit(Math.abs(dot)))
    })
    const largest=Math.max(...arcs)
    if(largest*2>limit){
      const t=limit/(largest*2)
      for(let i=0;i<3;i++){
        const a=arcs[i]
        if(a<1e-8)continue
        const w=Math.sin((1-t)*a)/Math.sin(a),v=Math.sin(t*a)/Math.sin(a)
        goals[i]=normalized(goals[i].map((x,j)=>history[i][j]*w+x*v))
      }
    }
  }
  for(let i=0;i<3;i++)history[i]=goals[i]
}

function limbSolver(parents,tip,contactMode) {
  const path=[], count=parents.length
  for (let i=tip; i!==-1; i=parents[i]) {
    if (!Number.isInteger(i)||i<0||i>=count||path.length>=count) throw RangeError('Invalid parent chain')
    path.unshift(i)
  }
  if (path.length<3) throw RangeError('Expected three joints')
  const [root,mid,end]=path.slice(-3)
  return function solve(pose,target,pole,options={}) {
    const {weight=1,orientation}=options
    const contact=contactMode?options.contact:null
    const check=(v,n)=>v?.length===n && Array.from(v).every(Number.isFinite)
    if (pose.length!==7*count||!check(target,3)||(!(contact&&pole===undefined)&&!check(pole,3))||!valid(weight)||weight>1||
        (orientation!==undefined&&!check(orientation,4))) throw RangeError('Invalid limb input')
    const local=i=>Array.from(pose.slice(i*7,i*7+3))
    const rotation=i=>normalized(Array.from(pose.slice(i*7+3,i*7+7)))
    let parent=[0,0,0,1],base=[0,0,0]
    for (const i of path) {
      base=plus(base,rotate(parent,local(i)))
      if (i===root) break
      parent=product(parent,rotation(i))
    }
    if (!check(base,3)) throw RangeError('Invalid joint position')
    const upper=local(mid),lower=local(end)
    const a=rotation(root),b=rotation(mid),c=rotation(end)
    const oldRoot=product(parent,a),oldMid=product(oldRoot,b)
    let hand=orientation===undefined?product(oldMid,c):normalized(Array.from(orientation))
    const bend=pole===undefined?plus(base,rotate(oldRoot,upper)):Array.from(pole)
    let wrist=Array.from(target)
    if(contact){
      if(contact.normal)hand=align(hand,contact.axis,contact.normal.map(v=>-v))
      wrist=minus(wrist,rotate(hand,contact.offset))
    }
    const goal=twoBoneIK(base,wrist,bend,Math.hypot(...upper),Math.hypot(...lower))
    const newRoot=align(oldRoot,upper,minus(goal.joint,base))
    const newMid=align(product(newRoot,b),lower,minus(goal.end,goal.joint))
    function write(i,q,r) {
      if (!weight) return
      const sign=q.reduce((s,x,j)=>s+x*r[j],0)<0?-1:1
      const mixed=normalized(q.map((x,j)=>x*(1-weight)+sign*weight*r[j]))
      for(let j=0;j<4;j++) pose[7*i+3+j]=mixed[j]
    }
    if(contact?.extension){
      const excess=Math.hypot(...minus(wrist,base))-Math.hypot(...upper)-Math.hypot(...lower)
      if(excess>0){
        const straight=align(hand,contact.extension,minus(goal.end,goal.joint))
        const t=unit(excess/contact.relaxDistance)
        const sign=hand.reduce((s,x,j)=>s+x*straight[j],0)<0?-1:1
        hand=normalized(hand.map((x,j)=>x*(1-t)+sign*t*straight[j]))
      }
    }
    const goals=[product(invert(parent),newRoot),product(invert(newRoot),newMid),product(invert(newMid),hand)]
    if(contact?.history)slewLimb(contact.history,goals,contact.limit)
    write(root,a,goals[0])
    write(mid,b,goals[1])
    write(end,c,goals[2])
    if(contact){
      const shoulder=product(parent,rotation(root)),elbow=product(shoulder,rotation(mid))
      const joint=plus(base,rotate(shoulder,upper))
      const actual=plus(joint,rotate(elbow,lower))
      contact.result.point=plus(actual,rotate(product(elbow,rotation(end)),contact.offset))
      contact.result.reachable=Math.hypot(...minus(wrist,goal.end))<1e-6
    }
    return pose
  }
}

// Branch weights propagate to descendants. Exact bone overrides do not.
// A plan is immutable to callers and may be shared by any number of players.
export function compilePoseLayers(parents, definitions) {
  const tree=Array.from(parents), n=tree.length
  if(!n||tree.some((p,i)=>!Number.isInteger(p)||p< -1||p>=i))throw RangeError('Layer skeleton')
  const layers=Object.entries(definitions).map(([name,def])=>{
    const {priority=0,mode='override',fadeIn=0,fadeOut=fadeIn,branches=[],bones=[]}=def
    if(!name||!Number.isFinite(priority)||!['additive','override'].includes(mode)||
       !valid(fadeIn)||!valid(fadeOut))throw RangeError('Layer configuration '+name)
    const mask=new Float32Array(n).fill(-1)
    function assign(entries){
      for(const entry of entries){
        const [index,weight=1]=Array.isArray(entry)?entry:[entry]
        if(!Number.isInteger(index)||index<0||index>=n||!valid(weight)||weight>1)
          throw RangeError('Layer bone '+name)
        mask[index]=weight
      }
    }
    assign(branches)
    for(let i=0;i<n;i++)if(mask[i]<0)mask[i]=tree[i]<0?0:mask[tree[i]]
    assign(bones)
    if(!mask.some(Boolean))throw RangeError('Empty layer '+name)
    return {name,priority,mask,fadeIn,fadeOut,additive:mode==='additive'}
  }).sort((a,b)=>a.priority-b.priority)
  const names=new Set(layers.map(l=>l.name))
  if(!names.size)throw RangeError('Empty layer plan')
  return function createPlayer(){
    const states=layers.map(()=>({weight:0,last:null}))
    function reset(){
      for(const s of states){s.weight=0;s.last=null}
    }
    // Sample a fresh base every frame. Keep a private snapshot only for
    // fading layers, so a recycled clip scratch buffer cannot change an exit.
    function step(pose,dt,inputs={}){
      if(!valid(dt)||pose.length!==n*7)throw RangeError('Layer step')
      for(const key of Object.keys(inputs)){
        const input=inputs[key]
        if(!names.has(key))throw RangeError('Unknown layer '+key)
        if(input==null)continue
        const {pose:source,weight=1}=input
        if(source?.length!==pose.length||source===pose||!valid(weight)||weight>1)
          throw RangeError('Layer input '+key)
      }
      for(let i=0;i<layers.length;i++){
        const {name,mask,fadeIn,fadeOut,additive}=layers[i],s=states[i]
        const input=Object.hasOwn(inputs,name)?inputs[name]:null
        const target=input?(input.weight??1):0
        const duration=target>s.weight?fadeIn:fadeOut
        s.weight=duration?s.weight+Math.sign(target-s.weight)*Math.min(Math.abs(target-s.weight),dt/duration):target
        if(!s.weight)continue
        if(fadeOut&&input){
          s.last??=new Float32Array(pose.length)
          s.last.set(input.pose)
        }
        mixPose(pose,pose,input?.pose??s.last,s.weight,mask,additive)
      }
      return pose
    }
    const weights=()=>Object.fromEntries(layers.map(({name},i)=>[name,states[i].weight]))
    return {step,reset,weights}
  }
}


// One controller per limb. With no transform the caller works in skeleton
// space. With a transform all point, orientation and pole inputs are world-space.
export function createContactIK(parents,tip,{fadeIn=.12,fadeOut=.16,offset=[0,0,0],axis=[0,0,1],maxTurnRate,extensionAxis,relaxDistance=.15}={}){
  const solve=limbSolver(parents,tip,true)
  const vector=(value,n)=>{
    if(value?.length!==n||!Array.from(value).every(Number.isFinite))throw RangeError('Contact vector')
    return Array.from(value)
  }
  const quat=value=>normalized(vector(value,4))
  if(!valid(fadeIn)||!valid(fadeOut))throw RangeError('Contact fade')
  const socket=vector(offset,3),direction=normalized(vector(axis,3))
  if((maxTurnRate!=null&&(!valid(maxTurnRate)||!maxTurnRate))||!valid(relaxDistance)||!relaxDistance)
    throw RangeError('Contact limits')
  const history=maxTurnRate?[]:null,extension=extensionAxis&&normalized(vector(extensionAxis,3))
  let last=null,weight=0
  function reset(){last=null;weight=0;if(history)history.length=0}
  function step(pose,dt,request,transform={}){
    const {position=[0,0,0],rotation=[0,0,0,1],scale=1}=transform
    if(!valid(dt)||!valid(scale)||!scale)throw RangeError('Contact step')
    const origin=vector(position,3),q=quat(rotation),inv=invert(q)
    const local=p=>rotate(inv,minus(p,origin)).map(x=>x/scale)
    const target=request?(request.weight??1):0
    if(!valid(target)||target>1)throw RangeError('Contact weight')
    if(request?.normal!=null&&request.orientation!=null)throw RangeError('Ambiguous contact orientation')
    const goal=request?{
      point:vector(request.point,3),
      pole:request.pole==null?null:vector(request.pole,3),
      orientation:request.orientation==null?null:quat(request.orientation),
      normal:request.normal==null?null:normalized(vector(request.normal,3)),
      offset:request.offset==null?socket:vector(request.offset,3)
    }:last
    const duration=target>weight?fadeIn:fadeOut
    const next=duration?weight+Math.sign(target-weight)*Math.min(Math.abs(target-weight),dt/duration):target
    if(!goal||!next){reset();return null}
    const result={}
    solve(pose,local(goal.point),goal.pole?local(goal.pole):undefined,{
      orientation:goal.orientation?product(inv,goal.orientation):undefined,
      contact:{offset:goal.offset,axis:direction,normal:goal.normal&&rotate(inv,goal.normal),result,
        history,limit:maxTurnRate*dt,extension,relaxDistance},
      weight:next
    })
    weight=next
    last=goal
    const point=plus(origin,rotate(q,result.point.map(v=>v*scale)))
    return {point,weight,reachable:result.reachable,error:Math.hypot(...minus(point,goal.point))}
  }
  return {step,reset}
}

// Ordered selectors over independent graphs. One reusable definition, one
// controller per actor. Graph clocks use seconds; fades use elapsed wall dt.
export function compileAnimationController(definitions){
  const description=Object.create(null)
  const plans=Object.entries(definitions).map(([key,{initial,states,select,restart='never'}])=>{
    if((select!=null&&typeof select!=='function')||!['never','ended','always'].includes(restart))throw RangeError('Controller selection')
    if(!key||!Array.isArray(states)||!states.length)throw RangeError('Controller layer')
    const nodes=Object.create(null),lookup=new Map()
    const rules=states.map(({name,when,label=name,condition,priority=0,fade=0,rate=1,
      clip=null,duration=1,loop=true,events=[],interrupt=false})=>{
      if(typeof name!=='string'||lookup.has(name)||!valid(rate)||!Number.isFinite(priority)||
        (when!=null&&typeof when!=='function'))throw RangeError('Controller state '+name)
      const rule={name,label,priority,fade,rate,clip,duration,loop,interrupt,
        condition:condition??(when?String(when):name),when}
      lookup.set(name,rule)
      nodes[name]={duration,loop,events}
      if(select&&when)throw RangeError('Ambiguous controller selection')
      return rule
    }).sort((a,b)=>b.priority-a.priority)
    const create=graphPlan({initial,states:nodes},lookup)
    description[key]=Object.freeze(rules.map(({when,...info})=>Object.freeze(info)))
    return {key,lookup,rules,create,select,restart}
  })
  if(!plans.length)throw RangeError('No controller layers')
  function create(emit,initial={}){
    const layers=Object.create(null),pending=new Map(),active=new Map()
    for(const {key,create} of plans)layers[key]=create(
      (event,state,cycle)=>emit?.(event,state,cycle,key),Object.hasOwn(initial,key)?initial[key]:undefined)
    function planFor(key){
      const plan=plans.find(x=>x.key===key)
      if(!plan)throw RangeError('Unknown layer '+key)
      return plan
    }
    // A one-shot overrides ordinary selection until completion or cancellation.
    // Higher-priority interrupt states can take control on the same step.
    function play(key,name){
      const rule=planFor(key).lookup.get(name)
      if(!rule||rule.loop)throw RangeError('Expected a one-shot state')
      const owner=pending.get(key)??active.get(key)
      if(owner&&owner.priority>rule.priority&&!layers[key].ended)return false
      pending.set(key,rule)
      return true
    }
    function stop(key){
      planFor(key)
      pending.delete(key);active.delete(key)
    }
    function step(dt,input){
      if(!valid(dt))throw RangeError('Controller step')
      for(const {key,lookup,rules,select,restart:policy} of plans){
        const p=layers[key],request=pending.get(key)
        const name=select?.(input,p)
        const selected=select?lookup.get(name):rules.find(r=>r.when?r.when(input,p):input===r.name)
        if(name!=null&&!selected)throw RangeError('Unknown state '+name)
        let owner=request??(p.ended?null:active.get(key))
        if(owner&&selected?.interrupt&&selected.priority>=owner.priority)owner=null
        if(owner)active.set(key,owner)
        else active.delete(key)
        pending.delete(key)
        const next=owner??selected??lookup.get(p.state)
        const restart=owner?owner===request:selected&&(policy==='always'||policy==='ended'&&p.ended)
        p.step(dt*next.rate,restart||p.state!==next.name?next.name:null,dt)
      }
      return layers
    }
    function inspect(){
      return Object.fromEntries(plans.map(({key,lookup})=>{
        const p=layers[key],r=lookup.get(p.state)
        return [key,{state:p.state,time:p.time,cycle:p.cycle,instance:p.instance,weight:p.weight,
          previous:p.previous&&{...p.previous},ended:p.ended,clip:r.clip,rate:r.rate,override:active.has(key)}]
      }))
    }
    function sample(key,sampler,out,options={}){
      const p=layers[key],r=planFor(key).lookup.get(p.state)
      if(r.clip==null)throw RangeError('Unbound state '+p.state)
      return sampler.sample(out,r.clip,{time:p.time,loop:r.loop,...options})
    }
    return {layers,step,play,stop,inspect,sample}
  }
  // A single layer also fits the state/time/step interface of animationGraph.
  if(plans.length===1)create.single=(emit,first)=>{
    const key=plans[0].key
    const actor=create(emit,first===undefined?{}:{[key]:first})
    const player=Object.create(actor.layers[key])
    player.step=(dt,input)=>{actor.step(dt,input);return player}
    player.inspect=actor.inspect
    return player
  }
  create.layers=Object.freeze(description)
  return create
}

// Nodes sample into caller-owned pose buffers. Clip handles are local to
// the supplied bank. Explicit frames allow distance- or gameplay-driven time.
export function createPoseSampler(clips,bones){
  if(!Number.isInteger(bones)||bones<1)throw RangeError('Pose size')
  let corners,tmp
  function sample(out,id,{frame,time=0,fps=60,loop=false}={}){
    const clip=clips[id]
    if(!clip||out.length!==bones*7||!valid(fps)||!valid(time))throw RangeError('Clip '+id)
    return samplePose(out,clip.data,clip.n,frame??time*fps,loop)
  }
  function cell(out,ids,x,y,clock){
    if(ids.length!==4||!Number.isFinite(x)||!Number.isFinite(y))throw RangeError('Blend cell')
    corners??=Array.from({length:4},()=>new Float32Array(7*bones))
    tmp??=new Float32Array(7*bones)
    for(let i=0;i<4;i++)sample(corners[i],ids[i],clock)
    return blendCell(out,tmp,corners,x,y)
  }
  return {sample,cell}
}

// Cache the last *displayed* pose at interruption, before props and IK.
// Each region owns its transition source, even if two layers change together.
export function compilePoseTransitions(parents,regions){
  const whole=Object.values(regions).some(r=>r.whole)
  if(whole&&Object.keys(regions).length!==1)throw RangeError('Whole pose region must be exclusive')
  const make=compilePoseLayers(parents,Object.fromEntries(Object.entries(regions).map(
    ([name,{branches,bones}])=>[name,whole?{bones:Array.from(parents,(_,i)=>i)}:{branches,bones}])))
  const names=Object.keys(regions)
  return function create(){
    const mixer=make(),last=new Float32Array(parents.length*7)
    const slots=names.map(()=>({source:last.slice(),key:null}))
    let ready=false
    function reset(){ready=false;mixer.reset()}
    function step(pose,controls,adjust){
      const inputs=Object.create(null)
      if(pose.length!==last.length)throw RangeError('Transition pose')
      for(let i=0;i<names.length;i++){
        const name=names[i],c=controls[name]
        if(c?.state==null||!valid(c.weight)||c.weight>1)throw RangeError('Transition '+name)
      }
      for(let i=0;i<names.length;i++){
        const name=names[i],slot=slots[i],{state,weight}=controls[name]
        if(!ready||state!==slot.key){
          slot.source.set(ready?last:pose)
          if(ready)controls[name].capture?.(slot.source)
          slot.key=state
        }
        if(ready&&whole){
          if(weight<1||controls[name].normalizeEnd)mixPose(pose,slot.source,pose,weight)
        }else if(ready&&weight<1)inputs[name]={pose:slot.source,weight:1-weight}
      }
      if(Object.keys(inputs).length)mixer.step(pose,0,inputs)
      adjust?.(pose,source)
      last.set(pose);ready=true
      return pose
    }
    function source(name){
      const i=names.indexOf(name)
      if(i<0)throw RangeError('Unknown region')
      return slots[i].source
    }
    return {step,reset,source}
  }
}

// The caller supplies fresh animation samples and already resolved targets.
// Solve in declaration order. A missing target releases the current contact.
export function createPosePipeline(parents,{layers,contacts={},limbs:localTips={}}){
  // Stateless constraints for already-local targets, including offline bakes.
  const direct=Object.entries(localTips).map(([name,tip])=>{
    if(Object.hasOwn(contacts,name))throw RangeError('Duplicate IK target '+name)
    return [name,createLimbIK(parents,tip)]
  })
  const mix=layers?.()
  const limbs=Object.entries(contacts).map(([key,{tip,...options}])=>[key,createContactIK(parents,tip,options)])
  function reset(){mix?.reset();for(const [,ik] of limbs)ik.reset()}
  function step(pose,dt,{inputs,adjust,targets={},model}={}){
    if(!valid(dt)||pose.length!==parents.length*7)throw RangeError('Pipeline pose')
    mix?.step(pose,dt,inputs)
    adjust?.(pose)
    const hits=Object.create(null)
    for(const [key,solve] of direct){
      const t=targets[key]
      if(t)hits[key]=solve(pose,t.point,t.pole,t)
    }
    for(const [key,ik] of limbs)hits[key]=ik.step(pose,dt,targets[key],model)
    return {weights:mix?.weights()??{},hits}
  }
  return {step,reset}
}

// Resolve one pair of baked palette rows, shared by skin, attachments and
// shadows. The caller owns the output and the simulation clock.
export function samplePoseRows(out,{first,n},frame,{loop=false,stride=1,interpolate=true,previous=null,weight=1}={}){
  if(!Number.isSafeInteger(first)||first<0||!Number.isSafeInteger(n)||n<1||
    !Number.isSafeInteger(stride)||stride<1||!valid(frame)||!valid(weight)||weight>1||
    previous!=null&&(!Number.isSafeInteger(previous)||previous<0))throw RangeError('Palette sample')
  const f=loop?frame%n:Math.min(n-1,frame)
  const i=Math.floor(f/stride)*stride
  out.row=first+i
  out.next=previous??(first+(loop?(i+1)%n:Math.min(i+1,n-1)))
  out.weight=previous!=null?1-weight:interpolate?f%1:0
  return out
}
