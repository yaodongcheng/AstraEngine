"""Report real pass counts and per-pixel differences for every comparison."""
import json
from pathlib import Path
import re
import sys

import numpy as np
from PIL import Image


def read(file):
    return json.loads(file.read_bytes())


def pct(values):
    return f'{(1-values[1]/values[0])*100:.1f}%'


def measure(folder,n):
    a,b=[read(folder/f'{n}-{mode}.json') for mode in ['full',n]]
    assert a['gpu']==b['gpu'] and a['roster']==b['roster']
    assert a['textures']==b['textures']
    src,dst,faces=[np.asarray(t) for t in [a['trace'],b['trace'],b['detail']]]
    assert src.shape==dst.shape==faces.shape==(121,6)
    np.testing.assert_array_equal(src[:,:2],dst[:,:2])
    body=a.get('revision')=='r149'
    if body:
        gear=np.asarray(b['outfit'])
        assert gear.shape==(121,7)
        np.testing.assert_array_equal(a['detail'],faces)
        np.testing.assert_array_equal(src[:,5],dst[:,5])
        np.testing.assert_array_equal(dst[:,2]-src[:,2],gear[:,2])
        np.testing.assert_array_equal(src[:,3]-dst[:,3],gear[:,0]-gear[:,1])
        np.testing.assert_array_equal(src[:,3]-dst[:,3],gear[:,3:].sum(1))
    else:
        np.testing.assert_array_equal(src[:,2]-dst[:,2],faces[:,2])
        np.testing.assert_array_equal(src[:,3]-dst[:,3],faces[:,0]-faces[:,1])
    np.testing.assert_array_equal(faces[:,3:].sum(1),dst[:,1])
    def means(k):
        return [float(t[:,k].mean()) for t in [src,dst]]
    row=dict(face=faces[:,:2].mean(0).tolist(),total=means(3),scene=means(4),draws=means(2),
             timing=[t['timing'] for t in (a,b)],geometry=[a['geometry'],b['geometry']],shots={})
    if body:
        row.update(baseline=a['revision'],outfit=gear[:,:2].mean(0).tolist(),
                   saved=dict(zip(['headwear','body','shoes','clothes'],gear[:,3:].mean(0).tolist())))
    assert a['shots'].keys()==b['shots'].keys() and len(a['shots'])==8
    for name,before in a['shots'].items():
        after=b['shots'][name]
        assert before['clock']==after['clock'] and before['counts'][:2]==after['counts'][:2]
        prefix='body' if body else 'face'
        assert before['counts'][3]-after['counts'][3]==after[prefix+'Full']-after[prefix+'Drawn']
        assert before['error']==after['error']==0
        x,y=[np.array(Image.open(folder/f'{n}-{mode}-{name}.png').convert('RGB'),dtype=np.int16)
             for mode in ['full',n]]
        assert x.shape==y.shape==(720,1280,3)
        delta=np.abs(x-y)
        row['shots'][name]=dict(tiers=after['tiers'],face=[after['faceFull'],after['faceDrawn']],
                                total=[before['counts'][3],after['counts'][3]],
                                changed=int(delta.any(2).sum()),peak=int(delta.max()),mean=float(delta.mean()))
    return row


def report(root,trial):
    names=dict(street='街口',shop='铺前',high='俯看',follow='跟拍',market='逛市',portrait='近景',wardrobe='试穿',pair='谈笑')
    parts=['''<!DOCTYPE html><html lang="zh"><meta charset="utf-8"><title>京之町 · 面部几何 LOD</title>
<style>body{margin:auto;padding:24px;max-width:1480px;background:#142020;color:#f0e6d1;font:16px/1.6 Microsoft YaHei,sans-serif}
a{color:#e4c493}h1,h2,h3,p{margin:5px 0}h2{margin-top:32px}section,article{display:grid;grid-template-columns:1fr 1fr;gap:10px}img{width:100%;display:block}h3{font-size:15px}p{color:#bfcbcc;font-size:14px}figure{margin:0}
@media(max-width:950px){section{grid-template-columns:1fr}}</style>
<h1>京之町 · 面部几何 LOD</h1>
<nav><a href="京之町.html?people=54">打开 54 人实景</a>　<a href="#n54">54 人</a>　<a href="#n36">36 人</a>　<a href="#n18">18 人</a>　<a href="comparison.json">原始指标</a></nav>
<p>左为 r120，右为本轮。点击图片查看原始帧。沿用同一批路人和可换衣件，未更换成 r145 中性头。</p>
<p>统计取街口连续 121 帧，计入主画面、阴影和反射中的人物提交。面部含脸皮、牙齿、眼球与睫毛。各图下标出该帧的像素变化。</p>''']
    body=read(root/'lod.json').get('body')
    if body:
        parts[0]=parts[0].replace('面部几何','全身几何').replace('左为 r120，右为本轮','左为 r149 面部分级，右为本轮全身分级').replace(
            '面部含脸皮、牙齿、眼球与睫毛。','两侧均启用面部分级。右侧增加发束、头具、身体、衣装与鞋履分级。')
    rows={}
    for n in [54,36,18]:
        r=rows[n]=measure(root/trial,n)
        print(n,r['face'],r['total'],r['draws'],r['timing'],[t['changed'] for t in r['shots'].values()])
        assert bool(body)==('outfit' in r)
        if body:
            calls=' → '.join(f'{x:,.0f}' for x in r['draws'])
            parts.append(f'<h2 id="n{n}">{n} 人　人物总减面 {pct(r["total"])}　绘制调用 {calls} 次／帧</h2><section>')
        else:
            parts.append(f'<h2 id="n{n}">{n} 人　面部减面 {pct(r["face"])}　全身减面 {pct(r["total"])}　绘制次数减少 {pct(r["draws"])}</h2><section>')
        for name,title in names.items():
            shot=r['shots'][name]
            far,mid,near=shot['tiers']
            parts.append(f'<div><h3>{title}　面部档位　远 {far} · 中 {mid} · 近 {near}</h3><article>')
            for mode,label in [('full','原版'),(n,'分级')]:
                src=f'{trial}/{n}-{mode}-{name}.png'
                parts.append(f'<a href="{src}"><img alt="{title} {label}" src="{src}"></a>')
            saving='人物总减面 '+pct(shot['total']) if body else '面部减面 '+pct(shot['face'])
            parts.append(f'</article><p>{saving}　变化 {shot["changed"]:,} 像素　最大通道差 {shot["peak"]}/255</p></div>')
        parts.append('</section>')
    with (root/'comparison.json').open('x') as f:
        json.dump(rows,f,indent=2)
    with (root/'街道LOD对照.html').open('x',encoding='utf-8') as f:
        f.write('\n'.join(parts))


if __name__=='__main__':
    version,trial=sys.argv[1:]
    assert re.fullmatch('r[0-9]+[a-z]?',version) and re.fullmatch('[a-z0-9-]+',trial)
    report(Path(__file__).resolve().parents[2]/'ResourceLibrary/reference/studies/kyoto-cast-local'/version,trial)
