"""Compare the same silent 25 fps conversation with two dispositions."""
from pathlib import Path
from itertools import groupby
import json
import subprocess
import sys

import imageio_ffmpeg

work = Path(sys.argv[1])
dest = Path(__file__).resolve().parents[2]/'ResourceLibrary/characters/studies/kyoto-cast-local/r71/持续对话'
ff = imageio_ffmpeg.get_ffmpeg_exe()
inputs, graph, tracks = [], [], []
for i,(key,name) in enumerate([('warm','含笑'),('angry','带怒')]):
    clip = work/(key+'.mp4')
    assert imageio_ffmpeg.count_frames_and_secs(str(clip)) == (350,14)
    frames = json.loads(clip.with_suffix('.json').read_bytes())
    assert len(frames)==350
    assert all(f['status'].startswith(name) for f in frames[:310])
    assert all(f['smile']>.5 if i==0 else f['frown']>.8 for f in frames[25:310])
    assert frames[-1]['smile']+frames[-1]['frown']<.005
    tracks.append([(f['motion'],f['jaw'],f['blink']) for f in frames])
    inputs += ['-i',str(clip)]
    graph.append(f'[{i}:v]pad=724:780:2:76:0x101a19,'+
                 r"drawtext=fontfile='C\:/Windows/Fonts/msyh.ttc':fontsize=35:y=14:"+
                 f"x=(w-tw)/2:fontcolor=0xf1d49b:text='{name}'[v{i}]")
assert tracks[0]==tracks[1]
segments = [(status,len(list(g))) for status,g in groupby(frames,lambda f:f['status'])]
assert [s[0] for s in segments]==['带怒倾听','带怒说话','带怒倾听','带怒说话','带怒倾听','静候']
assert max(f['jaw'] for f in frames[160:180])==0 and max(f['jaw'] for f in frames)>.55
graph.append('[v0][v1]hstack=inputs=2,pad=iw:848:0:0:0x101a19')
start=0
for status,count in segments:
    label = status[2:] if status!='静候' else '结束对话'
    graph[-1] += (r",drawtext=fontfile='C\:/Windows/Fonts/msyh.ttc':fontsize=32:y=791:"+
                  f"x=(w-tw)/2:fontcolor=0xe7ddca:text='{label}':enable='between(n,{start},{start+count-1})'")
    start+=count
graph[-1]+='[out]'
dest.mkdir(exist_ok=True)
out=dest/'含笑与带怒.mp4'
subprocess.run([ff,'-loglevel','error','-n',*inputs,'-filter_complex_threads','3',
                '-filter_complex',';'.join(graph),'-map','[out]','-an','-c:v','libx264',
                '-pix_fmt','yuv420p','-crf','16','-threads','4','-movflags','+faststart',str(out)],check=True)
assert imageio_ffmpeg.count_frames_and_secs(str(out))==(350,14)
(dest/'持续对话.html').write_bytes(Path(__file__).with_suffix('.html').read_bytes())
print(segments)
