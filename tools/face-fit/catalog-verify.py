"""Verify every projection using the stored coefficients and original table."""
import json
from types import SimpleNamespace
import numpy as np
from catalog import entries
from catalog_fit import template, digest
from fit import reconstruct,jacobian_check
from detail import separate
from correspondence import clearance,jaw_pose
from aperture import apply_lids
from mesh import unpack,directory

out=directory()
catalog,sha=entries()
index=json.loads((out/'inventory.json').read_bytes())
assert index['catalog']==sha
assert not any(row['errors'] for row in index['rows'])
assert {f['path']:f['sha256'] for r in catalog for s in r['models'] for f in s['files']}==index['files']
rows=json.loads((out/'bench.json').read_bytes())
assert [(r['id'],s['slot']) for r in catalog for s in r['models']]==[(r['id'],r['slot']) for r in rows]
src,c,B,D=template(out.parent)
contacts=json.loads((out/'contacts.json').read_bytes())
results={}
for r in rows:
    if not r.get('key'):
        assert r['reason']
        continue
    k=r['key']
    ref=json.loads((out/'inputs'/(k+'.json')).read_bytes())
    eye=json.loads((out/'inputs'/(r['variant']+'.eye')).read_bytes())
    assert digest(ref['v'],ref['i'])==k
    if not r.get('component'):
        x=unpack(eye['v'],'<f',12)[:,0]
        assert x.min()<0<x.max()
    assert digest(k,eye['v'],eye['i'],*((out/'maps'/r[t]).read_bytes() for t in ('skinTex','eyeTex','secondEye') if t in r))==r['variant']
    if not r.get('metrics'):
        assert r['reason']
        continue
    if k in results:
        continue
    coeff=np.load(out/'output'/(k+'.npy'),allow_pickle=False)
    assert coeff.shape==(650,3)
    v=reconstruct(src,SimpleNamespace(child=False),B,coeff[:B.shape[1]])
    v=separate(src,v)+D@coeff[B.shape[1]:]
    spec=json.loads((out/'output'/(k+'.json')).read_bytes())
    offset=spec['offset']
    v=clearance(src,v,spec.get('clearance',0))
    if 'jaw' in spec:v=jaw_pose(src,B,v,np.array(spec['jaw']))
    if 'lids' in spec:v=apply_lids(src,v,spec['lids'])
    if spec.get('embedded'):
        # Test exact triangle membership, material coordinates and winding.
        def corners(data):
            return unpack(data['v'],'<f',12)[unpack(data['i'],'<u2',3),:8]
        parts=[corners(json.loads((out/'output'/(k+ext)).read_bytes())) for ext in ['.outer','.iris']]
        assert len(parts[1])==spec['embedded']
        assert sorted(map(bytes,corners(ref)))==sorted(map(bytes,np.concatenate(parts)))
    result=json.loads((out/'output'/(k+'.mesh')).read_bytes())
    stream=unpack(result['v'],'<f',12)
    assert np.isfinite(stream).all()
    assert np.array_equal(src.f,unpack(result['i'],'<u2',3))
    err=float(np.max(abs(stream[:,:3]-v*.001-[0,0,1.541+offset*.001])))
    minimum=float(jacobian_check(src,v).min())
    assert err<1e-7 and minimum>.099
    results[k]=dict(maxErrorM=err,minArea=minimum,contacts=len(contacts[k]))
assert results.keys()==contacts.keys()
print('rebuilt',len(results),'max error m',max(x['maxErrorM'] for x in results.values()))
with (out/'verified.json').open('x') as f:
    json.dump(results,f)
