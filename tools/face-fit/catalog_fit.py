"""Batch neutral registration against the fixed r133 basis. No pool writes."""
import json
import os
import base64
import hashlib
import struct
import traceback
from pathlib import Path
from functools import lru_cache
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import trimesh as tm
from catalog import local, entries
from mesh import Head, library, metrics, directory, unpack
from fit import city, cage, landmarks, reconstruct, jacobian_check, solve
from detail import detail_basis, register, separate, transfer
from correspondence import shared_chart,cage_prior,street_lips,clearance,atlas
from correspondence import jaw_model,jaw_pose,short_profile

pack=city['pack']


class Reader(city['Source']):
    def __init__(self,name):
        self.path=local(name)
        self.unit=.01 if name.endswith('.gltf') else 1.
        data=self.path.read_bytes()
        if self.unit==1:
            n=struct.unpack_from('<I',data,12)[0]
            self.g=json.loads(data[20:20+n])
            self.buf=data[28+n:]
        else:
            self.g=json.loads(data)
            self.buf=self.relative(self.g['buffers'][0]['uri'])

    def relative(self,name):
        return local(self.path.parent/name).read_bytes()

    def read_part(self,t):
        i,j=t['key']
        pr=self.g['meshes'][i]['primitives'][j]
        ids,ix=np.unique(self.attr(pr['indices']).ravel(),return_inverse=True)
        P,N,U=[self.attr(pr['attributes'][a])[ids].astype(float) for a in ['POSITION','NORMAL','TEXCOORD_0']]
        mat=self.g['materials'][pr['material']]['pbrMetallicRoughness']
        def image(tex):
            tex=self.g['textures'][tex['index']]
            index=tex['source'] if 'source' in tex else tex['extensions']['EXT_texture_webp']['source']
            return self.g['images'][index]
        im=image(mat['baseColorTexture'])
        if self.path.name.startswith('npc') and 'ALB' not in im.get('name','').upper() and 'metallicRoughnessTexture' in mat:
            other=image(mat['metallicRoughnessTexture'])
            if 'ALB' in other.get('name','').upper():
                im=other
        buf=self.relative(im['uri']) if 'uri' in im else self.view(im['bufferView'])
        return P[:,[0,2,1]]*[-self.unit,self.unit,self.unit],N[:,[0,2,1]]*[-1,1,1],U,ix.reshape(-1,3),buf


def bind(P,N,U,F):
    values=np.zeros((len(P),4))
    values[:,3]=1.
    return dict(v=pack(np.column_stack([P,N,U,values]).astype('<f')),i=pack(F.astype('<u2')),count=len(P))


def load(row):
    read=lru_cache(None)(Reader)
    def part(t):
        return read(t['entry']).read_part(t)
    eyes=part(row['eye']) if row['eye'] else None
    if eyes and np.all(eyes[0][:,0]<0):
        # POSITION bounds may cover the entire accessor even when the indices
        # reference one eyeball only. Verify the opposite indexed sphere.
        e=row['eye']
        e['other']=e.get('other',[e['key'][0]+1,0])
        other=part(dict(e,key=e['other']))
        assert np.all(other[0][:,0]>0) and len(eyes[0])==len(other[0])
        assert np.max(abs(np.ptp(eyes[0],axis=0)-np.ptp(other[0],axis=0)))<.001
        for j,layer in enumerate([eyes,other]):
            layer[2][:,0]=(j+np.clip(layer[2][:,0],0.,1.))*.5
        eyes=tuple(np.vstack([eyes[i],other[i]]) for i in range(3))+(np.vstack([eyes[3],other[3]+len(eyes[0])]),[eyes[4],other[4]])
    parts=[part(t) for t in row['skin']]
    assert len({v[4] for v in parts})==1,'Separate materials'
    p,n,uv=[np.vstack([t[i] for t in parts]) for i in range(3)]
    offsets=np.cumsum([0]+[len(t[0]) for t in parts])
    tri=np.vstack([t[3]+start for t,start in zip(parts,offsets)])
    if row['id'].startswith('npc') and row['skin'][0]['name'].startswith(('ch200','ch210','ch220')):
        uv*=.5
    if eyes is None:
        origin=(p.min(0)+p.max(0))*.5
        size=.25/np.ptp(p[:,2])
        pos=(p-origin)*size+[0,.04,1.541]
        # Empty draw call, never a replacement eyeball.
        empty=bind(np.empty((0,3)),np.empty((0,3)),np.empty((0,2)),np.empty((0,3)))
        return bind(pos,n,uv,tri),empty,parts[0][4],b'',size
    eye=eyes[0].copy()
    assert eye[:,0].min()<0<eye[:,0].max()
    eye[:,0]=abs(eye[:,0])
    center=(eye.min(0)+eye.max(0))*.5
    size=.032/center[0]
    assert .35<size<1.85,center
    def align(points):
        return (points-[0,center[1],center[2]])*size+[0,.103,1.541]
    shape=[.032,.103,1.541,1.465]
    source=bind(align(p),n,uv,tri)
    eye_mesh=bind(align(eyes[0]),*eyes[1:4])
    code=row['id']
    source.update(shape=shape,id=code)
    return source,eye_mesh,parts[0][4],eyes[4],size


def digest(*data):
    m=hashlib.sha256()
    for value in data:
        m.update(value.encode() if isinstance(value,str) else value)
    return m.hexdigest()


def extract(out):
    records,sha=entries()
    data=json.loads((out/'inventory.json').read_bytes())
    assert sha==data['catalog']
    for folder in ['inputs','maps','output']:
        (out/folder).mkdir()
    seen={}
    for r in data['rows']:
        if r['errors'] or not r.get('skin'):
            r['reason']='校验异常' if r['errors'] else '未识别独立眼球或面部'
            continue
        try:
            source,eye,skin_tex,eye_tex,scale=load(r)
            key=digest(source['v'],source['i'])
            eye_maps=eye_tex if isinstance(eye_tex,list) else [eye_tex]
            for tex in [skin_tex,*eye_maps]:
                path=out/'maps'/digest(tex)
                if not path.exists():
                    path.write_bytes(tex)
            variant=digest(key,eye['v'],eye['i'],skin_tex,*eye_maps)
            r.update(key=key,variant=variant,scale=scale,skinTex=digest(skin_tex),eyeTex=digest(eye_maps[0]))
            if len(eye_maps)==2:r['secondEye']=digest(eye_maps[1])
            if key not in seen:
                seen[key]=r['id']
                (out/'inputs'/(key+'.json')).write_text(json.dumps(source))
            (out/'inputs'/(variant+'.eye')).write_text(json.dumps(eye))
        except Exception as exc:
            r['reason']=repr(exc)
    (out/'sources.json').write_text(json.dumps(data['rows'],ensure_ascii=False),encoding='utf8')
    print('unique inputs',len(seen),'appearances',len(set(r['variant'] for r in data['rows'] if 'variant' in r)))
    for r in data['rows']:
        if 'reason' in r:print(r['id'],r['slot'],r['reason'])


@lru_cache(None)
def template(root):
    src=library(root/'r133')[-1]
    landmarks(src)
    centers,B=cage(src)
    D=detail_basis(src)
    info=json.loads((root/'r133/results.json').read_bytes())
    assert src.id=='J2-a11_0046' and digest(centers.tobytes(),B.tobytes(),D.tobytes())==info['basis']
    return src,centers,B,D


def fit_one(args):
    out,key=args
    raw=json.loads((out/'inputs'/(key+'.json')).read_bytes())
    row=dict(key=key,source=raw['id'])
    try:
        src,centers,B,D=template(out.parent)
        h=Head(raw)
        h.child=False  # all heads cut to one inspection collar, not the in-game body
        for offset in (0,2,-2,4,-4,6,-6,8,-8,0):
            h.height=1541.+offset
            h.shape[2]=h.height
            h.v=unpack(raw['v'],'<f',12)[:,:3].astype(float)*1000-[0,0,h.height]
            h.skin=tm.Trimesh(h.v,h.f,process=False)
            h.skin.merge_vertices(digits_vertex=2)
            h.tip=h.v[h.v[:,1].argmax()]
            h.lip=-76.
            try:
                landmarks(h)
                break
            except (ValueError,IndexError) as exc:
                if 'aperture' not in str(exc) and 'zero-size' not in str(exc):raise
                if not offset:
                    row['rimWarning']=str(exc)
                    h.rim=src.rim
        if h.rim is not src.rim:
            row.pop('rimWarning',None)
        if h.id.startswith('npc'):street_lips(h)
        if h.id.startswith('J1-'):short_profile(h,landmarks)
        row.update(offset=offset,seam=h.seam,tip=h.tip.tolist())
        if abs(h.tip[0])>19 or not -75<h.tip[2]<-12:
            raise ValueError('鼻尖位置异常')
        chart=shared_chart(src,h)
        row['common']=float(chart[1].mean()) if chart else 0.
        if chart:
            initial,coef,v=cage_prior(src,h,B,D,chart)
        else:
            initial=solve(src,h,centers,B,bounded_start=True)[0]
            base=separate(src,reconstruct(src,h,B,initial))
            coef,v,_=register(src,h,D,base)
        for extra in (.26,.18,.12,.06,0.):
            trial=clearance(src,v,extra)
            if jacobian_check(src,trial).min()>.099:break
        row['clearance']=extra
        v=trial
        model=jaw_model(src,h,B,chart)
        for strength in (1.,.75,.5,.25,0.):
            posed=jaw_pose(src,B,v,model*strength)
            if jacobian_check(src,posed).min()>.099:break
        row['jaw']=(model*strength).tolist()
        v=posed
        uv,vertices=transfer(src,h,v)
        uv,vertices=atlas(src,h,v,uv,vertices,chart)
        assert np.isfinite(vertices).all() and np.isfinite(uv).all()
        assert jacobian_check(src,v).min()>.099
        stats=metrics(src,h,v)
        assert not stats['reversed'] and not stats['collapsed']
        coeff=np.vstack([initial,coef])
        np.save(out/'output'/(key+'.npy'),coeff)
        P=vertices[:,:3]
        result=bind(P,vertices[:,3:],uv,src.f)
        (out/'output'/(key+'.mesh')).write_text(json.dumps(result))
        row.update(metrics=stats,count=len(P))
    except Exception as exc:
        row.update(reason=repr(exc),trace=traceback.format_exc(limit=5))
    (out/'output'/(key+'.json')).write_text(json.dumps(row,ensure_ascii=False),encoding='utf8')
    return row


def run():
    out=directory()
    if not (out/'sources.json').exists():
        extract(out)
    rows=json.loads((out/'sources.json').read_bytes())
    todo=dict.fromkeys(r['key'] for r in rows if 'key' in r and r.get('eye'))
    print('fitting',len(todo),flush=True)
    tasks=[(out,k) for k in todo if not (out/'output'/(k+'.json')).exists()]
    import sys
    if len(sys.argv)>2:
        chosen={rows[int(i)]['key'] for i in sys.argv[2].split(',')}
        tasks=[t for t in tasks if t[1] in chosen]
    with ProcessPoolExecutor(max_workers=5) as pool:
        for i,r in enumerate(pool.map(fit_one,tasks)):
            if 'reason' in r or i%10==0:
                print(i,r['source'],r.get('reason','ok')[:90],flush=True)


if __name__=='__main__':
    run()
