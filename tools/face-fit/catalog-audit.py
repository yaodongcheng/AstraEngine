"""Run with Blender. Report overlaps on every solved neutral topology."""
import sys
import json
import gzip
import base64
from pathlib import Path
from mathutils.bvhtree import BVHTree
import numpy as np

root=Path(sys.argv[-1])
rows=json.loads((root/'bench.json').read_bytes())
report={}
for row in rows:
    if not row.get('metrics') or row['key'] in report:
        continue
    key=row['key']
    data=json.loads((root/'output'/(key+'.mesh')).read_bytes())
    def unpack(field,dtype,width):
        return np.frombuffer(gzip.decompress(base64.b64decode(data[field])),dtype).reshape(-1,width)
    v=unpack('v','<f',12)[:,:3]
    f=unpack('i','<u2',3)
    if not report:
        indices=f
    assert np.array_equal(indices,f) and (len(v),len(f))==(5414,10498)
    tree=BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True)
    _,inv=np.unique(np.round(v*10000),axis=0,return_inverse=True)
    tri=inv.ravel()[f]
    report[key]=sorted({tuple(sorted((i,j))) for i,j in tree.overlap(tree)
                        if i!=j and set(tri[i]).isdisjoint(tri[j])})
print('neutral / with contacts',len(report),sum(bool(x) for x in report.values()))
with (root/'contacts.json').open('x') as stream:
    json.dump(report,stream)
