// Z up. Heading is measured counterclockwise from +X. Devices belong to the host.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
function point(p){
  if(!p||p.length!==3||!Array.from(p).every(Number.isFinite))throw new RangeError('position')
}
export function createViewRig({yaw=Math.PI/2,pitch=.29,overheadYaw=Math.PI/2,
    distance=4.1,height=1.15,overheadDistance=11,overheadPitch=1.04,shoulder=.45,obstruction}={}){
  if(![yaw,pitch,overheadYaw,distance,height,overheadDistance,overheadPitch,shoulder].every(Number.isFinite)||
     overheadPitch<=0||overheadPitch>Math.PI/2||
     Math.min(distance,height,overheadDistance)<=0)throw new RangeError('view')
  let mode='follow',focus=null,boom=distance,zoom=[1,1]
  const heading=()=>mode==='follow'?yaw:overheadYaw
  pitch=clamp(pitch,.03,1.1)
  return {
    get mode(){return mode},
    reset(){focus=null;boom=distance*zoom[0]},
    get yaw(){return heading()},
    setMode(next){
      if(!['follow','overhead'].includes(next))throw new RangeError('mode')
      if(mode!==next){focus=null;mode=next}
    },
    look(horizontal,vertical){
      if(![horizontal,vertical].every(Number.isFinite))throw new RangeError('look')
      if(mode==='follow'){yaw=wrap(yaw-horizontal);pitch=clamp(pitch+vertical,.03,1.1)}
    },
    zoom(factor){
      if(!Number.isFinite(factor)||factor<=0)throw new RangeError('zoom')
      const i=Number(mode==='overhead')
      zoom[i]=clamp(zoom[i]*factor,.74,1.48)
    },
    move(right,forward){
      if(![right,forward].every(Number.isFinite))throw new RangeError('axes')
      const a=heading(),s=Math.sin(a),c=Math.cos(a),n=Math.max(1,Math.hypot(right,forward))
      return [(c*forward+s*right)/n,(s*forward-c*right)/n]
    },
    // Targets are supplied in stable order. Cycle by screen bearing, including behind the camera.
    select(origin,candidates,current=null,direction=0){
      point(origin)
      const pool=[]
      for(const item of candidates){
        point(item.position)
        const x=item.position[0]-origin[0],y=item.position[1]-origin[1],d=Math.hypot(x,y)
        if(d<1e-6)continue
        const angle=wrap(heading()-Math.atan2(y,x))
        pool.push({item,angle,d,score:Math.abs(angle)+.105*d})
      }
      if(!pool.length)return null
      if(direction){
        pool.sort((a,b)=>a.angle-b.angle||a.d-b.d)
        const i=pool.findIndex(p=>p.item.id===current)
        if(i>=0)return pool[(i+Math.sign(direction)+pool.length)%pool.length].item
      }
      return pool.reduce((a,b)=>a.score<=b.score?a:b).item
    },
    step(dt,origin,target=null){
      point(origin)
      if(target)point(target)
      if(!Number.isFinite(dt)||dt<0)throw new RangeError('dt')
      const top=mode==='overhead',locked=!!target&&!top
      const damp=k=>focus?1-Math.exp(-dt*k):1
      const aim=[origin[0],origin[1],origin[2]+(top?.55:height)]
      let range=0
      if(locked){
        const x=target[0]-origin[0],y=target[1]-origin[1]
        range=Math.hypot(x,y)
        if(range>.001){
          yaw=wrap(yaw+wrap(Math.atan2(y,x)-yaw+.26)*damp(10))
          const lead=Math.min(.31,1.04/range)
          aim[0]+=x*lead;aim[1]+=y*lead
        }
      }
      const a=heading(),s=Math.sin(a),c=Math.cos(a)
      if(!top&&!locked){aim[0]+=shoulder*s;aim[1]-=shoulder*c}
      const blend=damp(18)
      if(!focus)boom=distance*zoom[0]
      focus=aim.map((x,i)=>focus?focus[i]+(x-focus[i])*blend:x)
      const r=top?overheadDistance*zoom[1]:(distance+Math.min(range*.18,1.45))*zoom[0]
      const p=top?overheadPitch:locked?clamp(.29+.018*range,.31,.53):pitch
      const flat=r*Math.cos(p)
      let length=flat
      if(!top){
        const limit=obstruction?.(focus.slice(),[-c,-s],flat)??flat
        if(!Number.isFinite(limit)||limit<0)throw new RangeError('obstruction')
        boom=Math.min(limit,flat,boom+(flat-boom)*damp(7))
        length=boom
      }
      const eye=[focus[0]-c*length,focus[1]-s*length,focus[2]+r*Math.sin(p)+(flat-length)*.82]
      return {eye,center:focus.slice(),yaw:a,shortening:flat-length}
    }
  }
}
