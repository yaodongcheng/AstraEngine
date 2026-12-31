"""Verify continuous address through the take and compose the R80 review."""
import json
from pathlib import Path
import subprocess
import sys

import imageio_ffmpeg

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]/'ResourceLibrary/characters/studies/kyoto-cast-local/r80'
OUT = ROOT/'持续注意'
FF = imageio_ffmpeg.get_ffmpeg_exe()
TAKES = [
    ('duo','warm','两人同框　·　招呼客人'),
    ('warm','warm','含笑　·　招呼客人'),
    ('care','care','担心　·　问候客人'),
    ('angry','angry','带怒　·　追问布钱'),
]


def make(work):
    args=[FF,'-v','error','-n']
    filters=[]
    for i,(key,mood,title) in enumerate(TAKES):
        data=json.loads((work/(key+'.json')).read_bytes())
        video=work/(key+'.mp4')
        assert imageio_ffmpeg.count_frames_and_secs(str(video))==(190,7.6)
        guest=data[0]['partner']
        assert len(data)==190 and guest
        for j,row in enumerate(data):
            assert row['guest']==row['partner']==guest and row['listener']=='静立'
            assert row.get('time')==(j/25 if j<135 else None)
            if j>=135:
                assert row['status'].endswith('倾听')
        assert any(row['status'].endswith('说话') for row in data[60:120])
        args+=['-threads','1','-i',str(video),'-i',str(ROOT/'voice'/('zh-'+mood+'.mp3'))]
        filters.append(f'[{2*i}:v]setpts=PTS-STARTPTS,pad=iw:ih+56:0:0:0x101b19,'+
                       r"drawtext=fontfile='C\:/Windows/Fonts/msyh.ttc':fontsize=26:fontcolor=0xefce97:"+
                       f"x=(w-tw)/2:y=h-46:text='{title}'[v{i}]")
        filters.append(f'[{2*i+1}:a]aresample=48000,apad,atrim=end_sample=364800,asetpts=PTS-STARTPTS[a{i}]')
    filters+=['[v0][v1][v2][v3]concat=n=4:v=1:a=0,settb=1/25,setpts=N[v]',
              '[a0][a1][a2][a3]concat=n=4:v=0:a=1[a]']
    OUT.mkdir(exist_ok=True)
    movie=OUT/'布店里的交谈.mp4'
    subprocess.run(args+['-filter_complex_threads','3','-filter_complex',';'.join(filters),
                         '-map','[v]','-map','[a]','-r','25','-fps_mode','cfr','-c:v','libx264',
                         '-crf','16','-threads','4','-pix_fmt','yuv420p','-preset','fast',
                         '-c:a','aac','-b:a','112k','-movflags','+faststart',str(movie)],check=True)
    assert imageio_ffmpeg.count_frames_and_secs(str(movie))==(760,30.4)
    (OUT/'持续注意.html').write_bytes(Path(__file__).with_suffix('.html').read_bytes())


if __name__=='__main__':
    make(Path(sys.argv[1]))
