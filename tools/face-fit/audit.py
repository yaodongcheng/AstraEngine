"""Blender background audit of nonadjacent triangle contact in neutral skins."""
import sys
import json
import base64
import gzip
from pathlib import Path
import numpy as np
from mathutils.bvhtree import BVHTree


def mesh(parts):
    def data(key, typ, n):
        return np.frombuffer(gzip.decompress(base64.b64decode(parts[key])), typ).reshape(-1,n)
    return data('v','<f',12)[:,:3], data('i','<u2',3)


def overlap(v, f):
    tree = BVHTree.FromPolygons(v.tolist(), f.tolist(), all_triangles=True)
    _, joined = np.unique(np.round(v*10000), axis=0, return_inverse=True)
    faces = joined.ravel()[f]
    return sorted({tuple(sorted((a,b))) for a,b in tree.overlap(tree)
                   if a!=b and set(faces[a]).isdisjoint(faces[b])})


folder = Path(sys.argv[-1])
heads = json.loads((folder/'library.json').read_text())
src, tri = mesh(heads.pop())
heads.append(json.loads((folder/'challenge.json').read_text()))
initial = overlap(src, tri)
report = dict(template=initial, rows=[])
for i, h in enumerate(heads):
    row = dict(id=h['id'], original=overlap(*mesh(h)))
    for kind in ['param','free']:
        v = np.fromfile(folder/f'{i}-{kind}.bin','<f').reshape(-1,6)[:,:3]
        row[kind] = overlap(v,tri)
    print(i, [len(row[k]) for k in ['original','param','free']])
    report['rows'].append(row)
(folder/'intersections.json').write_text(json.dumps(report))
