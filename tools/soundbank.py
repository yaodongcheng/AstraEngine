"""Index a directory, optionally exporting normalized mono previews and a listening page."""
import argparse, hashlib, html, json, math, re
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.cluster.vq import kmeans2
from scipy.signal import resample_poly

def db(x):
    return round(20*math.log10(max(1e-8,float(x))),2)

def measure(x,sr):
    # Accumulate non-overlapping short-time spectra, including the last partial frame.
    n=1024
    frames=np.pad(x,(0,(-len(x))%n)).reshape(-1,n)
    spec=np.abs(np.fft.rfft(frames*np.hanning(n),axis=1)).mean(axis=0)
    freq=np.fft.rfftfreq(n,1/sr)
    spec/=max(1e-9,spec.sum())
    rms=np.sqrt(np.mean(x*x))
    peak=np.max(np.abs(x))
    start=int(np.argmax(np.abs(x)>=peak*.1))
    tail=x[start+sr//5:]
    return dict(seconds=round(len(x)/sr,4),peak=db(peak),rms=db(rms),
                centroid=round(float(spec@freq)),low=round(float(spec[freq<200].sum()),4),
                high=round(float(spec[freq>4000].sum()),4),onsetMs=round(start*1000/sr,1),
                tail=db(np.sqrt(np.mean(tail*tail)) if len(tail) else 0))

def convert(x,sr,path):
    g=math.gcd(sr,32000)
    x=resample_poly(x,32000//g,sr//g)
    x*=min(.84/max(1e-8,max(abs(x.min()),x.max())),.1/max(1e-8,np.sqrt(np.mean(x*x))))
    sf.write(path,x,32000,format='OGG',subtype='VORBIS')

def scan(root,out,license,pattern=None):
    out.mkdir(exist_ok=True,parents=True)
    rows=[]; seen={}; features=[]; good=[]; page=[]
    for p in sorted(root.rglob('*')):
        if p.suffix.lower() not in ('.wav','.ogg','.mp3','.flac','.fsb') or out in p.parents:continue
        name=p.relative_to(root).as_posix()
        digest=hashlib.sha256(p.read_bytes()).hexdigest()
        tags=re.findall('[一-鿿]+|[a-zA-Z]+',p.stem.lower())
        row=dict(path=name,sha256=digest,tags=tags,category=tags[0] if tags and len(tags[0])>1 else 'unknown')
        rows.append(row)
        if digest in seen:row['duplicate']=seen[digest]
        seen.setdefault(digest,name)
        if p.suffix.lower()=='.fsb':
            row['container']='FSB'
            continue
        try:
            with sf.SoundFile(p) as f:
                row.update(rate=f.samplerate,channels=f.channels,format=f.format,codec=f.subtype)
                x=f.read(dtype='float32',always_2d=True).mean(axis=1)
                sr=f.samplerate
            row.update(measure(x,sr))
            features.append([math.log1p(row['seconds']),row['rms'],row['peak']-row['rms'],row['centroid'],row['low'],row['high']])
            good.append(row)
            if pattern and re.search(pattern,name):
                preview=digest+'.ogg'
                convert(x,sr,out/preview)
                row['preview']=preview
                page.append(f'<p><audio controls preload="none" src="{preview}"></audio> {html.escape(name)}</p>')
        except (RuntimeError,ValueError) as e:row['error']=str(e)
    if good:
        a=np.array(features)
        _,ids=kmeans2(a/np.maximum(a.std(axis=0),1e-5),min(32,len(np.unique(a,axis=0))),minit='++',seed=27)
        for row,i in zip(good,ids):row['cluster']=int(i)
    (out/'index.json').write_text(json.dumps(dict(source=str(root),license=license,items=rows),ensure_ascii=False),encoding='utf8')
    (out/'listen.html').write_text('<meta charset=utf-8><h1>'+html.escape(license)+'</h1>'+''.join(page),encoding='utf8')
    print(len(rows),len(good),len(rows)-len(seen),len(page))

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('root',type=Path)
    ap.add_argument('out',type=Path)
    ap.add_argument('--license',required=True)
    ap.add_argument('--export',help='regex matching relative paths')
    args=ap.parse_args()
    scan(args.root.resolve(),args.out.resolve(),args.license,args.export)
