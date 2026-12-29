"""Local Chrome captures of a real keypress. Retain raw frames and failures."""
from pathlib import Path
import sys,json,subprocess,hashlib,cv2
import numpy as np
base=Path(__file__).resolve().parent
pc=base.parents[1]/'ResourceLibrary/architecture/jp-sengoku/studies/pc-town/daylight'
root=Path(sys.argv[1]).resolve()
page=Path(sys.argv[2]).resolve()
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
versions={'r11c':sha(pc/'r11c/Town.html'),'r12f':sha(page)}
assert versions['r11c']=='2604dbdb59f72279745783258f2f0cb9f75b00303f11ceec17ec36060febcef7'
modes=dict(heel=22,wake=91,footfall=19,still=27,motion=40)
def path(key,mode):
    return root/(key+'-'+mode)
def log(key,mode):
    row=json.loads((path(key,mode)/'log.json').read_bytes())
    assert not row['errors'] and row['final'] and row['sha']==versions[key.replace('full','r')]
    assert ('&full' in row['url'])==key.startswith('full')
    return row
if '--capture' in sys.argv:
    pw=sys.argv[sys.argv.index('--capture')+1]
    root.mkdir(exist_ok=False,parents=True)
    for key in ['r11c','r12f','full12f']:
        for mode in (['heel','wake'] if key.startswith('full') else [*modes,'wetWalk']):
            flags=('&full' if key.startswith('full') else '')+('&street' if mode not in ('still','motion') else '')
            file=pc/'r11c/Town.html' if key=='r11c' else page
            subprocess.run(['node',base/'capture.cjs',pw,file,path(key,mode),mode,'4,8,1',flags],check=True)
def png(ref,mode,name):
    im=cv2.imread(str(path(ref,mode)/(name+'.png')))
    assert im is not None
    return im
def compare(ref,mode):
    a,b=log(ref,mode),log('r12f',mode)
    assert a['shots'].keys()==b['shots'].keys() and len(b['shots'])==modes[mode]
    for k in ['device','browser','msaa','layout','poses','viewport','triangles','extra','trade','terrainBytes']:
        assert a[k]==b[k],k
    if mode in ('heel','footfall','wake'):
        assert a['contacts']==b['contacts']==dict(mud=10,water=1,blocked=0)
    scores={}
    for name,x in a['shots'].items():
        y=b['shots'][name]
        for k in ['frames','actor','eye','camera','pitch','yaw','sun','climate','light','tri','full']:
            assert x[k]==y[k],(name,k)
        for r in (x,y):assert r['tri']==r['full'] and r['nearFallback']==r['missing']==r['fetching']==0
        if mode=='wake' and name.startswith('phase'):
            assert y['frames']==b['shots']['mud5']['frames']+int(name[5:])
        diff=cv2.absdiff(png(ref,mode,name),png('r12f',mode,name))
        scores[name]=dict(pixels=int(np.count_nonzero(diff.max(axis=2))),maximum=int(diff.max()))
    print(ref,mode,len(scores),sum(x['pixels'] for x in scores.values()),max(x['maximum'] for x in scores.values()))
    return scores
def perf(key):
    d=log(key,'wetWalk')
    assert all(not(v[7] or v[8]) for v in d['live'])
    x=np.array([v[2:5] for v in d['live']],float)
    return dict(samples=len(x),contacts=d['contacts'],frameCpuGpu=np.percentile(x,[50,95,100],axis=0).round(4).tolist())
def video():
    import imageio_ffmpeg
    # One encoded stream for synchronized playback. No light, colour or time adjustment.
    cmd=[imageio_ffmpeg.get_ffmpeg_exe(),'-n','-loglevel','error','-f','rawvideo','-s','1200x368',
         '-pix_fmt','bgr24','-r','60','-i','-','-an','-c:v','libx264','-preset','fast','-crf','10',
         '-pix_fmt','yuv420p','-movflags','+faststart',str(root/'water.mp4')]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as enc:
        for t in range(1,85):
            enc.stdin.write(np.hstack([png(k,'wake','phase'+str(t))[352:720,386:986] for k in versions]).tobytes())
    assert enc.returncode==0
    template=(base/'wake_review.html').read_text('utf8')
    with (root/'index.html').open('x',encoding='utf8') as out:
        out.write(template.replace('ENTRY',page.as_uri()+'?street&amp;clean&amp;light=0'))
if '--video' in sys.argv:video()
if '--video-only' in sys.argv:sys.exit()
d=log('r12f','wake')['shots']
repeat=[]
for k in [*versions,'full12f']:
    for i in range(1,16):
        a,b=f'splash{i}',f'phase{i*5}'
        x,y=log(k,'heel')['shots'][a],log(k,'wake')['shots'][b]
        assert all(x[f]==y[f] for f in ('frames','eye','actor','pitch','yaw','sun','tri','climate'))
        diff=cv2.absdiff(png(k,'heel',a),png(k,'wake',b))
        if diff.any():repeat.append(dict(key=k,frame=i,pixels=int(np.count_nonzero(diff.max(axis=2))),maximum=int(diff.max())))
assert d['after']['wake']['lifts']==d['after']['wake']['impacts']==1
assert not d['after']['wake']['active']
assert max(x['wake']['drops'] for x in d.values())>0
report=dict(sha=versions,repeatFailures=repeat,sets={m:compare('r11c',m) for m in modes},
            full={m:compare('full12f',m) for m in ['heel','wake']},perf={k:perf(k) for k in versions})
print(report['perf'])
with (root/'audit.json').open('x') as file:json.dump(report,file,indent=2)
assert not repeat, f'Nonidentical repeat frames: {repeat}'
