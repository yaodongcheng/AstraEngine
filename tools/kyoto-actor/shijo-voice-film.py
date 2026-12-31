"""Join recorded portraits to the exact MP3s used by the scene."""
import json
from pathlib import Path
import subprocess
import sys
import imageio_ffmpeg

LINES=[
 ('zh-warm','中文 · 含笑','你来啦！快进来看看，这匹布我特意给你留着呢。',''),
 ('ja-warm','日文 · 含笑','いらっしゃい！あなたのために取っておいたの。','欢迎光临！我特意给你留着呢。'),
 ('zh-care','中文 · 担心','你怎么了？脸色这么差，先坐下歇一会儿吧。',''),
 ('ja-care','日文 · 担心','どうしたの？大丈夫？少し休んでいって。','怎么了？没事吧？先歇一会儿吧。'),
 ('zh-angry','中文 · 带怒','你给我站住！上回的布钱，你还没付呢！',''),
 ('ja-angry','日文 · 带怒','ちょっと待って！まだお金を払ってないでしょう！','等一下！你还没付钱吧！')]

def label(text,y,font='msyh',size=24,color='f8eddd'):
    return (rf",drawtext=fontfile='C\:/Windows/Fonts/{font}.ttc':fontsize={size}:"
            f"fontcolor=0x{color}:x=(w-tw)/2:y={y}:text='{text}'")

def compare(ff,root,movie,baseline=None):
    previous=root.parent/('r74' if baseline else 'r72')
    for k,*_ in LINES:
        assert (previous/'voice'/(k+'.mp3')).read_bytes()==(root/'voice'/(k+'.mp3')).read_bytes()
    old=baseline or previous/'中日文对话'/movie.name
    length=(1020,40.8) if baseline else (810,32.4)
    assert imageio_ffmpeg.count_frames_and_secs(str(old))==length
    graph=[]
    titles=['R74   原版','R75   自然收口'] if baseline else ['R72   通用识别',root.name.upper()+'   分语言口型']
    for i,title in enumerate(titles):
        graph.append(f'[{i}:v]drawbox=x=0:y=0:w=iw:h=60:c=0x101a19:t=fill'+
                     label(title,12,size=26,color='efce97')+f'[v{i}]')
    graph.append('[v0][v1]hstack=inputs=2,drawbox=x=719:y=0:w=2:h=ih:c=0x101a19:t=fill[v]')
    out=movie.with_name('口型对照.mp4')
    subprocess.run([ff,'-loglevel','error','-n','-i',str(old),'-i',str(movie),
                    '-filter_complex_threads','3','-filter_complex',';'.join(graph),'-map','[v]',
                    '-map','1:a','-r','25','-c:v','libx264','-threads','4','-crf','16',
                    '-preset','fast','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',str(out)],check=True)
    assert imageio_ffmpeg.count_frames_and_secs(str(out))==length

def compose(ff,work,root,movie,frames):
    args=[ff,'-loglevel','error','-n']
    graph=[]
    for i,(k,name,text,translation) in enumerate(LINES):
        video=work/(k+'.mp4')
        audio=root/'voice'/(k+'.mp3')
        states=json.loads(video.with_suffix('.json').read_bytes())
        assert imageio_ffmpeg.count_frames_and_secs(str(video))==(frames,frames/25)
        assert len(states)==frames and all(f['time']==j/25 for j,f in enumerate(states[:135]))
        assert all('time' not in f and f['status'].endswith('倾听') for f in states[135:])
        assert all(f['status'].startswith(name[-2:]) for f in states)
        assert states[0]['jaw']==states[-1]['jaw']==0
        args+=['-threads','1','-i',str(video),'-i',str(audio)]
        frame=f'[{2*i}:v]setpts=PTS-STARTPTS,pad=720:872:0:60:0x101a19'+label(name,13,size=26,color='efce97')
        frame+=label(text,775 if translation else 795,'msgothic' if translation else 'msyh')
        if translation:
            frame+=label(translation,817,size=21,color='c3d3c9')
        graph.append(frame+f'[v{i}]')
        graph.append(f'[{2*i+1}:a]aresample=48000,apad,atrim=end_sample={frames*1920},asetpts=PTS-STARTPTS[a{i}]')
    graph.append(''.join(f'[v{i}]' for i in range(6))+'concat=n=6:v=1:a=0,settb=1/25,setpts=N[v]')
    graph.append(''.join(f'[a{i}]' for i in range(6))+'concat=n=6:v=0:a=1[a]')
    subprocess.run(args+['-filter_complex_threads','3','-filter_complex',';'.join(graph),
        '-map','[v]','-map','[a]','-r','25','-fps_mode','cfr','-c:v','libx264','-pix_fmt','yuv420p','-crf','16',
        '-threads','4','-preset','fast','-c:a','aac','-b:a','112k','-movflags','+faststart',str(movie)],check=True)
    assert imageio_ffmpeg.count_frames_and_secs(str(movie))==(6*frames,6*frames/25)

def make(work,revision):
    assert revision in ('r72','r73','r74','r75')
    root=Path(__file__).resolve().parents[2]/'ResourceLibrary/characters/studies/kyoto-cast-local'/revision
    dest=root/'中日文对话'
    dest.mkdir(exist_ok=True)
    ff=imageio_ffmpeg.get_ffmpeg_exe()
    frames=170 if revision=='r75' else 135
    movie=dest/'布店的客人.mp4'
    compose(ff,work,root,movie,frames)
    if revision=='r75':
        old=work/'old'/'baseline.mp4'
        compose(ff,work/'old',root.parent/'r74',old,frames)
        compare(ff,root,movie,old)
    if revision in ('r73','r74'):
        compare(ff,root,movie)
    page=Path(__file__).with_suffix('.html').read_text(encoding='utf8')
    page=page.replace('__REVISION__',revision.upper())
    page=page.replace('__SECONDS__',str(frames/25)).replace('__TOTAL__',str(6*frames/25))
    (dest/'中日文对话.html').write_text(page.replace('__LINES__',json.dumps(LINES,ensure_ascii=False)),encoding='utf8')

if __name__=='__main__':
    make(Path(sys.argv[1]),sys.argv[2] if len(sys.argv)>2 else 'r72')
