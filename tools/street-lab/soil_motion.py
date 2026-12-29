"""Measure motion on the built street using the same terrain samples as gameplay."""
import hashlib,json,subprocess,sys
from pathlib import Path
import numpy as np
import cv2
from metrics import tracked_regions,log,image

def ground_motion(page,imprint=False):
    # The game's local lock and the study build script both provide a module
    # named 'build'. Load the assembly helpers by path to avoid import ambiguity.
    import importlib.util
    spec=importlib.util.spec_from_file_location('study_build',Path(__file__).with_name('build.py'))
    assembly=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(assembly)
    from district import deepen
    from machiya import renovate
    from soil import resurface
    terrain=assembly.locked_engine(assembly.GAME,'terrain')['terrain']
    js=assembly.pc.read('site.js')
    for edit in [deepen,renovate]:
        js=edit('site.js',js,assembly.patch,assembly.local)
    zones={'bank':(-1.12,-.91),'rim':(-.79,-.58),'clay':(-.27,-.025),'wheel':(.16,.36)}
    points={k:np.stack(np.meshgrid(np.linspace(u,v,28),np.linspace(-34.61,-33.78,78)),axis=-1).reshape(-1,2)
            for k,(u,v) in zones.items()}
    out={}
    reference,trial=('r10','r11c') if imprint else ('r9','r10')
    for key,file in [(reference,assembly.PC/'daylight'/reference/'Town.html'),(trial,page)]:
        if key=='r10':
            js=resurface('site.js',js,assembly.patch,assembly.local)
        if key=='r11c':
            from imprint import stamp
            js=stamp('site.js',js,assembly.patch,assembly.local)
        cert=json.loads(file.with_suffix('.json').read_bytes())
        series=key+'-soil'
        capture=log(series)
        assert capture['sha']==cert['sha256']==assembly.sha(file)
        assert hashlib.sha256((js+'\n').encode()).hexdigest()==cert['sections']['site']['sha256']
        script=terrain.replace('export ','')+'\nconst modules={"/astra/terrain.js":{createHeightField}};\n'+js+"""
const bed=modules['./site.js'].streetBed(a=>a)
const v=new Float32Array(bed.mesh,8,193*1057*9)
const samples=Array.from({length:193*1057},(_,i)=>v[i*9+2])
const points="""+json.dumps(np.concatenate(list(points.values())).tolist())+"""
process.stdout.write(JSON.stringify([samples,points.map(([x,y])=>bed.height(x,y))]))
"""
        heights,z=json.loads(subprocess.check_output(['node','-'],input=script.encode()))
        if key==reference:base=np.array(heights)
        else:
            delta=(np.array(heights)-base)*1000
            out['bed']={'count':int(len(delta)),'changed':int(np.count_nonzero(delta)),
                        'minMM':float(delta.min()),'maxMM':float(delta.max())}
        shots=[capture['shots']['move'+str(i)] for i in range(12)]
        assert all(s['frames']==shots[0]['frames']+i for i,s in enumerate(shots))
        assert capture['viewport']==dict(width=1280,height=720)
        def project(s,p):
            y,t=s['yaw'],s['pitch']
            f=np.array([np.cos(y)*np.cos(t),np.sin(y)*np.cos(t),np.sin(t)])
            r=np.array([np.sin(y),-np.cos(y),0])
            d=p-s['eye']
            return np.stack([d@r,-d@np.cross(r,f)],axis=1)*(1280*capture['poses']['shop']['lens']/36)/(d@f)[:,None]+[639.5,359.5]
        tracks={}
        for (area,xy),heights in zip(points.items(),np.split(np.array(z),len(points))):
            p=np.column_stack((xy,heights))
            tracks[area]=np.array([project(s,p) for s in shots])
        frames=[cv2.cvtColor(image(series,'move'+str(i)),cv2.COLOR_BGR2GRAY) for i in range(12)]
        out[key]=tracked_regions(frames,tracks)
    return out
