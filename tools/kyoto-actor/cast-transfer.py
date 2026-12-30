"""Local 11/14 A-pose transfer to the shared city rest. No game directory lookup."""
import base64, json, struct, sys
from pathlib import Path as P
import numpy as np
sys.path.insert(0,str(P(__file__).resolve().parents[1]))
from jaw_binding import jaw_mask

def enc(a):
 return base64.b64encode(a.tobytes()).decode('ascii')

rig=json.load(sys.stdin)
bones=rig['names']
rest=dict(zip(bones,np.array(rig['restJoints'])))
p=P(sys.argv[1])
d=p.read_bytes()
b=json.loads(d[20:20+struct.unpack_from('<I',d,12)[0]])
o=28+struct.unpack_from('<I',d,12)[0]
def get(i):
 a=b['accessors'][i];v=b['bufferViews'][a['bufferView']]
 assert 'byteStride' not in v and 'sparse' not in a
 u={5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']];w={'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1,'MAT4':16}[a['type']]
 return np.frombuffer(d,u,count=w*a['count'],offset=o+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,w)
skin=b['skins'][0];js=skin['joints'];names=[int(b['nodes'][i]['name'].split('_')[1]) for i in js]
parents={i:j for j,n in enumerate(b['nodes']) for i in n.get('children',[])}
ps=[int(b['nodes'][parents[i]]['name'].split('_')[1]) if parents.get(i) in js else -1 for i in js]
inv=get(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
loc=np.linalg.inv(inv)[:,:3,3]
def vals(m):
 pr=m['primitives'][0];at=pr['attributes']
 A=lambda k:np.hstack([get(at[x]) for x in at if x.startswith(k)])
 return get(at['POSITION']),A('JOINTS'),A('WEIGHTS')

parent=dict(zip(names,ps))
# The city rig collapses the face to head. Preserve the complete jaw
# subtree separately, including the lower lip, chin, teeth and tongue.
jaw_palette=np.asarray(jaw_mask(parent,416,names,root=-1))
_,jy,jz=loc[names.index(416)].astype(float)
jaw_pivot=[.925*jz+.014,.925*jy-.0475]
body={0:'root',1:'root',2:'pelvis',9:'spine_01',10:'spine_03',11:'neck_01',12:'head'}
for k,v in [(3,'thigh'),(5,'calf'),(7,'foot'),(13,'clavicle'),(15,'upperarm'),(17,'lowerarm'),(19,'hand'),(23,'ball')]:
 body[k]=v+'_l'
 body[k+1]=v+'_r'
for digit,chain in zip(('thumb','index','middle','ring','pinky'),((100,108,118),(102,110,120),(104,112,122),(114,124,128),(116,126,130))):
 for i,k in enumerate(chain):
  for h in (0,1): body[k+h]=digit+'_0'+str(i+1)+'_'+'lr'[h]
body.update({106:'hand_l',107:'hand_r'})
def joint(k):
 if 320<=k<=444:return 'head'
 while k not in body:k=parent[k]
 return body[k]

def ramp(x):
 t=x.clip(0,1)
 return t*t*(3-2*t)

def fit_hands(pos,normals,ids,w,verts,n):
 # Transform each phalanx in the source rest, blending at the original
 # joint weights. Work on a reflected right hand for symmetric rolls.
 chains=[(100,108,118),(102,110,120),(104,112,122),(114,124,128),(116,126,130)]
 for h,side in enumerate((-1,1)):
  def src(k):
   x,y,z=loc[names.index(k+h)]
   return np.array([-side*x,z,y])
  def dst(k):return rest[body[k+h]]*[side,1,1]
  def basis(axis):
   a=axis/np.linalg.norm(axis)
   b=np.cross(a,[0,1,0]);b/=np.linalg.norm(b)
   return np.column_stack((a,b,np.cross(a,b)))
  mask=(w*np.isin(ids,[k+h for k in (19,106,*sum(chains,()))])).sum(1)
  cuff=(w*(ids==17+h)).sum(1)*np.clip((.925-verts[:,2])/.106,0,1)
  mask+=cuff
  ok=mask>0
  srcpos=pos[ok]*[side,1,1]
  srcnorm=normals[ok]*[side,1,1]
  points=np.zeros_like(srcpos)
  ns=np.zeros_like(srcnorm)
  def segment(k,anchor,to,scale,radial,origin=None,target=None):
   a=src(anchor);b=dst(anchor) if target is None else target
   i=origin if origin is not None else src(to)-a
   o=dst(to)-b if scale is None else scale
   A,B=basis(i),basis(o)
   gains=np.array([np.linalg.norm(o)/np.linalg.norm(i),*radial])
   f=(w[ok]*(ids[ok]==k+h)).sum(1)[:,None]
   if k==19:f+=cuff[ok,None]
   points[:]+=f*((srcpos-a)@A@np.diag(gains)@B.T+b)
   ns[:]+=f*(srcnorm@A@np.diag(1/gains)@B.T)
  for k in (19,106):segment(k,19,104,None,(.84,.80))
  # Distal segments have no terminal node. Use the fingertip extent of
  # each mesh, retaining the nail surface rather than extending the middle axis.
  for k,(a,b,c) in enumerate(chains):
   segment(a,a,b,None,(.82,.80))
   segment(b,b,c,None,(.80,.79))
   direction=src(c)-src(b)
   direction*=([.033,.025,.027,.025,.021][k]/np.linalg.norm(direction))
   tip=np.array([-.024,-.004,-.023] if not k else [-.018,.001,-.012])
   segment(c,c,None,tip,(.78,.78),direction)
  alpha=mask[ok,None]
  verts[ok]=verts[ok]*(1-alpha)+points*[side,1,1]
  # The source pads are wider than the city joint spacing at the
  # middle/ring web. Separate the proximal surfaces, fading at the PIP.
  spread=np.array([1.05,.85,-1.15,-.75])*.001
  for digit,offset in zip((102,104,114,116),spread):
   verts[ok,1]+=(w[ok]*(ids[ok]==digit+h)).sum(1)*offset
  n[ok]=n[ok]*(1-alpha)+ns*[side,1,1]
 n/=np.maximum(.00001,np.linalg.norm(n,axis=1,keepdims=True))

def transfer(m):
 pr=m['primitives'][0]
 ix,index=np.unique(get(pr['indices']).ravel(),return_inverse=True)
 assert ix.size<65536
 attr=pr['attributes']
 a,J,W=vals(m)
 ids=np.array(names)[J[ix]]
 w=W[ix].astype(float)
 w/=w.sum(1)[:,None]
 weight=np.zeros((len(ix),len(bones)))
 for k in np.unique(ids[w>0]):
  weight[:,bones.index(joint(k))]+=(w*(ids==k)).sum(1)
 assert np.allclose(weight.sum(1),1)
 # The head, mouth, eyelids, eyes and hair share one similarity transform.
 x,y,z=a[ix].T
 X,Y,Z=-x,z,y
 nx,nz,ny=get(attr['NORMAL'])[ix].T
 nx=-nx
 blend=ramp((Z-1.445)/.125)
 scale=.906+.019*blend
 u,v,h=scale*X,scale*Y+.014,.895*Z+.002+.03*blend*(Z-1.65)
 foot=ramp((.48-Z)/.28)
 u+=.017*np.sign(X)*foot
 # Lower the sleeves and arms together. Ease inward folds at the hips.
 span=np.abs(X)
 reach=(span-.192+1.476-Z)*.7071
 t=ramp((reach-.202)/.14)
 turn=.598+.252*t
 co,si=np.cos(turn),np.sin(turn)
 side=np.sign(X)
 dx,dz=span-.387,Z-1.281
 arm=.236+.026*t+.994*(co*dx+si*dz)
 high=1.079+.994*(co*dz-si*dx)
 if pr['material']==4:
  under=ramp((1.63-span-Z)/.19)
  arm+=under*.064
  limit=.151+.036*ramp((1.2-high)/.21)
  arm=limit+np.logaddexp(0,(arm-limit)*35)/35
  high-=under*.025
 r=ramp((span-.135)/.137) if pr['material']==4 else ((pr['material']==3)&(span>.19)&(Z>.68)).astype(float)
 u+=(arm*side-u)*r
 h+=(high-h)*r
 v+=r*(.017+.037*t)
 nx,nz=nx+r*((co-1)*nx+side*si*nz),nz+r*((co-1)*nz-side*si*nx)
 if pr['material']==3:
  assert np.max(abs(v[Z<.6]-(Y[Z<.6]*.906+.014)))<1e-5
 n=np.stack((nx,ny,nz),axis=1)
 n/=np.maximum(.00001,np.linalg.norm(n,axis=1,keepdims=True))
 if '--shokuho' in sys.argv:
  # Keep the face untouched. Tuck the hidden shoulder patch, inner
  # forearms and calves inside the smaller openings of the Shokuho set.
  if pr['material']==1:
   seam=ramp((1.57-Z)/.055)
   back=ramp((.065-v)/.085)*seam
   v+=back*.045
   h-=back*.047+seam*ramp((abs(u)-.054)/.063)*.035
   u*=1-.41*seam
  if pr['material']==3:
   inside=ramp((h-.86)/.073)
   u+=(side*.257-u)*inside*.26
   v+=(.048-v)*inside*.29
   cuff=ramp((h-.20)/.103)*(h<.62)
   u+=(side*.126-u)*cuff*.38
   v+=(.001-v)*cuff*.59
   v+=.011*cuff
 xyz=np.column_stack((u,v,h))
 if pr['material']==3:
  normal=get(attr['NORMAL'])[ix][:,[0,2,1]]*[-1,1,1]
  fit_hands(np.column_stack((X,Y,Z)),normal,ids,w,xyz,n)
 def coeff(start,end):
  return (w*((ids>=start)&(ids<=end))).sum(1)
 lid=-.0076*coeff(336,351)+.0016*coeff(352,361)
 jaw=(w*jaw_palette[J[ix]]).sum(1)
 smile=coeff(392,415)*ramp((np.abs(X)-.006)/.019)
 verts=np.column_stack((xyz,n,get(attr['TEXCOORD_0'])[ix],lid,jaw,smile,coeff(320,335)))
 order=np.argsort(-weight,axis=1)
 assert np.all(np.isfinite(verts)) and not np.any(np.take_along_axis(weight,order[:,8:],1))
 order=order[:,:8]
 return dict(v=enc(verts.astype('<f')),i=enc(index.astype('<H')),count=len(ix),part=pr['material'],
             joints=enc(order.astype('B')),weights=enc(np.take_along_axis(weight,order,1).astype('<f')))

assert len(b['meshes'])==9 and len(b['skins'])==1
print(json.dumps(dict(parts=[transfer(m) for m in b['meshes']],jawPivot=jaw_pivot)))
