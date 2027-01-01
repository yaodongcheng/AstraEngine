"""Verify the final offline city against both inputs, without invoking the builder."""
import base64, gzip, hashlib, json, re, runpy, sys, zipfile
from pathlib import Path
import numpy as np

root=Path(__file__).resolve().parents[2]/'ResourceLibrary/reference/studies/kyoto-cast-local'
revision=sys.argv[1]
assert __debug__ and re.fullmatch(r'r[0-9]+[a-z]?',revision)
def sha(b): return hashlib.sha256(b).hexdigest()
def read(rev,expected):
    h=(root/rev/'京之町.html').read_bytes()
    assert sha(h)==expected
    return json.loads(h.split(b'const people=await actorRenderer(',1)[1].split(b',anim)',1)[0])
def array(mesh,key,dtype,cols):
    return np.frombuffer(gzip.decompress(base64.b64decode(mesh[key])),dtype).reshape(-1,cols)
manifest=json.loads((root/revision/'manifest.json').read_bytes())
page=read(revision,manifest['html'])
assert page['sourced'] and page['crowd'] and page['shijo']
assert manifest['base']=='1afe58929429fa087e77a6c903e6c8a925fcb00fb42aef96ee72c6ef1ce30fc8'
old=read('r47',manifest['base'])
for key in ['library','props','outfit']:assert old[key]==page[key],key
assert len(page['library']['manifest']['clips'])==49
for m in old['meshes']:
    if m['part'] in [3,5,9,10,11]:
        assert any(all(n.get(k)==m[k] for k in ('part','v','i','j','w')) for n in page['meshes'])
del old
archive=root/'京之町角色上传/京之町角色-9套.zip'
assert sha(archive.read_bytes())==manifest['archive']=='e0b6c8c1108704356a7a0688742aa36444a94dab353d32777892955762c27754'
src=runpy.run_path(str(Path(__file__).with_name('shijo-import.py')))['Source']
arc=zipfile.ZipFile(archive)
expect=[('npc_11_14.glb',1),('a11_38.glb',0),('a11_42.glb',4),('a11_40.glb',3),
        ('a10_0828_MODEL_0.gltf',2),('a10_0830_MODEL_0.gltf',2)]
faces=[m for m in page['meshes'] if m['part']==1]
assert len(faces)==len(manifest['sources'])==6
for k,(name,idx) in enumerate(expect):
    s=src(arc,name)
    record=manifest['sources'][k]
    assert record['sha']==s.sha and record['source']==s.path
    meshes=[m for m in page['meshes'] if m.get('model')==k]
    if 'bodies' in page and k>=4:
        centres=page['bodies'][k]
        assert centres==record['bind']
        assert all(m['adultOnly'] for m in page['meshes'] if m['part'] in (3,5))
        assert .27<centres['upperarm_r'][0]-centres['upperarm_l'][0]<.31
        assert .10<centres['head'][2]-centres['neck_01'][2]<.12
        body,=[m for m in meshes if m['part']==14]
        feet,=[m for m in meshes if m['part']==15]
        assert body['sourceMesh']==1 and feet['count']>500
        _,_,body_uv,body_tri,_=s.read(1)
        assert np.array_equal(array(body,'i','<H',3),body_tri)
        skin=array(body,'v','<f',12)
        assert np.array_equal(skin[:,6:8],body_uv)
        assert (skin[:,2]>1.37).sum()>30
        assert np.max(abs(skin[:,0]))<.32
    assert {m['slot'] for m in meshes if m['part']==13 and m['variant']==1}=={0,1,2}
    for m in meshes:
        if 'lids' in m or (revision.startswith(('r67','r68')) and m['part'] in (1,8)):
            assert m['part'] in (1,8)
            lids=array(m,'lids','i1',4)
            assert len(lids)==m['count'] and (lids[:,2:]>=0).all()
            positions=array(m,'v','<f',12)[:,:3]
            x,y,z=positions.T
            eye,depth,level,_=m['shape']
            outside=(abs(abs(x)-eye)>.024)|(abs(z-level)>.03)|(y<depth-.005)
            assert not lids[outside].any()
            if m['part']==1:
                for side in (-1,1):
                    travel=lids[(x*side>0)&(abs(abs(x)-eye)<.006),0].astype(float)
                    assert -travel.min()>2*travel.max()>0
        w=array(m,'w','<f',m['width'])
        j=array(m,'j','B',m['width'])
        assert len(w)==len(j)==m['count'] and (w>=0).all() and j.max()<68
        assert np.allclose(w.sum(1),1) and array(m,'i','<H',3).max()<len(w)
        assert np.isfinite(array(m,'v','<f',12)).all()
        png=s.read(m['sourceMesh'])[4]
        assert base64.b64decode(page['maps'][m['texId']].split(',')[1])==png
    m,=[f for f in faces if f['model']==k]
    assert m['sourceMesh']==idx==record['face']
    p,n,uv,tri,img=s.read(idx)
    v=array(m,'v','<f',12)
    assert np.array_equal(array(m,'i','<H',3),tri)
    assert np.array_equal(v[:,6:8],uv)
    # Fit one scale plus translation on the face, excluding the collar join.
    keep=v[:,2]>1.408
    u=p[keep]-p[keep].mean(0)
    dst=v[keep,:3].astype(float)
    d=dst-dst.mean(0)
    scale=(u*d).sum()/(u*u).sum()
    error=np.linalg.norm(d-u*scale,axis=1).max()
    assert keep.mean()>.70 and .8<scale<1.6 and error<1e-6
    assert v[:,8].max()>.9 and v[:,8].min()==0
    if revision=='r66b' or 'muscles' in m:
        regions=array(m,'muscles','u1',8)
        assert len(regions)==len(v) and np.all(regions.max(axis=0)>220)
        assert not regions[v[:,11]==0].any()
        for side in [-1,1]:
            assert np.all(regions[v[:,0]*side>0].max(axis=0)>180)
    print(name,idx,len(v),len(tri),'max fit error (mm)',round(error*1000,6),'texture',sha(img)[:16])
print('Verified original face topology, UVs, source textures, weights, garment slots, r47 bank and props.')
if revision=='r66b' or revision.startswith(('r67','r68','r69')):
    baseline=json.loads((root/'r65/manifest.json').read_bytes())
    assert manifest['bytes']-baseline['bytes']<256*1024
from_library='content' in manifest
if from_library:
    records=json.loads((root.parents[2]/'characters/jp-sengoku/packages/general-1.1.0/Metadata/角色表.json').read_bytes())
    by_id={r['id']:r for r in records['characters']}
    for record in manifest['sources']:
        r=by_id[record['character']]
        assert not r['person']
        model=r['models'][0]
        assert record['libraryHash']==next(f['sha256'] for f in model['files'] if f['path']==model['entries'][0])
    print('Verified six character library assignments.')
if 'surfaces' in manifest:
    # Compare the linked normal textures with the original glTF material slots,
    # independently of the importer and the order of the texture table.
    raw=(root/revision/'京之町.html').read_bytes()
    surface=json.loads(raw.split(b'const shijoSurfaces=',1)[1].split(b'\n',1)[0])
    hashes=[sha(base64.b64decode(x.split(',')[1],validate=True)) for x in surface['normals']]
    assert hashes==manifest['surfaces']['normalHashes'] and len(set(hashes))==len(hashes)
    masks=surface['occlusion']
    assert sha(json.dumps(masks,separators=(',',':')).encode())==manifest['surfaces']['occlusionHash']
    assert len(masks)==len(surface['slots'])==len(page['meshes'])
    used=set()
    for m,mask,slot in zip(page['meshes'],masks,surface['slots']):
        if m['part'] in (2,7,8):
            assert slot==-1 and mask is None
            continue
        visibility=gzip.decompress(base64.b64decode(mask,validate=True))
        assert len(visibility)==len(array(m,'v','<f',12))
        if m['part']==1:assert min(visibility)<205 and max(visibility)>245
        if m.get('model',-1)<4:
            assert slot==-1
            continue
        name=manifest['sources'][m['model']]['source']
        gltf=json.loads(arc.read(name))
        mat=gltf['meshes'][m['sourceMesh']]['primitives'][0]['material']
        tex=gltf['materials'][mat]['normalTexture']['index']
        uri=gltf['images'][gltf['textures'][tex]['source']]['uri']
        assert slot>=0 and hashes[slot]==sha(arc.read(name.rsplit('/',1)[0]+'/'+uri))
        used.add(slot)
    assert len(used)==len(hashes)
    print('Verified surface masks and original glTF normal textures:',len(hashes))
if from_library or revision in ('r72','r73','r74','r75','r76','r77','r78','r79','r80'):
    lines=manifest['voices']
    assert set(lines)=={lang+'-'+m for lang in ['zh','ja'] for m in ['warm','care','angry']}
    for label,info in lines.items():
        audio=(root/revision/'voice'/(label+'.mp3')).read_bytes()
        assert len(audio)==info['bytes'] and sha(audio)==info['sha256']
    print('Verified six bilingual recordings.')
if revision in ('r73','r74'):
    # Compare the complete scene except for the six embedded byte arrays.
    def tracks(v):
        page=(root/v/'京之町.html').read_bytes()
        before,after=page.split(b'const shijoSpeechBank=',1)
        raw,tail=after.split(b'\n',1)
        return sha(before+tail),json.loads(raw)
    previous,old_bank=tracks('r72')
    current,new_bank=tracks(revision)
    assert previous==current and lines==json.loads((root/'r72/manifest.json').read_bytes())['voices']
    assert old_bank.keys()==new_bank.keys()==lines.keys()
    for key,data in new_bank.items():
        frames=np.frombuffer(base64.b64decode(data),np.uint8).reshape(-1,3)
        assert len(frames)==136 and not frames[[0,-1]].any() and data!=old_bank[key]
        assert abs(np.diff(frames[:,0].astype(int))).max()<=90
    print('Verified unchanged scene and audio outside six new lip tracks.')
if from_library or revision in ('r75','r76','r77','r78','r79','r80'):
    def bank(v):
        data=(root/v/'京之町.html').read_bytes()
        return data.split(b'const shijoSpeechBank=',1)[1].split(b'\n',1)[0]
    assert lines==json.loads((root/'r74/manifest.json').read_bytes())['voices']
    assert bank(revision)==bank('r74')
    print('Verified r74 audio and articulation tracks unchanged.')
if from_library or revision in ('r77','r78','r79','r80'):
    version={'r77':'0.29.0','r78':'0.29.1'}.get(revision,'0.30.0')
    pack=root/('focus-'+version)/manifest['focus']['engine']
    assert sha(pack.read_bytes())==manifest['focus']['sha256']
    assert json.loads((pack.parent/'package-lock.json').read_bytes())['packages']['node_modules/@astra/engine']['version']==version
if from_library or revision in ('r68a','r69','r70','r71','r72','r73','r74','r75','r76','r77','r78','r79','r80'):
    # Changes are confined to the renderer and playback. Preserve all model streams,
    # including the previously reviewed eyelid fits, in identical order.
    assert page==read('r67c','f00856110bcecf9bfebb11400d767ee2bac6491256e8e3771c8865c624d760f9')
    print('Verified unchanged r67c character payload.')
