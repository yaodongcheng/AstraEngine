"""Read back the offline artifact, independently of the transfer code."""
from pathlib import Path
from base64 import b64decode
from hashlib import sha256
from gzip import decompress
import json, struct, sys, re
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from jaw_binding import lip_gap

root=Path(__file__).resolve().parents[2]/'ResourceLibrary/characters/studies/kyoto-cast-local'
assert re.fullmatch(r'r[0-9]+[a-z]?',sys.argv[1])
folder=root/sys.argv[1]
report=json.loads((folder/'manifest.json').read_bytes())
html=(folder/'京之町.html').read_bytes()
assert sha256(html).hexdigest()==report['html']
for entry in json.loads((root/'inputs.json').read_bytes()):
 data=(root/'source'/entry['name']).read_bytes()
 assert len(data)==entry['bytes'] and sha256(data).hexdigest()==entry['sha256'].lower()
model=(root/'source/npc_11_14.glb').read_bytes()
assert sha256(model).hexdigest()==report['digest']
length=struct.unpack_from('<I',model,12)[0]
src=json.loads(model[20:20+length])
def block(i):
 v=src['bufferViews'][i]
 base=length+28+v.get('byteOffset',0)
 return model[base:base+v['byteLength']]
def accessor(i):
 a=src['accessors'][i]
 dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
 return np.frombuffer(block(a['bufferView']),dtype,offset=a.get('byteOffset',0),count=a['count']*{'VEC4':4,'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]).reshape(a['count'],-1)

tag=b'const people=await actorRenderer('
assert html.count(tag)==1 and b'face-01' not in html and b'function faceShapes' not in html
payload=json.loads(html.split(tag)[1].split(b',anim)')[0])
check_jaw=int(re.match(r'r(\d+)',sys.argv[1])[1])>=22
if check_jaw:
 pivot=np.array(payload['jawPivot'])
 assert np.allclose(pivot,[.00445,1.48558],atol=.00002)
 joints=np.array([int(src['nodes'][j]['name'].split('_')[1]) for j in src['skins'][0]['joints']])
sho=payload.get('outfit')
assert len(payload['meshes'])==(10 if sho else 9) and len(payload['maps'])==9
if 'walk' in payload:
 track=payload['walk']
 motion=b64decode(track['data'])
 assert sha256(motion).hexdigest()==report['track']['hash']
 assert {k:v for k,v in track.items() if k!='data'}==report['track']
 if track.get('clip'):
  assert track['clip']=='行走' and track['source']=='town-1.0.0/市井动作.glb'
  glb=root.parents[2]/'animation/jp-sengoku/packages'/track['source']
  assert sha256(glb.read_bytes()).hexdigest()==track['sourceHash']
  assert track['sourceFrames']==64 and track['frames']==252 and track['strides']==2
 else:
  assert track['frames']==(142 if track.get('cadenceOnly') else 133)
 samples=np.frombuffer(motion,'<f4').reshape(track['frames'],68,7)
 assert np.isfinite(samples).all() and np.allclose(np.linalg.norm(samples[:,:,3:],axis=2),1,atol=1e-5)
if 'library' in payload:
 bank=payload['library']
 assert 'walk' not in payload and b'function livingRig(' not in html
 assert bank['manifest']==report['library']
 folder=root.parents[2]/'animation/jp-sengoku/packages/town-1.0.0'
 assert sha256((folder/'市井动作.glb').read_bytes()).hexdigest()==report['library']['sourceHash']
 motion=decompress(b64decode(bank['data']))
 assert sha256(motion).hexdigest()==report['library']['hash']
 clips=report['library']['clips']
 assert [{k:v for k,v in clip.items() if k!='hash'} for clip in clips]==json.loads((folder/'动作表.json').read_bytes())['clips']
 pos=0
 for clip in clips:
  end=pos+clip['frames']*68*7*4
  assert sha256(motion[pos:end]).hexdigest()==clip['hash']
  pos=end
 assert pos==len(motion) and len(clips)==49
 samples=np.frombuffer(motion,'<f4').reshape(-1,68,7)
 assert np.isfinite(samples).all() and np.allclose(np.linalg.norm(samples[:,:,3:],axis=2),1,atol=1e-5)
 print('Verified clips and frames',len(clips),len(samples))
 if 'strike' in bank:
  assert 'hammerBind' not in payload
  frames=next(c['frames'] for c in clips if c['name']=='锻打')
  rotations=np.asarray(bank['strike']).reshape(frames,3,4)
  assert np.isfinite(rotations).all()
  assert np.allclose(np.linalg.norm(rotations,axis=2),1,atol=1.e-6)
  assert np.min(abs((rotations[1:]*rotations[:-1]).sum(2)))>.95
  hammer=next(p for p in payload['props'] if p['id']=='hammer')
  assert hammer['labels']==['锻打']
  tool=np.frombuffer(decompress(b64decode(hammer['v'])),'<f4').reshape(-1,12)
  wood=tool[tool[:,11]==33,:3].reshape(2,9,3)
  ends=wood[:,:8].mean(axis=1)
  assert np.allclose(np.linalg.norm(wood-ends[:,None,:],axis=2),.015,atol=1.e-6)
  assert np.isclose(np.linalg.norm(ends[1]-ends[0]),.324)
  assert np.allclose(tool[tool[:,11]==34,:3].mean(axis=0),ends[1],atol=1.e-6)
  print('Verified arm rotations and rigid hammer assembly',frames)
 if 'hammerBind' in payload:
  wrist=np.array([.275,.055,.808,1.])
  for key,flat in payload['hammerBind'].items():
   B=np.array(flat).reshape(4,4).T
   R=B[:3,:3]
   assert np.allclose(R.T@R,np.eye(3)) and np.isclose(np.linalg.det(R),1)
   assert np.allclose(B[3],[0,0,0,1])
   if key in ('hand','arm'):assert np.allclose(B@wrist,wrist,atol=1.e-6)
  hammer=next(p for p in payload['props'] if p['id']=='hammer')
  assert hammer['labels']==['锻打']
  tool=np.frombuffer(decompress(b64decode(hammer['v'])),'<f4').reshape(-1,12)
  iron=tool[tool[:,11]==34,:3]
  assert np.allclose(iron.min(0),[.2255,.064,.467])
  assert np.allclose(iron.max(0),[.3025,.156,.589])
  hand=np.array(payload['hammerBind']['hand']).reshape(4,4).T
  grip=(hand@[.232,.055,.728,1])[:3]
  shaft=tool[tool[:,11]==33,:3]-grip
  along=shaft@hand[:3,1]
  assert along.min()<-.06 and along.max()>.2
  radius=np.linalg.norm(shaft-np.outer(along,hand[:3,1]),axis=1)
  assert np.allclose(radius,.015,atol=1.e-6)
  print('Verified hammer pivot, grip axis and head bounds')
if sho:
  source=root/'sho_peasant_outfit_a'
  pieces=json.loads((source/'parts.json').read_bytes())
  assert payload['maps'][4] is None and payload['maps'][6] is None
  assert [m['part'] for m in payload['meshes']]==[0,1,2,3,5,7,8,9,10,11]
  for i,layer in enumerate(sho):
   assert [x['format'] for x in layer['maps']]==['DXT5' if i==0 else 'DXT1','BC5','DXT1']
   for ref,packed in zip(pieces[i]['maps'],layer['maps']):
    assert ref['guid']==packed['guid'] and b64decode(packed['bytes'])==(source/ref['file']).read_bytes()
total=points=over=0
for i,m in enumerate(payload['meshes']):
 i=m['part']
 if i>=9:
  row=pieces[i-9]
  assert np.array_equal(fieldArray:=np.frombuffer(decompress(b64decode(m['i'])),'<u2'),row['indices'])
  v=np.frombuffer(decompress(b64decode(m['v'])),'<f4').reshape(-1,12)
  assert np.isfinite(v).all() and np.allclose(v[:,6:8],np.array(row['vertices'])[:,6:8])
  assert np.frombuffer(decompress(b64decode(m['j'])),'u1').max()<68
  weights=np.frombuffer(decompress(b64decode(m['w'])),'<f4').reshape(len(v),m['width'])
  assert (weights>=0).all() and np.allclose(weights.sum(1),1,atol=1e-5)
  total+=fieldArray.size//3
  points+=len(v)
  over+=int(np.sum((weights>0).sum(1)>4))
  continue
 tex=src['materials'][i]['pbrMetallicRoughness']['baseColorTexture']['index']
 raw=block(src['images'][src['textures'][tex]['source']]['bufferView'])
 assert b64decode(payload['maps'][i].split(',')[1])==raw
 def field(k,t):
  return np.frombuffer(decompress(b64decode(m[k])),t)
 pr=src['meshes'][i]['primitives'][0]
 ids,order=np.unique(accessor(pr['indices']).ravel(),return_inverse=True)
 assert np.array_equal(order.ravel(),field('i','<u2'))
 total+=order.size//3
 points+=ids.size
 v=field('v','<f4').reshape(len(ids),12)
 assert np.isfinite(v).all()
 if 'grips' in m:
  assert i==3 and set(m['grips'])==set('诵念 称米 锻打 记账 扫地 锄地 提桶 取水 泼水 挑担 撑伞 研药'.split())
  assert set(m['grips'])<={c['name'] for c in report['library']['clips']}
  for label,raw in m['grips'].items():
   shape=np.frombuffer(decompress(b64decode(raw)),'<f4').reshape(v.shape)
   assert np.isfinite(shape).all() and np.array_equal(shape[:,6:],v[:,6:]),label
   changed=(shape!=v).any(1)
   assert changed.any() and np.all((v[changed,2]>.55)&(v[changed,2]<.956)),label
   assert np.allclose(np.linalg.norm(shape[changed,3:6],axis=1),1,atol=.002),label
   assert np.max(np.linalg.norm(shape[:,:3]-v[:,:3],axis=1))<.16,label
  print('Verified static grip variants',len(m['grips']))
 assert np.array_equal(v[:,6:8],accessor(pr['attributes']['TEXCOORD_0'])[ids])
 if check_jaw and i in (0,1,2):
  # Independent reference for the pinned 11/14 GLB, before city joint remapping.
  def influences(prefix):
   return np.hstack([accessor(a)[ids] for name,a in sorted(pr['attributes'].items()) if name.startswith(prefix)])
  source_ids=joints[influences('JOINTS_')]
  source_w=influences('WEIGHTS_').astype(float)
  expected_jaw=(source_w*((source_ids>=416)&(source_ids<=439))).sum(1)/source_w.sum(1)
  assert np.allclose(v[:,9],expected_jaw,atol=1e-6)
 w=field('w','<f4').reshape(len(ids),m['width'])
 assert m['width'] in (4,8) and field('j','u1').max()<68
 assert (w>=0).all() and np.max(abs(w.sum(1)-1))<1e-5
 over+=int(np.sum((w>0).sum(1)>4))
 if i==1:
  x,y,z=accessor(pr['attributes']['POSITION'])[ids].astype(float).T
  face=y>=1.57
  expected=np.column_stack((-.925*x,.925*z+.014,.925*y-.0475))
  deviation=np.linalg.norm((expected-v[:,:3])[face],axis=1).max()
  assert deviation<1e-6
  if check_jaw:
   # Central inner lip pair in the compacted index buffer. At rest the
   # lips overlap slightly. The peak of the reply must clear that overlap.
   upper,lower=2672,1629
   assert v[upper,9]==0 and v[lower,9]>.999
   angle=payload['jawAngle']*.84
   closed=v[upper,2]-v[lower,2]
   gap=lip_gap(v[upper,1:3],v[lower,1:3],pivot,angle,v[upper,9],v[lower,9])
   assert -.001<closed<=0 and .007<gap<.012
   print('Lip separation (mm), rest and peak',round(float(closed)*1000,2),round(gap*1000,2))
  print('Neutral upper face and jaw:',face.sum(),'points, max difference (m)',deviation)
assert (total,points,over)==((52862,32090,121) if sho else (64961,40077,312))
print('Verified',total,'triangles,',points,'vertices,',over,'over four influences,', '7 PNGs and 9 Shokuho maps' if sho else '9 unchanged PNGs')
