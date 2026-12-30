"""Fit the author's three civilian clothing parts to the 11/14 city bind."""
import base64, json, sys
from pathlib import Path
import numpy as np
def enc(a):return base64.b64encode(a.tobytes()).decode('ascii')
def ease(t):
 t=t.clip(0,1)
 return t*t*(3-2*t)

def garment(part,names,i):
 raw=np.array(part['vertices'])
 x,y,z,nx,ny,nz=raw[:,:6].T.copy()
 bones=raw[:,8:12].astype(int)
 w=raw[:,12:].copy()
 span=abs(x)
 side=np.sign(x)
 # Positive Y faces forward. Fit the shoulders and rotate sleeves down
 # from their source diagonal without pulling the waist into the arms.
 u,v,h=x*.903,y*.947+.014,z*.898+.005
 cloth=np.zeros((len(x),len(names)))
 def add(name,f):cloth[:,names.index(name)]+=f
 def src(*ids):return (w*np.isin(bones,ids)).sum(1)
 r=np.zeros_like(x)
 if i==0:
  r=ease((span-.147)/.113)*ease((z-.886)/.22)
  r=np.maximum(r,ease((span-.233)/.085))
  reach=(span-.18)*.778+(1.483-z)*.629
  t=ease((reach-.205)/.155)
  angle=.663+.209*t
  si,co=np.sin(angle),np.cos(angle)
  dx,dz=span-.405,z-1.27
  arm=.242+.974*(co*dx+si*dz)
  limit=.143+.043*ease((1.265-z)/.21)
  arm=limit+np.logaddexp(0,(arm-limit)*40)/40
  height=1.062+.98*(co*dz-si*dx)
  u+=(arm*side-u)*r
  h+=(height-h)*r
  v+=r*(.019+.023*t)
  # Give the back of the collar clearance through the full neck sweep.
  v-=.024*ease((z-1.40)/.11)*ease((.012-y)/.058)*ease((.18-span)/.065)
  h+=.009*ease((z-1.44)/.095)*ease((.016-y)/.048)
  nx,nz=nx+r*((co-1)*nx+side*si*nz),nz+r*((co-1)*nz-side*si*nx)
  for sign,s in ((-1,'_l'),(1,'_r')):
   mask=(side==sign)*r
   add('lowerarm'+s,mask*t)
   add('upperarm'+s,mask*(1-t))
  # A single draw can contain chest, collar and the upper shoulder seam.
  collar=ease((z-1.475)/.12)*ease((.134-span)/.049)
  add('neck_01',collar*.58)
  for k,name in [(0,'pelvis'),(9,'spine_01'),(10,'spine_02'),(11,'spine_03'),(12,'neck_01'),(13,'neck_01')]:
   add(name,(1-r)*src(k)/255)
  add('spine_03',(1-r)*ease((z-1.16)/.13)*.43)
  add('pelvis',(1-r)*ease((1.115-z)/.11)*.54)
 elif i==1:
  # Retain the original crossover weights above the crotch.
  for k,name in [(0,'pelvis'),(1,'thigh_l'),(2,'calf_l'),(5,'thigh_r'),(6,'calf_r'),(9,'spine_01'),(10,'spine_02')]:
   add(name,src(k)/255)
  h-=.045*ease((.68-z)/.30)
 else:
  u*=1-.18*ease((span-.175)/.115)
  add('pelvis',np.ones_like(x))
  add('spine_01',src(9)/255*.6)
 assert np.min(cloth.sum(1))>0
 cloth/=cloth.sum(1)[:,None]
 order=np.argsort(-cloth,axis=1)[:,:8]
 weights=np.take_along_axis(cloth,order,axis=1)
 assert np.min(weights.sum(1))>.9999
 norm=np.stack((nx,ny,nz),axis=1)
 norm/=np.maximum(.0001,np.linalg.norm(norm,axis=1,keepdims=True))
 vtx=np.column_stack((u,v,h,norm,raw[:,6:8],np.zeros((len(x),4))))
 assert np.isfinite(vtx).all() and max(part['indices'])<len(x)<65536
 return dict(v=enc(vtx.astype('<f4')),i=enc(np.array(part['indices'],'<u2')),part=i+9,count=len(x),
             joints=enc(order.astype('B')),weights=enc(weights.astype('<f4')))
if __name__=='__main__':
 names=json.load(sys.stdin)
 parts=json.loads(Path(sys.argv[1]).read_bytes())
 print(json.dumps([garment(p,names,i) for i,p in enumerate(parts)]))
