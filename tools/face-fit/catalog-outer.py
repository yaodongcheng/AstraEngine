"""Diagnose full-head P95 changes without replacing the original metric."""
import json
import trimesh as tm
import numpy as np
from types import SimpleNamespace
from mesh import metrics,unpack,directory


def geometry(path,offset):
    raw=json.loads(path.read_bytes())
    v=unpack(raw['v'],'<f',12)[:,:3].astype(float)*1000-[0,0,1541+offset]
    return tm.Trimesh(v,unpack(raw['i'],'<u2',3),process=False)


def compare(out,key):
    path=out/'output'
    spec=json.loads((path/(key+'.json')).read_bytes())
    target=geometry(path/(key+'.outer'),spec['offset'])
    target.merge_vertices(digits_vertex=2)
    before=geometry(out.parent/'r141'/'output'/(key+'.mesh'),spec['offset'])
    after=geometry(path/(key+'.mesh'),spec['offset'])
    assert np.array_equal(before.faces,after.faces)
    src=SimpleNamespace(f=before.faces,skin=before)
    return [metrics(src,SimpleNamespace(skin=target),mesh.vertices) for mesh in (before,after)]


if __name__=='__main__':
    out=directory()
    rows=json.loads((out/'bench.json').read_bytes())
    keys=[r['key'] for r in rows if r.get('embedded') and r['slot']==1]
    data={k:compare(out,k) for k in sorted(set(keys))}
    p95=np.array([[max(m['toFit'][2],m['toTarget'][2]) for m in data[k]] for k in keys])
    print('embedded looks, unique, P95 without eyeball faces, worse',len(keys),len(data),
          p95.mean(0).round(4),int((p95[:,1]>p95[:,0]).sum()))
    with (out/'outer.json').open('x') as f:
        json.dump(data,f)
