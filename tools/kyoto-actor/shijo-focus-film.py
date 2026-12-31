"""Assemble the fixed-clock R78 street captures, retaining measured angles."""
import json
import math
from pathlib import Path
import subprocess
import sys

import imageio_ffmpeg

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]/'ResourceLibrary/characters/studies/kyoto-cast-local/r78'
OUT = ROOT/'注视'
FF = imageio_ffmpeg.get_ffmpeg_exe()
MODES = ['eyes','head','torso','body']


def assemble(work, names, labels, output, voiced):
    count = 170 if voiced else 130
    args = [FF,'-v','error','-n']
    filters = []
    angles = []
    for i,(name,label) in enumerate(zip(names,labels,strict=True)):
        path = work/(name+'.mp4')
        states = json.loads(path.with_suffix('.json').read_bytes())
        assert len(states)==count
        assert imageio_ffmpeg.count_frames_and_secs(str(path))==(count,count/25)
        if voiced:
            assert all(s['time']==j/25 for j,s in enumerate(states[:135]))
            assert all('time' not in s for s in states[135:])
        elif name=='body':
            assert any(s['motion']=='转身' for s in states)
        else:
            for layer in MODES[MODES.index(name)+1:]:
                assert max(abs(s['focus'][layer]['yaw']) for s in states)<.002
        for state in states:
            angles.append([round(math.degrees(state['focus'][part]['yaw']),1) for part in MODES])
        args+=['-threads','1','-i',str(path)]
        if voiced:
            args+=['-i',str(ROOT/'voice'/('zh-'+name+'.mp3'))]
            filters.append(f'[{2*i+1}:a]aresample=48000,apad,atrim=end_sample={count*1920},asetpts=PTS-STARTPTS[a{i}]')
        src=i*2 if voiced else i
        filters.append(f'[{src}:v]setpts=PTS-STARTPTS,pad=iw:ih+56:0:0:0x101b19,'+
                       r"drawtext=fontfile='C\:/Windows/Fonts/msyh.ttc':fontsize=26:fontcolor=0xefce97:"+
                       f"x=(w-tw)/2:y=h-46:text='{label}'[v{i}]")
    n=len(names)
    filters.append(''.join(f'[v{i}]' for i in range(n))+f'concat=n={n}:v=1:a=0,settb=1/25,setpts=N[v]')
    if voiced:
        filters.append(''.join(f'[a{i}]' for i in range(n))+f'concat=n={n}:v=0:a=1[a]')
    dest=OUT/(output+'.mp4')
    args+=['-filter_complex_threads','3','-filter_complex',';'.join(filters),'-map','[v]']
    if voiced:
        args+=['-map','[a]','-c:a','aac','-b:a','112k']
    subprocess.run(args+['-r','25','-fps_mode','cfr','-c:v','libx264','-crf','16','-threads','4','-pix_fmt','yuv420p',
                         '-preset','fast','-movflags','+faststart',str(dest)],check=True)
    assert imageio_ffmpeg.count_frames_and_secs(str(dest))==(count*n,count*n/25)
    return angles


if __name__=='__main__':
    work=Path(sys.argv[1])
    OUT.mkdir(exist_ok=True)
    layers=assemble(work,MODES,['01   仅眼睛','02   眼睛与头颈','03   带动上身','04   全身转向'],'分层注视',False)
    talk=assemble(work,['warm','care','angry'],['含笑   ·   招呼客人','担心   ·   问候客人','带怒   ·   追问布钱'],'对话眼神',True)
    html=(HERE/'shijo-focus-film.html').read_text(encoding='utf8')
    (OUT/'注视评阅.html').write_text(html.replace('__ANGLES__',json.dumps([layers,talk],separators=(',',':'))),encoding='utf8')
