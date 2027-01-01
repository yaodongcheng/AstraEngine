"""Refine the r141 neutral parameters, with the same raw inputs and topology."""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from types import SimpleNamespace
import numpy as np
from catalog_fit import directory,template,bind,extract
from mesh import Head,metrics,unpack
from fit import jacobian_check,neutral_normals,reconstruct
from detail import separate
from correspondence import clearance,jaw_pose
from aperture import embedded,adjust,apply_lids,measure


def load(p):
    return json.loads(p.read_bytes())


def save(p,data):
    with p.open('x',encoding='utf8') as f:
        json.dump(data,f,ensure_ascii=False)


def refine(task):
    out,key,variant=task
    prev=out.parent/'r141'/'output'
    dest=out/'output'
    spec=load(prev/(key+'.json'))
    if not spec.get('metrics'):
        save(dest/(key+'.json'),spec)
        return
    src,_,B,D=template(out.parent)
    h=Head(load(out/'inputs'/(key+'.json')))
    h.height=1541.+spec['offset']
    coeff=np.load(prev/(key+'.npy'),allow_pickle=False)
    v=reconstruct(src,SimpleNamespace(child=False),B,coeff[:B.shape[1]])
    v=separate(src,v)+D@coeff[B.shape[1]:]
    v=clearance(src,v,spec['clearance'])
    v=jaw_pose(src,B,v,np.array(spec['jaw']))
    base=v+[0,0,spec['offset']]
    old=load(prev/(key+'.mesh'))
    prior=unpack(old['v'],'<f',12)
    assert np.allclose(prior[:,:3]*1000-[0,0,1541],base,atol=.0002)

    raw=load(out/'inputs'/(variant+'.eye'))
    e=unpack(raw['v'],'<f',12)[:,:3].astype(float)*1000-[0,0,1541]
    ef=unpack(raw['i'],'<u2',3)
    skin=h.f
    take=embedded(h.v,h.f,h.uv) if h.id.startswith('J2-') else None
    if take is not None:
        e=h.v
        ef=h.f[take]
        skin=h.f[~take]
        ids,index=np.unique(ef.ravel(),return_inverse=True)
        spec['embedded']=len(ef)
        save(dest/(key+'.iris'),bind(e[ids]*.001+[0,0,1.541],h.normals[ids],h.uv[ids],index.reshape(-1,3)))
        save(dest/(key+'.outer'),bind(h.v*.001+[0,0,1.541],h.normals,h.uv,skin))

    params=np.array([adjust(src,base,h,skin,e,ef,s) for s in (-1,1)])
    fitted=apply_lids(src,v,params)
    assert jacobian_check(src,fitted).min()>.099
    spec['lids']=params.tolist()
    spec['aperture']=[measure(h.v,skin,e,ef,p,src.f) for p in (base,fitted+[0,0,spec['offset']])]
    norm=prior[:,3:6].astype(float)+neutral_normals(src,fitted)-neutral_normals(src,v)
    norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-8)
    result=bind(fitted*.001+[0,0,h.height*.001],norm,prior[:,6:8],src.f)
    # Keep the full reference mesh for both distance metrics, including
    # any separate internal shells. Only display and lid visibility use skin.
    h.skin.apply_translation([0,0,-spec['offset']])
    h.skin.merge_vertices(digits_vertex=2)
    spec['metrics']=metrics(src,h,fitted)
    assert not spec['metrics']['reversed'] and not spec['metrics']['collapsed']
    np.save(dest/(key+'.npy'),coeff)
    save(dest/(key+'.mesh'),result)
    save(dest/(key+'.json'),spec)


if __name__=='__main__':
    out=directory()
    if not (out/'sources.json').exists():
        extract(out)
    rows=load(out/'sources.json')
    prior=load(out.parent/'r141'/'sources.json')
    def signature(records):
        return [(r['id'],r['slot'],r['key'],r['variant']) for r in records]
    assert signature(rows)==signature(prior)
    by_key={}
    for r in rows:
        if r['eye']:
            by_key.setdefault(r['key'],r['variant'])
    if len(sys.argv)>2:
        chosen={rows[int(i)]['key'] for i in sys.argv[2].split(',')}
        by_key={k:v for k,v in by_key.items() if k in chosen}
    pending=[(out,k,v) for k,v in by_key.items() if not (out/'output'/(k+'.json')).exists()]
    with ProcessPoolExecutor(max_workers=4) as pool:
        for i,_ in enumerate(pool.map(refine,pending)):
            if i%20==0:print(i,len(pending),flush=True)
