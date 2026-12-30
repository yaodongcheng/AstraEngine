"""Read back the offline artifact, independently of the transfer code."""
from pathlib import Path
from base64 import b64decode
from hashlib import sha256
from gzip import decompress
import json, struct, sys, re
import numpy as np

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
 dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
 return np.frombuffer(block(a['bufferView']),dtype,offset=a.get('byteOffset',0),count=a['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]).reshape(a['count'],-1)

tag=b'const people=await actorRenderer('
assert html.count(tag)==1 and b'face-01' not in html and b'function faceShapes' not in html
payload=json.loads(html.split(tag)[1].split(b',anim)')[0])
sho=payload.get('outfit')
assert len(payload['meshes'])==(10 if sho else 9) and len(payload['maps'])==9
if 'walk' in payload:
 track=payload['walk']
 motion=b64decode(track['data'])
 assert sha256(motion).hexdigest()==report['track']['hash']
 assert track['frames']==report['track']['frames']==(142 if track.get('cadenceOnly') else 133)
 samples=np.frombuffer(motion,'<f4').reshape(track['frames'],68,7)
 assert np.isfinite(samples).all() and np.allclose(np.linalg.norm(samples[:,:,3:],axis=2),1,atol=1e-5)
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
 assert np.array_equal(v[:,6:8],accessor(pr['attributes']['TEXCOORD_0'])[ids])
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
  print('Neutral upper face and jaw:',face.sum(),'points, max difference (m)',deviation)
assert (total,points,over)==((52862,32090,121) if sho else (64961,40077,312))
print('Verified',total,'triangles,',points,'vertices,',over,'over four influences,', '7 PNGs and 9 Shokuho maps' if sho else '9 unchanged PNGs')
