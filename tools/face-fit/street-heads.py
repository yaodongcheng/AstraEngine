"""Compare r145 position storage, holding each UV and neutral normal fixed.
This exercise excludes the unsolved migration of the animated r120 fields.
"""
import gzip
import json
from time import perf_counter
from types import SimpleNamespace
import numpy as np
from mesh import unpack,directory,Head
from fit import reconstruct,cage,landmarks
from detail import separate,detail_basis
from correspondence import clearance,jaw_pose
from aperture import apply_lids


def read(p):
    return json.loads(p.read_bytes())


def compressed(block):
    return len(gzip.compress(block,compresslevel=1,mtime=0))


def main():
    out=directory()
    lab=out.parent/'r145'
    heads=read(out/'sizes.json')['heads']
    lookup={r['id']:r for r in read(lab/'bench.json') if r['slot']==1}
    template=read(out.parent/'r133'/'library.json')[-1]
    assert template['id']=='J2-a11_0046'
    started=perf_counter()
    src=Head(template)
    landmarks(src)
    _,B=cage(src)
    D=detail_basis(src)
    setup=perf_counter()-started
    totals={'parameters':0,'positions':0,'normalUV':0}
    records=[]
    for code in heads['ids']:
        key=lookup[code]['key']
        p=lab/'output'
        spec=read(p/(key+'.json'))
        mesh=read(p/(key+'.mesh'))
        assert np.array_equal(src.f,unpack(mesh['i'],'<u2',3))
        stream=unpack(mesh['v'],'<f',12)
        a=np.load(p/(key+'.npy'),allow_pickle=False)
        scalars=np.concatenate([a.ravel(),[spec['offset'],spec['clearance']],
                                np.ravel(spec['jaw']),np.ravel(spec['lids'])]).astype('<f8')
        assert len(scalars)==650*3+2+12+26
        attrs=stream[:,3:8].tobytes()
        totals['parameters']+=compressed(scalars.tobytes())
        totals['positions']+=compressed(stream[:,:3].tobytes())
        totals['normalUV']+=compressed(attrs)
        records.append((scalars.tobytes(),stream[:,:3]))
    heights=SimpleNamespace(child=False)
    errors=[]
    started=perf_counter()
    for blob,original in records:
        row=np.frombuffer(blob,'<f8')
        a=row[:1950].reshape(650,3)
        offset,gap=row[1950:1952]
        v=reconstruct(src,heights,B,a[:B.shape[1]])
        v=separate(src,v)+D@a[B.shape[1]:]
        v=clearance(src,v,gap)
        v=jaw_pose(src,B,v,row[1952:1964].reshape(4,3))
        v=apply_lids(src,v,row[1964:].reshape(2,13))
        errors.append(float(np.max(abs(original-v*.001-[0,0,1.541+offset*.001]))))
    duration=perf_counter()-started
    assert max(errors)<1e-7
    triangles=compressed(src.f.astype('<u2').tobytes())
    source=compressed(json.dumps(template,separators=(',',':')).encode())
    dense=compressed(B.tobytes())+compressed(D.tobytes())
    totals.update(count=len(records),template=source,indices=triangles,storedBasis=dense,
                  fitBytes=totals['parameters']+totals['normalUV']+source,
                  bakedBytes=totals['positions']+totals['normalUV']+triangles,
                  setupMs=setup*1000,rebuildMs=duration*1000,maxErrorM=max(errors))
    with (out/'positions.json').open('x') as f:
        json.dump(totals,f,indent=2)
    print(totals)


if __name__=='__main__':
    main()
