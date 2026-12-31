"""Assemble fixed-clock portraits for a single performance or a paired review."""
import json
import re
import shutil
from pathlib import Path
import subprocess
import sys

import imageio_ffmpeg

work=Path(sys.argv[1])
rev=sys.argv[2] if len(sys.argv)>2 else 'r69'
if not re.fullmatch(r'r\d+[a-z]?',rev):
    raise ValueError('revision')
single=rev.startswith('r69')
mouth=rev.startswith('r68') or single
eyes=rev.startswith('r67')
base='r67c' if mouth else 'r66b' if eyes else 'r65'
scale=2 if mouth else 1
dest=Path(__file__).resolve().parents[2]/'ResourceLibrary/characters/studies/kyoto-cast-local'/rev/'表情对照'
dest.mkdir(exist_ok=True)
ff=imageio_ffmpeg.get_ffmpeg_exe()
items=[]
tracks=[(28,'释然'),(12,'礼貌笑'),(6,'大笑'),(9,'吃痛')] if eyes else [(28,'释然'),(6,'大笑'),(12,'礼貌笑')]
if mouth:
    tracks=[(6,'大笑')]
for k in (1,0,3,2,4,5):
    for i,label in tracks:
        name=f'{k}-{i}.mp4'
        files=[]
        for version in ([rev] if single else [base,rev]):
            p=work/version/name
            frames=json.loads(p.with_suffix('.json').read_bytes())
            assert len(frames)==60 and all(f['status']==label for f in frames)
            if single:
                jaw=[f['jaw'] for f in frames]
                peak=jaw.index(max(jaw))
                assert jaw[0]==jaw[-1]==0 and jaw[peak]>.9
                assert jaw[:peak+1]==sorted(jaw[:peak+1])
                assert jaw[peak:]==sorted(jaw[peak:],reverse=True)
            elif mouth:
                if version==base:
                    previous=frames
                else:
                    assert frames==previous, 'Only geometry should change in the laugh comparison'
            assert imageio_ffmpeg.count_frames_and_secs(str(p))==(60,2.4)
            files+=['-i',str(p)]
        cmd=[ff,'-loglevel','error','-n']
        person=['成年男','成年女','老爷爷','老婆婆','男童','女童'][k]
        graph=f"[0:v][1:v]hstack=inputs=2,drawbox=x={359*scale}:y=0:w={2*scale}:h={352*scale}:color=0x101a19:t=fill"
        if single:
            shutil.copyfile(work/rev/name,dest/name)
        elif not (dest/name).exists():
            subprocess.run(cmd+files+['-filter_complex',graph,'-an','-c:v','libx264','-preset','fast',
                '-threads','3','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',str(dest/name)],check=True)
        assert imageio_ffmpeg.count_frames_and_secs(str(dest/name))==(60,2.4)
        items.append((name,person,label))

inputs=[]
graph=[]
for j,(name,person,label) in enumerate(items):
    inputs+=['-threads','1','-i',str(dest/name)]
    heading=f'{person}  ·  {label}' if single else f'{base.capitalize()}   原版　　　　 {person}  ·  {label} 　　　　{rev.capitalize()}   本轮'
    graph.append(f"[{j}:v]pad=iw:{400*scale}:0:{48*scale}:0x101a19,"
        rf"drawtext=fontfile='C\:/Windows/Fonts/msyh.ttc':fontsize={20*scale}:y={10*scale}:x=(w-tw)/2:"
        f"fontcolor=0xf1d49b:text='{heading}'[v{j}]")
graph.append(''.join(f'[v{j}]' for j in range(len(items)))+f'concat=n={len(items)}:v=1:a=0[out]')
movie=dest/'六人连播.mp4'
if not movie.exists():
    subprocess.run(cmd+inputs+['-filter_complex_threads','3','-filter_complex',';'.join(graph),
        '-map','[out]','-an','-c:v','libx264','-threads','3','-preset','fast','-crf','16',
        '-pix_fmt','yuv420p','-movflags','+faststart',str(movie)],check=True)
assert imageio_ffmpeg.count_frames_and_secs(str(movie))==(60*len(items),60*len(items)/25)
page=Path(__file__).with_suffix('.html').read_text(encoding='utf8')
page=page.replace('R66b',rev.capitalize()).replace('R65',base.capitalize())
page=page.replace('const eyeReview=false','const eyeReview='+str(eyes).lower())
page=page.replace('const mouthReview=false','const mouthReview='+str(mouth).lower())
if single:
    page=page.replace('const singleLaugh=false','const singleLaugh=true').replace('playsinline loop','playsinline')
(dest/'眉眼之间.html').write_text(page,encoding='utf8')
print(movie, movie.stat().st_size)
