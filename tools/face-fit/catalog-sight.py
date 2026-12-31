"""Evaluate the held-out oblique views separately from the front-view solve."""
import json
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from mesh import unpack,directory
from aperture import depth,visibility,iou


def read(p):
    return json.loads(p.read_bytes())


def geometry(p):
    data=read(p)
    return (unpack(data['v'],'<f',12)[:,:3].astype(float)*1000-[0,0,1541],
            unpack(data['i'],'<u2',3))


def check(task):
    out,r=task
    k=r['key']
    if r.get('embedded'):
        eye,ei=geometry(out/'output'/(k+'.iris'))
        target,ti=geometry(out/'output'/(k+'.outer'))
    else:
        eye,ei=geometry(out/'inputs'/(r['variant']+'.eye'))
        target,ti=geometry(out/'inputs'/(k+'.json'))
    before,bi=geometry(out.parent/'r141'/'output'/(k+'.mesh'))
    after,ai=geometry(out/'output'/(k+'.mesh'))
    assert np.array_equal(ai,bi)
    scores={}
    for degrees in (-30,0,30):
        angle=np.radians(degrees)
        c,s=np.cos(angle),np.sin(angle)
        rot=np.array([[c,s,0],[-s,c,0],[0,0,1]])
        pairs=[]
        for side in (-1,1):
            pivot=np.array([side*32.,103.,0.])
            def turn(v):
                return (v-pivot)@rot+pivot
            step=.25
            globe=depth(turn(eye),ei,side,step)
            ref=visibility(turn(target),ti,globe,side,step)
            assert np.count_nonzero(ref)>0
            pairs.append([round(iou(ref,visibility(turn(p),ai,globe,side,step)),5) for p in (before,after)])
        scores[str(degrees)]=np.asarray(pairs).T.tolist()
    return r['variant'],scores


if __name__=='__main__':
    out=directory()
    bench=read(out/'bench.json')
    distinct={r['variant']:r for r in bench if r.get('metrics')}
    with ProcessPoolExecutor(max_workers=4) as pool:
        report=dict(pool.map(check,[(out,r) for r in distinct.values()]))
    assert len(report)==len(distinct)
    for group in ['全库','历史人物','普通路人','兵士','特色人物','未具名造型']:
        records=[report[r['variant']] for r in bench if r.get('metrics') and r['slot']==1 and group in ('全库',r['group'])]
        for axis in [('0',),('-30','30')]:
            score=np.array([[r[t] for t in axis] for r in records]).mean((1,3))
            print(group,axis,score.mean(0).round(4),int((score[:,1]<score[:,0]).sum()))
    with (out/'sight.json').open('x') as f:
        json.dump(report,f)
