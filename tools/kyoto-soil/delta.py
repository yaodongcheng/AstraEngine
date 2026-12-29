"""Supplement the strict replay audit. No thresholds, omissions or changes to evidence."""
import hashlib,json,sys
from pathlib import Path
from collections import Counter
import numpy as np
import cv2

root=Path(sys.argv[1])
before,after=('r18f-zip','r19e-zip') if sys.argv[2:]==['r19e'] else ('r17d-zip','r18f-zip')
rows={}
def load(folder):
    data=json.loads((folder/'log.json').read_bytes())
    assert data['sha']==hashlib.sha256(Path(data['file']).read_bytes()).hexdigest()
    assert data['final'] and not data['errors']
    return data
for scene,count in [('all',108),('street',12),('axles',8)]:
    dirs=[root/(name+'-'+scene) for name in (before,after)]
    first,last=map(load,dirs)
    assert first['browser']==last['browser']
    assert list(first['frames'])==list(last['frames']) and len(last['frames'])==count
    for k,v in first['info'].items():
        if k not in ('baseBytes','terrainBytes'):assert v==last['info'][k],k
    for key,x in first['frames'].items():
        y=last['frames'][key]
        assert key not in rows
        for k in x.keys()-{'resident','tri','blocks'}:
            assert x[k]==y[k],(key,k)
        assert not (x['missing'] or x['nearFallback'] or x['fetching'])
        assert x['tri']>=y['tri']
        a,b=[cv2.imdecode(np.frombuffer((p/(key+'.png')).read_bytes(),np.uint8),cv2.IMREAD_COLOR) for p in dirs]
        assert a.shape==b.shape==(720,1280,3)
        diff=cv2.absdiff(a,b).max(axis=2)
        rows[key]=dict(blocked=y['blocks'],triangles=[x['tri'],y['tri']],resident=[x['resident'],y['resident']],
            terrain=y['groundBuffers'],levels={int(k):int(n) for k,n in enumerate(np.bincount(diff.ravel())) if n})
total=Counter()
for r in rows.values():total.update(r['levels'])
print('pixels',dict(sorted(total.items())))
print('exact frames',sum(len(r['levels'])==1 and 0 in r['levels'] for r in rows.values()))
print('different submission',sum(r['triangles'][0]!=r['triangles'][1] for r in rows.values()))
print('peak',sorted([(max(r['levels']),k) for k,r in rows.items()],reverse=True)[:6])
with (root/'delta.json').open('x') as out:json.dump(dict(levels=dict(total),frames=rows),out)
