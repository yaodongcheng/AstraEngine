"""Assemble the 30 muted recordings from the local portrait review. No network inputs."""
import json
from pathlib import Path
import re
import subprocess
import sys
import imageio_ffmpeg

def playlist(names):
    rows = ['悲伤 落寞 不适 吃痛 疲倦 眩晕', '生气 烦躁 嫌弃 厌恶 怀疑 严肃',
            '惊讶 紧张 困惑 好奇 思索 专注', '羞怯 尴尬 噘嘴 乖巧 俏皮 得意',
            '平静 出神 开心 礼貌笑 大笑 释然']
    order = [names.index(label) for row in rows for label in row.split()]
    assert sorted(order) == list(range(len(names)))
    return order

def compare(ff, dest, names, changed):
    previous = dest.parents[1]/'r69'/'表情实测'
    inputs, graph = [], []
    for j,i in enumerate(changed):
        for folder in (previous,dest):
            p = folder/f'演示{i+1:02}.mp4'
            assert imageio_ffmpeg.count_frames_and_secs(str(p)) == (60,2.4)
            frames = json.loads(p.with_suffix('.json').read_bytes())
            assert len(frames)==60 and all(f['status']==names[i] for f in frames)
            inputs += ['-threads','1','-i',str(p)]
        graph.append(f'[{2*j}:v][{2*j+1}:v]hstack=inputs=2,pad=720:400:0:48:0x111b19,'
                     r"drawtext=fontfile='C\:/Windows/Fonts/msyh.ttc':fontsize=21:y=10:"
                     f"x=(w-tw)/2:fontcolor=0xf1d49b:text='R69   原版　　　　 {names[i]} 　　　　R70   本轮'[v{j}]")
    graph.append(''.join(f'[v{j}]' for j in range(len(changed)))+f'concat=n={len(changed)}:v=1:a=0[out]')
    path = dest/'五种表情对照.mp4'
    subprocess.run([ff,'-loglevel','error','-n',*inputs,'-filter_complex_threads','3',
                    '-filter_complex',';'.join(graph),'-map','[out]','-an','-c:v','libx264',
                    '-pix_fmt','yuv420p','-crf','15','-threads','3','-movflags','+faststart',str(path)],check=True)
    assert imageio_ffmpeg.count_frames_and_secs(str(path)) == (60*len(changed),2.4*len(changed))

def assemble(revision):
    if not re.fullmatch(r'r\d+[a-z]?', revision):
        raise ValueError('revision')
    root = Path(__file__).resolve().parents[2]
    dest = root/'ResourceLibrary/characters/studies/kyoto-cast-local'/revision/'表情实测'
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    names = json.loads((dest/'演示清单.json').read_bytes())
    assert len(set(names)) == len(names) == 30
    page = Path(__file__).with_name('shijo-reaction-review.html').read_text(encoding='utf8')
    assert ' '.join(names) in page
    review = revision in ('r69','r70')
    order = playlist(names) if review else list(range(30))
    if revision == 'r70':
        changed = [names.index(label) for label in ['生气','嫌弃','俏皮','得意','开心']]
        order = changed+[i for i in order if i not in changed]
        compare(ff,dest,names,changed)
    unseen = order[:-2] if review else []
    page = page.replace('__REVISION__', revision.upper()).replace('__ORDER__', json.dumps(order))
    inputs, graph = [], []
    for i, name in enumerate(names):
        p = dest/f'演示{i+1:02}.mp4'
        frames = json.loads(p.with_suffix('.json').read_bytes())
        assert len(frames) == 60 and all(f['status'] == name for f in frames)
        assert imageio_ffmpeg.count_frames_and_secs(str(p)) == (60, 2.4)
        assert re.fullmatch(r'[\u4e00-\u9fff]+', name)
        inputs += ['-threads','1','-i',str(p)]
        split = f'split=3[a{i}][b{i}][c{i}]' if i in unseen else f'split=2[a{i}][b{i}]'
        graph.append(f'[{i}:v]pad=368:400:4:4:0x111b19,'
                     r"drawtext=fontfile='C\:/Windows/Fonts/msyh.ttc':fontsize=21:y=362:"
                     f"x=(w-tw)/2:fontcolor=0xf1d49b:text='{i+1:02}    {name}',{split}")
    graph.append(''.join(f'[a{i}]' for i in range(30))+'concat=n=30:v=1:a=0[single]')
    for j in range(5):
        graph.append(''.join(f'[b{i}]' for i in order[j*6:j*6+6])+
                     f'xstack=inputs=6:layout=0_0|368_0|736_0|0_400|368_400|736_400[g{j}]')
    graph.append('[g0][g1][g2][g3][g4]concat=n=5:v=1:a=0[grid]')
    outputs = [('single','三十种反应',1800),('grid','六格速览',300)]
    if unseen:
        graph.append(''.join(f'[c{i}]' for i in unseen)+f'concat=n={len(unseen)}:v=1:a=0[others]')
        outputs.append(('others','其余28种',60*len(unseen)))
    cmd = [ff,'-loglevel','error','-n',*inputs,'-filter_complex_threads','3','-filter_complex',';'.join(graph)]
    for key,title,_ in outputs:
        cmd += ['-map',f'[{key}]','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','16',
                '-threads','3','-preset','fast','-movflags','+faststart',str(dest/(title+'.mp4'))]
    subprocess.run(cmd,check=True)
    for _,title,n in outputs:
        result = imageio_ffmpeg.count_frames_and_secs(str(dest/(title+'.mp4')))
        print(title,result)
        assert result == (n,n/25)
    (dest/'情绪评阅.html').write_text(page,encoding='utf8')

if __name__ == '__main__':
    assemble(sys.argv[1])
