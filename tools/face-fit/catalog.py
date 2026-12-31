"""Read-only catalogue audit. Keep each look and slot even for identical heads."""
import hashlib
import json
import struct
from pathlib import Path
import numpy as np
from mesh import directory

ROOT = Path(__file__).resolve().parents[2]/'ResourceLibrary/characters/jp-sengoku/packages/general-1.1.0'


def local(name):
    f = (ROOT/name).resolve()
    if not f.is_relative_to(ROOT):
        raise ValueError(name)
    return f


def entries():
    data = local('Metadata/角色表.json').read_bytes()
    rows = json.loads(data)['characters']
    assert len(set(r['id'] for r in rows)) == len(rows)
    return sorted(rows,key=lambda r:r['identityGroup']!='历史人物'),hashlib.sha256(data).hexdigest()


def header(e):
    f = local(e)
    if f.suffix == '.gltf':
        return json.loads(f.read_bytes())
    with f.open('rb') as stream:
        magic,version,length,n,kind = struct.unpack('<4sIII4s',stream.read(20))
        assert (magic,version,length,kind)==(b'glTF',2,f.stat().st_size,b'JSON')
        return json.loads(stream.read(n))


def parts(slot):
    for e in slot['entries']:
        doc=header(e)
        size = 10 if e.endswith('.gltf') else 1000
        for i,m in enumerate(doc['meshes']):
            for j,b in enumerate(m['primitives']):
                v=doc['accessors'][b['attributes']['POSITION']]
                lo,hi=np.array(v['min']),np.array(v['max'])
                x,z,y=(lo+hi)*size*.5
                w,h,d=(hi-lo)*size
                name=doc['materials'][b['material']].get('name','').lower()
                yield dict(entry=e,key=[i,j],name=name,n=v['count'],x=x,y=y,z=z,w=w,h=h,d=d)


def select(code,items):
    npc=code.startswith('npc')
    j1=code.startswith('J1-')
    eyes=[]
    for t in items:
        if npc:
            if 'eyeball' in t['name']:
                eyes.append(t)
        elif (t['z']>800 and abs(t['x'])<12 and 60<t['w']<175 and
              14<t['h']<52 and 10<t['d']<54 and t['y']>10 and t['n']>=160):
            eyes.append(t)
    if not eyes:
        # Head components only. There is no usable pair of eyes for alignment.
        # Capture these separately without fitting, inventing eyes or borrowing a face.
        targets={'J1-a10_0826':(2757,0),'J2-a01_2067':(11224,3),
                 'J2-a01_2075':(2076,12),'npc200_00':(2702,3)}
        if code in targets:
            return [next(t for t in items if (t['n'],t['key'][0])==targets[code])],None
        return [],None
    # Cornea and highlight layers are almost coincident with the eyeball.
    # The compact sphere has a smaller diameter. Keep the first on ties.
    def rank(t):
        return (t['n'] not in (1156,1158,1184,2052,362,548,1092,1026),t['key'])
    eye=min(eyes,key=rank)
    if code=='J2-a01_0595':
        # Mesh 1 is a helmet with an open visor. Mesh 11 is the skin.
        return [next(t for t in items if t['key']==[11,0] and t['n']==5454)],eye
    if code=='J1-a10_0856':
        # Two singly textured eyes. The combined primitive is a transparent shell.
        eye=next(t for t in items if t['entry']==eye['entry'] and t['key']==[0,0])
        eye['other']=[1,0]
    found=[]
    for t in items:
        if npc and 'skin' in t['name'] and abs(t['x'])<25 and abs(t['z']-eye['z'])<160:
            return [t],eye
        if (t['n']<1100 or t['w']<65 or t['w']>462 or t['h']<140 or t['h']>610
                or t['d']<85 or abs(t['x'])>65 or t['y']+t['d']/2<eye['y']+12
                or abs(t['z']-eye['z'])>t['h']*.5-30):
            continue
        score=abs(t['n']-(2830 if j1 else 5360))/550+abs(t['w']-195)/130
        if not j1 and 8800<t['n']<10900 and 0<eye['key'][0]-t['key'][0]<=3:
            score-=16
        if t['entry']!=eye['entry']:
            score+=12
        if j1 and abs(t['x'])>22 and t['n'] in range(1200,1700):
            score-=5
        found.append((score,t))
    if not found:
        return [],eye
    t=min(found,key=lambda row:row[0])[1]
    skin=[t]
    if code=='J1-a10_0858':
        skin=[v for _,v in found if v['entry']==t['entry'] and v['key'][0] in (2,3)]
    elif j1 and abs(t['x'])>22:
        skin=[v for _,v in found if v['entry']==t['entry'] and
              abs(v['n']-t['n'])<15 and abs(abs(v['x'])-abs(t['x']))<2]
    return skin,eye


def scan():
    out=directory()
    out.mkdir()
    records,sha=entries()
    files={}
    rows=[]
    for r in records:
        for s in r['models']:
            errors=[]
            for file in s['files']:
                name=file['path']
                try:
                    path=local(name)
                    with path.open('rb') as f:
                        digest=hashlib.file_digest(f,'sha256').hexdigest()
                    files[name]=digest
                    if digest!=file['sha256'] or file['bytes']!=path.stat().st_size:
                        errors.append(name)
                except OSError as exc:
                    errors.append(str(exc))
            row=dict(id=r['id'],slot=s['slot'],files=len(s['files']),entries=len(s['entries']),
                     group=r['identityGroup'],errors=errors)
            if not errors:
                try:
                    items=list(parts(s))
                    skin,eye=select(r['id'],items)
                    row.update(parts=len(items),skin=skin,eye=eye)
                except Exception as exc:
                    errors.append(repr(exc))
            rows.append(row)
    data=dict(catalog=sha,files=files,rows=rows)
    (out/'inventory.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
    print(len(records),len(rows),sum(r['entries'] for r in rows),len(files),
          sum(bool(r['errors']) for r in rows),'errors',flush=True)
    print('no pair',[(r['id'],r['slot']) for r in rows if not r.get('skin') or not r.get('eye')])

if __name__=='__main__':
    scan()
