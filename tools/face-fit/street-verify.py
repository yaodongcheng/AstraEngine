"""Verify per-frame counters and compare all captured pixels for the street trials."""
import json
import sys
import re
import numpy as np
from PIL import Image
from mesh import directory


def read(p):
    return json.loads(p.read_bytes())


def verify(out,trial):
    assert re.fullmatch('[a-z0-9-]+',trial)
    sizes=read(out/'sizes.json')
    rows={}
    folder=out/trial
    for n in ['18','36','54']:
        a,b=[read(folder/f'{n}-{mode}.json') for mode in ('full',n)]
        assert a['gpu']==b['gpu']
        assert a['roster']==b['roster']==sizes['modes'][n]['roster']
        assert a['trace']==b['trace'] and len(a['trace'])==121
        assert a['shots']==b['shots'] and len(a['shots'])==8
        diffs={}
        for name,shot in a['shots'].items():
            assert shot['error']==0
            p,q=[np.asarray(Image.open(folder/f'{n}-{mode}-{name}.png').convert('RGB'),np.int16)
                 for mode in ('full',n)]
            assert p.shape==q.shape==(720,1280,3) and p.max()>p.min()
            d=np.abs(p-q)
            diffs[name]=dict(pixels=int(np.any(d!=0,axis=2).sum()),maximum=int(d.max()),mean=float(d.mean()))
        active=sizes['modes'][n]
        rows[n]=dict(geometry=[r['geometry'] for r in (a,b)],textures=[r['textures'] for r in (a,b)],
                     combined=[r['geometry']+r['textures'] for r in (a,b)],
                     timing=[r['timing'] for r in (a,b)],startupMs=[r['ready'] for r in (a,b)],
                     bytes=[sizes['full']['bytes'],active['packed']['bytes']],
                     completeBytes=active['packed']['bytes']+active['deferred']['bytes'],diffs=diffs)
        print(n,rows[n]['combined'],[(k,v['pixels'],v['maximum']) for k,v in diffs.items() if v['pixels']])
    with (folder/'comparison.json').open('x') as f:
        json.dump(rows,f,indent=2)


if __name__=='__main__':
    verify(directory(),sys.argv[2])
