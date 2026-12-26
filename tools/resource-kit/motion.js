// Offline motion manifests. Local joint transforms are xyz + xyzw float32, frame-major.
import {sha256} from './index.js'

function check(value,reason){if(!value)throw Error(reason)}
const fingerprint=value=>sha256(JSON.stringify(value))
const pos=n=>Number.isSafeInteger(n)&&n>0
const name=s=>typeof s==='string'&&/^[A-Za-z0-9_-]+$/.test(s)

export function skeleton({parents,bind,up,unit}){
  check(Array.isArray(parents)&&parents.length&&parents[0]===-1&&
    parents.every((p,i)=>Number.isInteger(p)&&p<i&&p>=-1),'Parents must precede children')
  check(['X','Y','Z'].includes(up)&&Number.isFinite(unit)&&unit>0,'Coordinates')
  check(bind instanceof Float32Array&&bind.length===16*parents.length&&bind.every(Number.isFinite),'Inverse bind')
  const inverse=sha256(new Uint8Array(bind.buffer,bind.byteOffset,bind.byteLength))
  return {bones:parents.length,up,unit,inverse,hash:fingerprint([parents,inverse,up,unit])}
}

function validPose(data,count){
  check(data instanceof Float32Array&&data.length===count*7,'Track length')
  for(let k=0;k<data.length;k+=7){
    check(Number.isFinite(data[k]+data[k+1]+data[k+2]),'Translation')
    const norm=data[k+3]**2+data[k+4]**2+data[k+5]**2+data[k+6]**2
    check(norm>1e-10&&Number.isFinite(norm),'Rotation')
  }
}
export function motionIndex(groups){
  const entries=new Map()
  for(const {source,resource,version,sha256:content,skeleton:rig,pair,clips} of groups){
    check(name(source)&&typeof resource==='string'&&resource.startsWith('animation/')&&
      typeof version==='string'&&/^[0-9a-f]{64}$/.test(content),'Source')
    check(pos(rig.bones)&&/^[0-9a-f]{64}$/.test(rig.hash),'Skeleton fingerprint')
    if(pair)check(name(pair.id)&&pos(pair.bones)&&/^[0-9a-f]{64}$/.test(pair.hash),'Paired skeleton')
    for(const c of clips){
      const {pack,id,frames,fps,loop,events=[],label='',segment,weapon}=c
      check(name(String(pack))&&name(String(id))&&pack!=null&&id!=null&&name(segment),'Identifier')
      const key=[source,pack,id].join('/')
      check(!entries.has(key),'Duplicate motion '+key)
      check(pos(frames)&&Number.isFinite(fps)&&fps>0&&typeof loop==='boolean','Timing '+key)
      check(Array.isArray(events)&&events.every(n=>Number.isSafeInteger(n)&&n>=0),'Markers '+key)
      check(pair?weapon?.bones===pair.bones&&weapon.frames===frames&&weapon.fps===fps&&
        weapon.id===id&&weapon.pack===pair.id:!weapon,'Mismatched paired track '+key)
      const descriptor={key,source,resource,version,sha256:content,segment,pack,id,frames,fps,loop,
        label,rig,pair,events:events.filter(f=>f<frames),outside:events.filter(f=>f>=frames)}
      entries.set(key,descriptor)
    }
  }
  return {
    search(term=''){return [...entries.values()].filter(c=>(c.key+' '+c.label).includes(term))},
    find(key){check(entries.has(key),'Unknown motion '+key);return entries.get(key)},
    select(lock,keys){
      check(keys.length&&new Set(keys).size===keys.length,'Empty or duplicate motion request')
      const ids=new Map()
      for(const key of keys){
        const c=this.find(key),r=lock.resources.find(r=>r.id===c.resource)
        check(r&&r.version===c.version&&r.sha256===c.sha256&&(!r.select||r.select.includes(c.segment)),'Unpinned segment '+key)
        if(!ids.has(r.id))ids.set(r.id,[])
        ids.get(r.id).push(c.segment)
      }
      return {ids:[...ids.keys()],lock:{...lock,resources:lock.resources.map(r=>ids.has(r.id)?{...r,select:ids.get(r.id)}:r)}}
    }
  }
}

// Copy planar displacement out of the pose once. This is not a movement policy.
export function splitTracks(clip,bytes,target,axes){
  check(clip.rig.hash===target.hash&&clip.rig.bones===target.bones,'Incompatible skeleton '+clip.key)
  check(axes.length===2&&new Set(axes).size===2&&axes.every(a=>[0,1,2].includes(a)&&'XYZ'[a]!==target.up),'Root axes')
  const n=clip.frames,size=target.bones*7,body=n*size,extra=n*(clip.pair?.bones??0)*7
  check(bytes instanceof Uint8Array&&bytes.length===(body+extra)*4,'Incomplete track '+clip.key)
  const floats=new Float32Array(Uint8Array.from(bytes).buffer)
  const pose=floats.subarray(0,body),weapon=extra?floats.subarray(body):null
  validPose(pose,n*target.bones)
  if(weapon)validPose(weapon,n*clip.pair.bones)
  const root=new Float32Array(n*2),origin=axes.map(a=>pose[a])
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){
    const k=i*size+axes[j]
    root[i*2+j]=pose[k]-origin[j]
    pose[k]=0
  }
  return {pose,weapon,root,origin}
}

// Both tracks consume the same frame and loop policy. The caller supplies the locked runtime sampler.
export function previewFrame(samplePose,clip,tracks,frame){
  check(Number.isFinite(frame)&&frame>=0,'Frame')
  const sample=(data,bones)=>samplePose(new Float32Array(7*bones),data,clip.frames,frame,clip.loop)
  check(!!tracks.weapon===!!clip.pair,'Missing paired track')
  return {pose:sample(tracks.pose,clip.rig.bones),weapon:clip.pair?sample(tracks.weapon,clip.pair.bones):null}
}

function product(a,b){
  const [x,y,z,w]=a,[u,v,s,t]=b
  return [w*u+x*t+y*s-z*v,w*v+y*t+z*u-x*s,w*s+z*t+x*v-y*u,w*t-x*u-y*v-z*s]
}
function rotation(a,k){
  const q=a.subarray(k+3,k+7),n=Math.hypot(...q)
  return Array.from(q,v=>v/n)
}

// Local bind-pose deltas for explicitly mapped, axis-compatible skeletons.
// Unmapped target joints retain their rest pose. Root travel stays separate.
export function retargetLocal({sourceRest,targetRest,map,source,target},poses){
  check(source.up===target.up&&source.unit===target.unit,'Convert axes and units first')
  validPose(sourceRest,source.bones)
  validPose(targetRest,target.bones)
  check(map.length===target.bones&&map.every(i=>Number.isInteger(i)&&i>=-1&&i<source.bones),'Bone map')
  const frames=poses.length/(source.bones*7)
  check(pos(frames),'Input frames')
  validPose(poses,source.bones*frames)
  const out=new Float32Array(frames*targetRest.length)
  const offsets=Array.from(map,(joint,i)=>{
    if(joint<0)return null
    const [x,y,z,w]=rotation(sourceRest,joint*7)
    return product(rotation(targetRest,i*7),[-x,-y,-z,w])
  })
  for(let f=0;f<frames;f++){
    out.set(targetRest,f*targetRest.length)
    for(let j=0;j<map.length;j++)if(map[j]>=0){
      const q=rotation(poses,(f*source.bones+map[j])*7)
      out.set(product(offsets[j],q),(f*target.bones+j)*7+3)
    }
  }
  return out
}
