import numpy as np,base64
from scipy.spatial.transform import Rotation as R
import json,sys,re
from pathlib import Path
rev=sys.argv[1]
assert re.fullmatch('r[0-9]+[a-z]?',rev)
root=Path(__file__).resolve().parents[2]
C=root/'ResourceLibrary/characters/studies/kyoto-cast-local'
import subprocess
rig=json.loads(subprocess.check_output(['node','-e',"const r=require('./tools/kyoto-living/rig-order.js').cityRigOrder(require('./tools/kyoto-actor/humanoid.js').humanoid()).human;console.log(JSON.stringify({names:r.names,p:Array.from(r.parents),origin:r.names.map((_,i)=>Array.from(r.bind.slice(16*i+12,16*i+15),x=>-x))}))"],cwd=root))
payload=json.loads((C/rev/'京之町.html').read_bytes().split(b'const people=await actorRenderer(')[1].split(b',anim)')[0])
data=payload['walk']
m=np.frombuffer(base64.b64decode(data['data']),'<f4').reshape(-1,68,7)
q={};p={}
for i,name in enumerate(rig['names']):
 par=rig['names'][rig['p'][i]]
 r=R.from_quat(m[:,i,3:])
 q[name]=q[par]*r if i else r
 p[name]=q[par].apply(m[:,i,:3])+p[par] if i else m[:,i,:3]
def diff(a):return np.roll(a,-1,axis=0)-a
if data.get('clip'):
 assert data['clip']=='行走' and data['strides']==2
 assert len(m)==data['frames']==252 and data['stride']==1.235
 assert np.isclose(len(m)/data['hz'],2*1.235/1.18)
elif data.get('cadenceOnly'):
 assert data['name']=='CMU Graphics Lab 02_02'
 assert len(m)==data['frames']==142 and data['stride']==1.21*71/60
 assert data['hz']==120 and data['cadenceOnly']['frames']==71
else:
 assert len(m)==133 and data['stride']==1.24
for k in ['pelvis','head','foot_l','foot_r','hand_l','hand_r']:
 speed=np.linalg.norm(diff(p[k]),axis=1)*data['hz']
 print(k,'peak',round(speed.max(),3),'loop seam',round(speed[-1],3),'m/s')
 assert speed.max()<(.8 if k in ('pelvis','head') else 4.6)
 assert speed[-1]<1.8
for i,s in enumerate('rl'):
 foot=p['foot_'+s]
 phase=(np.arange(len(foot))*data.get('strides',1)/len(foot)-.5*i)%1
 plant=(phase>=.12)&(phase<.40)
 drift=np.ptp(foot[plant,:2]+phase[plant,None]*[0,data['stride']],axis=0)
 assert drift.max()<.0001 and np.allclose(foot[plant,2],.095,atol=.0001)
 print('flat ground midstance ankle drift',s,drift*1000,'mm')
# Evaluate the same 52 Shokuho shoulder vertices as the renderer using
# the L0 bind and baked cycle. Keep gross motion and jitter separate.
if payload.get('outfit'):
 import gzip
 cloth=next(row for row in payload['meshes'] if row['part']==9)
 def unpack(k,d):
  return np.frombuffer(gzip.decompress(base64.b64decode(cloth[k])),d).reshape(cloth['count'],-1)
 vertices=unpack('v','<f4')[:,:3]
 mask=(abs(vertices[:,0])>.13)&(vertices[:,2]>1.318)
 x=vertices[mask]
 assert len(x)==52
 j,w=unpack('j','u1')[mask],unpack('w','<f4')[mask]
 y=np.zeros((len(m),len(x),3))
 bind=np.array(rig['origin'])
 for i in np.unique(j):
  name=rig['names'][i]
  weights=(w*(j==i)).sum(1)
  posed=np.einsum('tij,pj->tpi',q[name].as_matrix(),x-bind[i])+p[name][:,None]
  y+=posed*weights[None,:,None]
 def rms(values):
  freq=np.fft.rfftfreq(len(values),d=1/data['hz'])
  spectrum=np.fft.rfft(values,axis=0)/len(values)
  return np.sqrt(2*np.sum(abs(spectrum[freq>6])**2,axis=(0,2))).mean()*1000
 relative=np.einsum('tji,tpj->tpi',q['spine_03'].as_matrix(),y-p['spine_03'][:,None])
 tilt=np.ptp(p['upperarm_l'][:,2]-p['upperarm_r'][:,2])*1000
 peak=np.linalg.norm(diff(diff(y)),axis=2).max()*1000
 print('Shoulder mean RMS >6 Hz, mm',rms(y),'relative to chest',rms(relative))
 print('Peak second difference, mm',peak,'shoulder height difference range, mm',tilt)
 if '--stable-shoulders' in sys.argv:
  assert rms(y)<.10 and peak<.6 and 24<tilt<40
