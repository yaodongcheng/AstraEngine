"""Bake 11/14 grip fits in the original skin. All fitting distances are mm."""
import base64, gzip, json, sys
import numpy as np

data=json.load(sys.stdin.buffer)
mesh,names,poses=data['mesh'],data['names'],data['poses']
def field(k,dtype):
 return np.frombuffer(gzip.decompress(base64.b64decode(mesh[k])),dtype)
v=field('v','<f4').reshape(-1,12)
j=field('j','u1').reshape(len(v),-1)
w=field('w','<f4').reshape(j.shape)
tri=field('i','<u2').reshape(-1,3)
digits=('thumb','index','middle','ring','pinky')
def influence(side,parts):
 ids=[i for i,k in enumerate(names) if k.endswith('_'+side) and k.split('_')[0] in parts]
 return (w*np.isin(j,ids)).sum(1)[:,None]

def surface(x):
 a,b,c=x[tri].transpose(1,0,2)
 normal=np.cross(b-a,c-a)
 sums=np.zeros_like(x)
 for col in tri.T:np.add.at(sums,col,normal)
 return sums/np.maximum(1.e-14,np.linalg.norm(sums,axis=1,keepdims=True))

def fit(label):
 M=np.array(poses[label]).reshape(-1,4,4).transpose(0,2,1)
 M[:,:3,3]*=1000
 T=(M[j]*w[:,:,None,None]).sum(1)
 world=(T[:,:3,:3]@(v[:,:3,None]*1000))[:,:,0]+T[:,:3,3]
 shift=np.zeros_like(world)
 for sign,side in ((-1,'l'),(1,'r')):
  palm=influence(side,(*digits,'hand','lowerarm'))
  fade=np.clip((.955-v[:,2:3])/.13,0,1)
  arm=palm*fade**2*(3-2*fade)
  finger={k:influence(side,(k,)) for k in digits}
  A=M[names.index('hand_'+side)]
  if label=='诵念':
   shift+=(finger['thumb']*[sign*.58,-.35,-1.72]+finger['index']*[-sign*.12,-.1,-.8])@A[:3,:3].T
  elif label=='称米':
   shift+=rice_grip(sign,side,A,world,finger)
  elif label=='锻打' and side=='l':
   shift+=arm*(A[:3,:3]@[-21,5,0])
  elif label=='记账':
   if side=='r':
    shift+=(finger['index']*[-3.1,5.7,-3.84]+finger['thumb']*[-2.6,-2,1.35]+
            finger['middle']*[1.3,2.04,-1.39])@M[names.index('ik_hand_r'),:3,:3].T
  else:
   if side=='l' and label not in ('扫地','锄地'):continue
   # Locate the shaft in wrist space. Settle each digit against the shaft
   # as a unit, blending through its skin weights to preserve the nail.
   x,y,z,r={
    '扫地':(264,0,739,13),'锄地':(264,0,739,13),
    '提桶':(243,0,730,12),'取水':(243,0,730,12),'泼水':(243,0,730,12),
    '挑担':(244,0,731,15),'撑伞':(236.5,-10,722,12),'研药':(264,0,739,20),
    '锻打':(232,0,728,15)
   }[label]
   delta=arm*[(x-232)*sign,y,z-728]
   local=(world-A[:3,3])@A[:3,:3]
   radial=local-[sign*232,0,728]
   radial[:,1]=0
   dist=np.linalg.norm(radial,axis=1)
   for weight in finger.values():
    k=np.argmin(np.where(weight[:,0]>.8,dist,np.inf))
    delta+=weight*radial[k]*np.clip((r+.35)/dist[k]-1,-.3,1.3)
   if label=='撑伞':
    delta+=finger['thumb']*[0,9,0]
   if label=='锻打':
    # Wrap the distal phalanges toward the underside of the shaft.
    curl=sum(finger[k] for k in ('index','middle','ring','pinky'))
    q=local-[232,55,728]
    a=np.arctan2(-q[:,2],q[:,0])
    a=np.where(a<-.9,a+2*np.pi,a)
    t=np.clip((a-.8)/1.85,0,1)*curl[:,0]
    extra=(.57*finger['index']+.52*finger['middle']+.43*finger['ring']+.12*finger['pinky'])[:,0]
    # Reduce the radius along each digit, retaining the thickness of
    # each phalanx instead of projecting its whole section onto a tube.
    radius=dist.copy()
    for digit,correction in {
      'index':[0,0,-3,-9,-12], 'middle':[1,2,-2,-7,-12],
      'ring':[2,3,0,-3,-8], 'pinky':[3,6,9,7,3]
    }.items():
     radius+=finger[digit][:,0]*np.interp(a,[0,1,1.6,2.25,2.8],correction)
    radius+=finger['thumb'][:,0]*np.interp(a,[3.5,3.9,4.6,5.1],[6,5,3,0])
    a+=extra*t
    # Smoothly settle each digit on the wood, keeping the palm heel
    # and the wrist seam in their own unrotated bind space.
    blend=np.clip((.811-v[:,2:3])/.072,0,1)
    strength=palm*blend**2*(3-2*blend)
    radius=np.logaddexp(16.15,radius)
    q[:,0]=radius*np.cos(a)
    q[:,2]=-radius*np.sin(a)
    q[:,1]+=(finger['middle']-finger['ring'])[:,0]*1.15
    q+=influence(side,('thumb',))*np.clip((-q[:,0:1]-10)/14,0,1)*[-4,1,5]
    delta=strength*(center+q@tilt-local)
    seam=np.clip(1-abs(v[:,2:3]-.816)/.053,0,1)
    delta+=palm*seam**2*(3-2*seam)*[6,6,0]
    cuff=np.clip(1-abs(v[:,2:3]-.859)/.058,0,1)
    delta+=palm*cuff**2*(3-2*cuff)*[11,6,0]
   if label=='挑担':
    # Slope of the curved carrying pole at the right hand.
    delta+=arm*(local[:,1:2]-57)*[-.10,0,-.105]
   shift+=delta@A[:3,:3].T
 # Pull the correction back through the actual skin, not a single joint.
 ok=np.linalg.norm(shift,axis=1)>1e-6
 result=v.copy()
 result[ok,:3]+=np.linalg.solve(T[ok,:3,:3],shift[ok,:,None])[:,:,0]*.001
 # Rotate authored shading normals by the change in the local surface.
 a,b=surface(v[:,:3].astype(float))[ok],surface(result[:,:3].astype(float))[ok]
 axis=np.cross(a,b)
 normal=v[ok,3:6]
 u=np.cross(axis,normal)
 result[ok,3:6]=normal+u+np.cross(axis,u)/np.maximum(1.e-6,1+(a*b).sum(1,keepdims=True))
 return base64.b64encode(gzip.compress(result.tobytes(),compresslevel=4,mtime=0)).decode()

# The same transform defines the centreline for the skin and the tool.
def unit(x):return x/np.linalg.norm(x)
def frame(yaw,pitch,roll=0):
 y,p,r=np.deg2rad([yaw,pitch,roll])
 side=np.array([np.cos(y),-np.sin(y),0])
 shaft=np.array([np.sin(y)*np.cos(p),np.cos(y)*np.cos(p),np.sin(p)])
 side=side*np.cos(r)+np.cross(shaft,side)*np.sin(r)
 return np.column_stack((side,shaft,np.cross(side,shaft)))

def align(a,b):
 a,b=unit(a),unit(b)
 x,y,z=np.cross(a,b)
 K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]])
 return np.eye(3)+K+K@K/(1+a@b)

def quat(R):
 # Largest eigenvector of the symmetric quaternion matrix, xyzw.
 A=np.zeros((4,4))
 A[:3,:3]=R+R.T-np.eye(3)*np.trace(R)
 A[3,:3]=R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]
 A[:3,3]=A[3,:3]
 A[3,3]=np.trace(R)
 q=np.linalg.eigh(A)[1][:,-1]
 return q if q[3]>=0 else -q

center=np.array([236.,55.,733.])
tilt=frame(0,20)
socket=center+260*tilt[1]

# Box space is in mm, with Y up, the origin on the bottom and the
# near wall at negative Z. Mirror the grip, not the joint handedness.
def rice_anchor(sign):
 side=np.diag([sign,1,1])
 a=np.deg2rad(16)
 c,s=np.cos(a),np.sin(a)
 return np.array([82*sign,-25,98]),side@np.array([[0.,c,s],[-1,0,0],[0,-s,c]])@side

def rice_grip(sign,side,A,world,finger):
 wrist,R=rice_anchor(sign)
 rest=np.array(data['restJoints'][names.index('hand_'+side)])*1000
 local=v[:,:3]*1000-rest
 local[:,1]+=(finger['middle']-finger['ring'])[:,0]*1.3
 local[:,1]+=finger['index'][:,0]*.7-finger['pinky'][:,0]*1.3
 # Start with open fingers. Straighten the distal joints and set the
 # weight-bearing pads against the underside rather than the rim.
 pts=wrist+local@R.T
 reach=-local[:,2]
 thumb=finger['thumb'][:,0]
 face=pts[:,0]*sign
 nonthumb=sum(finger[k][:,0] for k in digits if k!='thumb')
 pts[:,1]-=nonthumb*np.interp(reach,[80,110,130,150,168],[0,0,5,18,25])
 for digit in ('index','middle','ring','pinky'):
  weight=finger[digit][:,0]
  inside=(abs(face)<66)&(abs(pts[:,2])<66)&(weight>.85)
  if inside.any():
   pts[:,1]-=weight*(pts[inside,1].max()+.02)
 # Open the web between index and thumb; retain a thumb pad against
 # the outside face of the wall. Preserve the nail and UV islands.
 pts[:,1]+=thumb*np.clip((reach-12)/55,0,1)*9
 face-=thumb*np.interp(reach,[10,40,65,90],[0,20,32,34])
 face=np.where(thumb>.01,68.02+np.logaddexp(0,face-68.02),face)
 pts[:,0]=sign*face
 support=(abs(face)<78)&(abs(pts[:,2])<76)&(thumb<.01)
 pts[support,1]=np.minimum(pts[support,1],-.02)
 localTarget=(pts-wrist)@R+rest
 weight=influence(side,(*digits,'hand'))
 # Centre the skin at the joint and taper the correction inside the cuff.
 seam=np.clip(1-abs(v[:,2:3]-.816)/.05,0,1)
 cuff=np.clip(1-abs(v[:,2:3]-.859)/.06,0,1)
 delta=seam**2*(3-2*seam)*[sign*6,8,0]+cuff**2*(3-2*cuff)*[sign*14,7,0]
 return weight*((localTarget@A[:3,:3].T+A[:3,3])-world)+influence(side,('hand','lowerarm'))*(delta@A[:3,:3].T)

def rice_fit():
 # Both wrists and the rigid measure follow the same recorded trajectory.
 # Keep the actual lengths and project each elbow onto its bend circle.
 rest=np.array(data['restJoints'])*1000
 poses=np.asarray(data['rice']).reshape(-1,2,4,4,4).transpose(0,1,2,4,3).copy()
 poses[..., :3,3]*=1000
 keys=[]
 for frame in poses:
  anchor=frame[1,3]
  for src,sign,side in zip(frame,(-1,1),('l','r')):
   s,e,w=[rest[names.index(k+'_'+side)] for k in ('upperarm','lowerarm','hand')]
   offset,R=rice_anchor(sign)
   shoulder=src[1,:3,:3]@s+src[1,:3,3]
   old=src[2,:3,:3]@e+src[2,:3,3]
   target=anchor[:3,:3]@([220,101,729]+offset)+anchor[:3,3]
   hand=anchor[:3,:3]@R
   d=target-shoulder
   axis=unit(d)
   pole=old-shoulder
   length=np.linalg.norm(e-s)
   along=(length**2-np.linalg.norm(w-e)**2+d@d)/(2*np.linalg.norm(d))
   elbow=shoulder+axis*along+unit(pole-axis*(axis@pole))*np.sqrt(length**2-along**2)
   up=align(src[1,:3,:3]@(e-s),elbow-shoulder)@src[1,:3,:3]
   fore=align(hand@(w-e),target-elbow)@hand
   keys.extend([quat(src[0,:3,:3].T@up),quat(up.T@fore),quat(fore.T@hand)])
 tool=np.frombuffer(gzip.decompress(base64.b64decode(data['masu'])),'<f4').reshape(-1,12).copy()
 bottom=(tool[:24,:3].min(0)+tool[:24,:3].max(0))/2
 bottom[1]=tool[:24,1].min()
 offset,R=rice_anchor(1)
 tool[:,:3]=((tool[:,:3]*1000-bottom*1000-offset)@R+rest[names.index('hand_r')])*.001
 tool[:,3:6]=tool[:,3:6]@R
 return dict(masu=base64.b64encode(gzip.compress(tool.tobytes(),mtime=0)).decode(),
             rice=np.asarray(keys).ravel().tolist())

def hammer_fit():
 # Remap the recorded wrist path and pitch in grip space. No timing
 # function or extra keys. Both impacts use the source hammer head target.
 rest=np.array(data['restJoints'])*1000
 s,e,w=[rest[names.index(k+'_r')] for k in ('upperarm','lowerarm','hand')]
 upper,lower=e-s,w-e
 frames=np.asarray(data['strike']).reshape(-1,4,4,4).transpose(0,1,3,2).copy()
 frames[:,:,:3,3]*=1000
 def points(j,p):return frames[:,j,:3,:3]@p+frames[:,j,:3,3]
 shoulders,wrists=points(1,s),points(3,w)
 heads=points(3,[264,110,528])
 hit=heads[:,2].argmin()
 angles=np.degrees(np.unwrap(np.arctan2(frames[:,3,2,1],frames[:,3,1,1])))
 contact=frame(-9,-4,51)@tilt
 offset=heads[hit]-contact@(socket-w)-wrists[hit]
 arm=[]
 for i,(source,shoulder,wrist) in enumerate(zip(frames,shoulders,wrists)):
  reach=(wrist[2]-wrists[hit,2])/np.ptp(wrists[:,2])
  target=wrist+offset+reach*np.array([39.,90.,10.])
  hand=frame(-9,-4+(angles[i]-angles[hit])*2.02,51-13*reach)@tilt
  # Keep both segment lengths. The elbow stays on the outer side of
  # the body so the palm faces inwards, including at maximum lift.
  axis=unit(target-shoulder)
  pole=np.array([1,0,.10-.95*reach])
  distance=np.linalg.norm(target-shoulder)
  along=(upper@upper-lower@lower+distance**2)/(2*distance)
  elbow=shoulder+along*axis+np.sqrt(upper@upper-along**2)*unit(pole-axis*(pole@axis))
  u=source[1,:3,:3]
  up=align(u@upper,elbow-shoulder)@u
  fore=align(hand@lower,target-elbow)@hand
  arm.extend([quat(source[0,:3,:3].T@up),quat(up.T@fore),quat(fore.T@hand)])
 # Transform rigid tool vertices into the same hand space. The flat
 # striking face is horizontal at the original low point.
 tool=np.frombuffer(gzip.decompress(base64.b64decode(data['hammer'])),'<f4').reshape(-1,12).copy()
 wood=tool[:,11]==33
 old=unit(np.array([0,139,-225]))
 oldBasis=np.column_stack(([1,0,0],old,np.cross([1,0,0],old)))
 local=(tool[wood,:3]*1000-[264,-26,739])@oldBasis
 local[:,1]=np.where(local[:,1]>100,260,-64)
 tool[wood,:3]=(center+local@tilt)*.001
 tool[wood,3:6]=tool[wood,3:6]@oldBasis@tilt
 iron=contact.T@frame(-9,0)
 tool[~wood,:3]=(socket+(tool[~wood,:3]*1000-[264,110,528])@iron.T)*.001
 tool[~wood,3:6]=tool[~wood,3:6]@iron.T
 return dict(hammer=base64.b64encode(gzip.compress(tool.tobytes(),mtime=0)).decode(),
             strike=np.asarray(arm).ravel().tolist())

print(json.dumps(dict(**hammer_fit(),**rice_fit(),grips={k:fit(k) for k in '诵念 称米 锻打 记账 扫地 锄地 提桶 取水 泼水 挑担 撑伞 研药'.split()})))
