"""Local, self-contained timing chart. Keep the clocked image comparison separate."""
from pathlib import Path
import sys,json,hashlib
import numpy as np
import cv2

root=Path(sys.argv[1])
ids=['r18f','r19e']
def read(name):
    return json.loads((root/name).read_bytes())
def png(tag,k):
    return cv2.imdecode(np.frombuffer((root/(tag+'-zip-seam')/(k+'.png')).read_bytes(),np.uint8),cv2.IMREAD_COLOR)
def stats(rows):
    dt=np.asarray([v[1] for v in rows],float)
    return dict(frames=len(rows),fps=len(dt)*1000/sum(dt),p95=float(np.percentile(dt,95)),peak=float(max(dt)),slow=int(sum(dt>17)),dt=dt.round(2).tolist())
series=[]
for tag in ids:
    turns=read('repeat-'+tag+'.json')
    view=read(tag+'-zip-seam/log.json')
    assert len(turns)==6 and len(view['frames'])==17 and not view['errors']
    sha=view['sha']
    assert sha==hashlib.sha256(Path(view['file']).read_bytes()).hexdigest()
    assert all(d['sha']==sha and not d['missing'] and abs(d['distance']-56)<2 for d in turns)
    for d in turns:
        assert d['dev']==view['info']['device']
        assert d['frames']==sum(map(len,d['rows']))
    runs=[stats(sum(d['rows'],[])) for d in turns]
    total=stats([r for d in turns for stage in d['rows'] for r in stage])
    total['distance']=sum(d['distance'] for d in turns)
    dist=read('district-'+tag+'.json')
    assert dist['sha']==sha and not dist['errors']
    trips=[]
    for d in dist['trips']:
        assert not d['missing']
        t=stats(d['rows'])
        t['distance']=d['distance']
        t['elapsedFPS']=(len(d['rows'])-1)*1000/(d['rows'][-1][-1]-d['rows'][0][-1])
        t['swaps']=d['rows'][-1][14]
        trips.append(t)
    series.append(dict(tag=tag,sha=sha,total=total,runs=runs,trips=trips))
    print(tag,'total',round(total['fps'],3),total['p95'],total['peak'],total['slow'],total['frames'])
    for t in trips:print(t['distance'],round(t['fps'],2),round(t['elapsedFPS'],2),t['peak'],t['swaps'])
a,b=[read(v+'-zip-seam/log.json') for v in ids]
assert a['info']==b['info'] and a['browser']==b['browser']
checks=[]
for k,p in a['frames'].items():
    q=b['frames'][k]
    for name in ('eye','sun','pitch','yaw','climate','missing','nearFallback','tri'):
        assert p[name]==q[name],(k,name)
    diff=cv2.absdiff(*(png(v,k) for v in ids)).max(axis=2)
    checks.append(dict(key=k,changed=int((diff!=0).sum()),above3=int((diff>3).sum()),peak=int(diff.max()),frames=[p['frames'],q['frames']],work=q.get('work')))
additional=[]
for r in read('route.json'):
    assert r['sha']==series[ids.index(r['id'])]['sha']
    additional.append([r['id'],r['fps'],r['peak']])
foot=[[t['point'],t['fps'],t['max']] for t in read('foot-r19e.json')['trips']]
out=dict(series=series,seams=checks,additional=additional,foot=foot)
text=json.dumps(out,ensure_ascii=False)
with (root/'speed.json').open('x',encoding='utf8') as f:f.write(text)
with (root/'speed.html').open('x',encoding='utf8') as f:
    f.write(Path(__file__).with_name('speed.html').read_text('utf8').replace('/*DATA*/',text))
