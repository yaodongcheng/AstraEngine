"""Compute corresponding barrel samples, route/pose parity and inclusive timing distributions."""
import json,sys
from pathlib import Path
import cv2
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from motion_review import tracked_regions

root=Path(sys.argv[1])
def log(name):
    return json.loads((root/name/'log.json').read_bytes())
def image(series,k):
    a=cv2.imread(str(root/series/(k+'.png')))
    if a is None: raise ValueError((series,k))
    return a
def barrel(name):
    shots=log(name)['shots']
    assert len(shots)==40
    # Upper right cask, model 124, rotated -90 degrees. Avoid the outer
    # rim and inter-cask occlusion, sample the visible curved front.
    def strip(heights, radius):
        z,theta=np.meshgrid(heights,np.linspace(-.98,.79,48))
        return np.column_stack([(-6.405+radius*np.cos(theta)).ravel(),
                               (-72.77+radius*np.sin(theta)).ravel(),z.ravel()])
    pts={'upper':strip(1.105+.8*1.05+np.arange(0,.05,.009),.51),
         'lower':strip(1.105+.16*1.05+np.arange(0,.05,.009),.51),
         'staves':strip(np.arange(1.375,1.88,.021),.5),
         'body':strip(np.arange(1.13,2.14,.018),.5)}
    def project(s,p):
        y,t=s['yaw'],s['pitch']
        f=np.array([np.cos(y)*np.cos(t),np.sin(y)*np.cos(t),np.sin(t)])
        r=np.array([np.sin(y),-np.cos(y),0])
        d=p-s['eye']
        return np.stack([d@r,-d@np.cross(r,f)],axis=1)*(1280*16/36)/(d@f)[:,None]+[639.5,359.5]
    images=[cv2.cvtColor(image(name,k),cv2.COLOR_BGR2GRAY) for k in shots]
    tracks={key:np.array([project(s,p) for s in shots.values()]) for key,p in pts.items()}
    return {phase:tracked_regions(images[i:j],{k:v[i:j] for k,v in tracks.items()})
            for phase,i,j in [('static',0,4),('yaw',3,16),('lateral',15,28),('forward',27,40),('all',0,40)]}
def distribution(numbers):
    a=np.array([x for x in numbers if x is not None])
    if not len(a): return None
    return [round(float(x),4) for x in np.percentile(a,[50,95,99,100])]
def perf(name):
    a=log(name)
    rows=[t for r in a['routes'] for t in r['track']]
    assert not a['errors'] and all(t[9]==t[10] and not t[11] and not t[12] for t in rows)
    return dict(sha=a['sha'],first=a['final']['perf']['firstMs'],n=len(rows),
                **{k:distribution(t[i] for t in rows) for k,i in [('frame',14),('cpu',15),('gpu',16),('calls',17),('heap',18),('model',13)]},
                above33=sum(t[14]>33.34 for t in rows),heapPeak=a['final']['perf']['heapPeak'],
                endHeap=a['final']['heap'],end=a['final']['resident'],stream=a['final']['stream'] if 'stream' in a['final'] else None,
                legs=[[r['key'],min(t[13] for t in r['track']),max(t[13] for t in r['track']),r['track'][-1][13]] for r in a['routes']])
def compare(mode,ref,trial):
    prefix='sync-' if mode=='route' else ''
    x,y=prefix+ref+'-'+mode,prefix+trial+'-'+mode
    a,b=log(x),log(y)
    assert a['shots'].keys()==b['shots'].keys() and not a['errors'] and not b['errors']
    assert len(a['shots'])==dict(still=27,route=20,motion=40,run=14,bay=18,cross=15)[mode]
    assert all(a[k]==b[k] for k in ('layout','msaa','poses','device','browser','viewport','triangles'))
    if mode in ('route','run','bay'):
        assert len(a['routes'])==dict(route=3,run=1,bay=2)[mode]
        for l,r in zip(a['routes'],b['routes'],strict=True):
            for t,u in zip(l['track'],r['track'],strict=True):
                assert t[:13]==u[:13] and t[21]==u[21] and t[9]==t[10] and t[11:13]==[0,0],(t,u)
    out=root/(ref+'-diff-'+mode)
    out.mkdir()
    result={}
    for k,s in a['shots'].items():
        t=b['shots'][k]
        for field in ['frames','sun','climate','light','eye','pitch','yaw','camera','tri','full','missing','nearFallback','fetching','actor']:
            assert s[field]==t[field],(k,field,s[field],t[field])
        a1,b1=image(x,k),image(y,k)
        d=cv2.absdiff(a1,b1)
        assert cv2.imwrite(str(out/(k+'.png')),d)
        result[k]=dict(mean=round(float(d.mean()),4),peak=int(d.max()),changed=int(np.count_nonzero(d.max(axis=2))))
    return result

if __name__=='__main__':
    trial=sys.argv[2]
    for action in sys.argv[3:]:
        if action=='motion': result={n:barrel(n+'-motion') for n in ['base',trial]}
        elif action=='perf': result={n:perf(n+'-perf') for n in ['base',trial,'resident']}
        else:
            ref,mode=action.split('-')
            result=compare(mode,ref,trial)
            print(action,len(result),sum(i['changed'] for i in result.values()))
        with (root/(action+'.json')).open('x') as f: json.dump(result,f,indent=2)
