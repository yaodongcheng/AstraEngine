"""Offline CMU everyday walking take. Skip the BVH calibration pose."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as Rot
def read(p):
 text=Path(p).read_text()
 skeleton,frames=text.split('MOTION')
 nodes=[];stack=[]
 for line in skeleton.splitlines():
  t=line.split()
  if not t:continue
  if t[0] in ('ROOT','JOINT','End'):name=t[1]
  elif t[0]=='{':stack.append(name)
  elif t[0]=='}':stack.pop()
  elif t[0]=='OFFSET':offset=np.array(t[1:],float)
  elif t[0]=='CHANNELS':
   assert t[-3:]==['Zrotation','Yrotation','Xrotation']
   nodes.append((stack[-1],stack[-2] if len(stack)>1 else None,offset))
 matrix=np.loadtxt(frames.strip().splitlines()[2:])[1:]
 assert matrix.shape[1]==3+3*len(nodes)
 xyz={};rot={}
 for i,(name,parent,v) in enumerate(nodes):
  q=Rot.from_euler('ZYX',matrix[:,3*i+3:3*i+6],degrees=True)
  rot[name]=rot[parent]*q if parent else q
  xyz[name]=xyz[parent]+rot[parent].apply(v) if parent else matrix[:,:3]
 path=xyz['Hips']
 f=(path[-25:].mean(0)-path[:25].mean(0));f[1]=0
 f=f/np.linalg.norm(f)
 up=np.array([0,1,0])
 X=np.cross(f,up)
 axes=np.stack((X,f,up),axis=-1)
 return {k:v@axes for k,v in xyz.items()}

def ease(t):
 t=np.clip(t,0,1)
 return t*t*(3-2*t)

def unit(v):
 return v/np.linalg.norm(v,axis=-1,keepdims=True)

def swing(v,u):
 v=unit(np.broadcast_to(v,u.shape));u=unit(u)
 return Rot.from_quat(np.column_stack((np.cross(v,u),1+(v*u).sum(1))))

def axis(k,angle):
 return Rot.from_euler(k,angle[:,None])

def smooth_cycle(x):
 # One closed stride sampled at 120 Hz. Preserve the first three
 # harmonics, taper to zero above six Hz. Real, even gain introduces
 # no delay, including across the join. Work on vectors, not Euler
 # angles or quaternion components. Never filter solved support feet.
 freq=np.fft.rfftfreq(len(x),d=1/120)
 gain=1-ease((freq-3.0)/3.0)
 gain=gain.reshape((-1,)+(1,)*(x.ndim-1))
 return np.fft.irfft(np.fft.rfft(x,axis=0)*gain,n=len(x),axis=0)

def bake(p,rig):
 # Right ankle forward peaks after dropping the calibration pose.
 # Only the period is supplied by the catalogue. All motion is CMU.
 start,stop,expected={
  '02_01.bvh':(67,200,'cf56db43157acc3d200b3d4215523f54d354a8926bea67e1f6c8031bd335ba7e'),
  '02_02.bvh':(68,185,'569a1dcb5dba169249761fe32c9fc1e5fed5e75db43bd50576a514e57d1ca7a1')
 }[Path(p).name]
 assert hashlib.sha256(Path(p).read_bytes()).hexdigest()==expected
 a=read(p)
 n=stop-start
 frames=rig.get('frames',n)
 stride=rig.get('stride',1.24)
 assert 1.1<=stride<=1.45 and 100<=frames<=160
 f=np.arange(n)
 # Feather the two neighbouring strides at the loop seam.
 def period(x):
  u=x[start:stop].copy()
  w=ease((f[:20]+20)/40)[:,None]
  u[:20]=u[:20]*w+x[stop:stop+20]*(1-w)
  w=ease(f[:20]/40)[:,None]
  u[-20:]=u[-20:]*(1-w)+x[start-20:start]*w
  if frames!=n:
   from scipy.signal import resample
   u=resample(u,frames,axis=0)
  return u
 t=np.arange(frames)/frames
 def rel(top,base):
  return period(a[top]-a[base])
 def frame(chain,lean):
  across=unit(smooth_cycle(rel('Right'+chain,'Left'+chain)))
  roll=-np.arcsin(across[:,2])
  yaw=np.arctan2(across[:,1],across[:,0])
  return axis('Z',yaw-yaw.mean())*axis('Y',roll-roll.mean())*axis('X',lean)
 names=rig['names']
 rest=np.array(rig['rest']).reshape(-1,7)
 dest=np.tile(rest,(frames,1,1))
 def put(name,world,parent=None):
  local=world if parent is None else parent.inv()*world
  dest[:,names.index(name),3:]=local.as_quat()
 def offset(name):
  return rest[names.index(name),:3]
 root=period(a['Hips']-np.arange(len(a['Hips']))[:,None]*(a['Hips'][stop]-a['Hips'][start])/n)
 root=smooth_cycle(root-root.mean(0))*.052
 root[:,1]*=.68
 root[:,2]+=.866
 root[:,0]*=1.12
 pelvis=frame('UpLeg',np.zeros(frames))
 chest=frame('Arm',-.062-.82*unit(smooth_cycle(rel('Spine1','Hips')))[:,1])
 put('pelvis',pelvis)
 twist=(pelvis.inv()*chest).as_rotvec()
 for k,w in enumerate((.36,.32,.32),1):
  put('spine_0'+str(k),Rot.from_rotvec(twist*w))
 put('neck_01',Rot.from_rotvec(-.65*chest.as_rotvec()))
 # Capture the arm directions; accommodate wider cloth at the hips.
 legs=[]
 for side,s,suffix in (('Right',1,'_r'),('Left',-1,'_l')):
  def name(key):return key+suffix
  u=unit(smooth_cycle(rel(side+'ForeArm',side+'Arm')))
  v=unit(smooth_cycle(rel(side+'Hand',side+'ForeArm')))
  u[:,0]=s*(.15+.76*(s*u[:,0]-s*u[:,0].mean()))
  v[:,0]=s*(.085+.70*(s*v[:,0]-s*v[:,0].mean()))
  arm=swing(offset(name('lowerarm')),u)
  fore=swing(offset(name('hand')),v)
  put(name('upperarm'),arm,chest)
  put(name('lowerarm'),fore,arm)
  put(name('hand'),Rot.from_rotvec(.40*fore.as_rotvec()),fore)
  # Preserve the recorded swing and roll, pin the support interval to
  # world distance, and solve the two target leg lengths in metres.
  phase=(t-(0 if s>0 else .5))%1
  hip=pelvis.apply(offset(name('thigh')))
  ankle=rel(side+'Foot',side+'UpLeg')*.052
  toe=unit(smooth_cycle(rel(side+'ToeBase',side+'Foot')))
  pitch=np.arctan2(toe[:,2],toe[:,1])
  pitch=np.clip(pitch-pitch[(phase>.16)&(phase<.36)].mean(),-.93,.33)
  support=ease((phase-.012)/.08)*(1-ease((phase-.51)/.13))
  pitch*=1-ease((phase-.02)/.09)*(1-ease((phase-.405)/.08))
  yaw=np.arctan2(-toe[:,0],toe[:,1])
  foot=axis('Z',np.clip(yaw,-.22,.22))*axis('X',pitch)
  pos=ankle+hip+root
  pos[:,0]=s*.075+.55*(pos[:,0]-pos[:,0].mean())
  pos[:,0]+=support*(s*.075-pos[:,0])
  line=.317*(stride/1.24)-stride*phase
  # Approach the planted line continuously on both sides of the seam.
  lead=ease((phase-.905)/.095)
  hold=1-ease((phase-.51)/.13)
  pos[:,1]+=(lead+hold)*(np.where(phase>.88,line+stride,line)-pos[:,1])
  if stride>1.24:
   # Longer strides need room to decelerate before the next heel
   # strike. Filter only fore-aft swing, retaining flat support.
   from scipy.ndimage import gaussian_filter1d
   y=pos[:,1]
   free=ease((phase-.425)/.07)*(1-ease((phase-.98)/.08))
   free+=1-ease((phase+.02)/.08)
   y+=free*(gaussian_filter1d(y,3.5,mode='wrap')-y)
  heel=.095*np.cos(pitch)+.068*np.sin(pitch)
  ball=.095*np.cos(pitch)-.143*np.sin(pitch)
  floor=np.maximum(heel,ball)
  swingHeight=period(a[side+'Foot'])[:,2]*.052
  swingHeight-=np.percentile(swingHeight,5)
  pos[:,2]=np.maximum(floor,.095+(1-support)*swingHeight*.77)
  # Prevent artificial stretching at heel strike.
  horizontal=pos[:,:2]-hip[:,:2]-root[:,:2]
  cap=pos[:,2]-hip[:,2]+np.sqrt(.776**2-(horizontal**2).sum(1))
  root[:,2]=np.minimum(root[:,2],cap)
  legs.append((suffix,side,hip,pos,foot))
 # Spread reach corrections over the double-support interval without
 # exceeding either leg's reach. Avoid a one-frame dip at heel strike.
 height=root[:,2].copy()
 softened=np.min([np.roll(height,j)+.00022*j*j for j in range(-20,21)],axis=0)
 # Stay within the tighter leg reach at every sample without making
 # a new corner in the vertical trajectory by clipping each frame.
 filtered=smooth_cycle(softened)
 root[:,2]=filtered-max(0,(filtered-height).max())
 dest[:,names.index('pelvis'),:3]=root
 for suffix,side,hip,pos,foot in legs:
  reach=pos-hip-root
  dist=np.linalg.norm(reach,axis=1,keepdims=True)
  assert dist.max()<=.776001
  d=unit(reach)
  pole=unit(rel(side+'Leg',side+'UpLeg'))
  pole[:,1]+=.34
  bend=unit(pole-(pole*d).sum(1,keepdims=True)*d)
  upper=(dist**2+.409**2-.369**2)/(2*dist)
  knee=d*upper+bend*np.sqrt(np.maximum(0,.409**2-upper**2))
  thigh=swing(offset('calf'+suffix),knee)
  calf=swing(offset('foot'+suffix),reach-knee)
  put('thigh'+suffix,thigh,pelvis)
  put('calf'+suffix,calf,thigh)
  put('foot'+suffix,foot,calf)
  put('ball'+suffix,axis('X',np.maximum(0,-foot.as_euler('ZYX')[:,2]-.09)*.78))
 assert np.all(np.isfinite(dest))
 return dest.astype('<f4')
if __name__=='__main__':
 sys.stdout.buffer.write(bake(sys.argv[1],json.load(sys.stdin)).tobytes())
