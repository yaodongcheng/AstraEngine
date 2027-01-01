"""Compare the original portrait and street cameras, retaining all differences."""
from pathlib import Path
import json
import re
import sys
from html import escape
import numpy as np
from PIL import Image

version,trial=sys.argv[1:]
assert re.fullmatch('r[0-9]+[a-z]?',version) and re.fullmatch('[a-z0-9-]+',trial)
root=Path(__file__).resolve().parents[2]/'ResourceLibrary/reference/studies/kyoto-cast-local'/version

def read(name):
    return json.loads((root/name).read_bytes())

def check(group,label,left,right):
    a,b=root/left,root/right
    same=a.read_bytes()==b.read_bytes()
    changed=peak=0
    if not same:
        x,y=[np.asarray(Image.open(p).convert('RGB'),dtype=np.int16) for p in [a,b]]
        assert x.shape==y.shape==(720,1280,3)
        delta=np.abs(x-y)
        changed=int(delta.any(2).sum())
        peak=int(delta.max())
    return dict(group=group,label=label,left=left,right=right,identicalFile=same,changed=changed,peak=peak)

rows=[]
closeRef='r157' if read('lod.json').get('rigHash') else 'r120'
a,b=[read('close/'+v+'/shots.json') for v in [closeRef,version]]
assert a==b and len(a)==144
names=dict(front='正面',left='左侧',right='右侧',rear='耳后',back='背面',smile='微笑',blink='眨眼',outfit='全身')
for r in a:
    i,view=r['pose']['i'],r['pose']['view']
    name=str(i)+'-'+view+'.png'
    rows.append(check(view if view in ['front','outfit'] else 'detail',
                      f'{i+1:02}　{r["identity"]} · {names[view]}','close/'+closeRef+'/'+name,'close/'+version+'/'+name))

stats={}
meta=read('lod.json')
resident=meta.get('resident',False)
views=meta.get('perView',False)
jp56=meta.get('jp56')
baseline='r157' if jp56 or meta.get('rigHash') else 'r155' if views else 'r154' if resident else 'r152'
for n in [54,36,18]:
    a,b=[read(f'{trial}/{n}-{mode}.json') for mode in ['full',n]]
    assert a['revision']==baseline and b['revision']==version
    for k in (['roster','motion','gpu','geometry','textures','maps'] if views else ['roster','trace','outfit','detail','gpu','shots']):
        assert a[k]==b[k],k
    if views:
        if jp56:
            assert b['rig']=='JP56' and b['bones']==56 and len(b['poses'])==121
            for k in ['trace','outfit','detail','shots']:
                assert a[k]==b[k]
        assert len(a['motion'])==len(a['views'])==len(b['views'])==len(b['trace'])==121
        for ta,tb,va,vb in zip(a['trace'],b['trace'],a['views'],b['views']):
            assert ta[0]==tb[0] and va[0]==vb[0]
            assert sum(va[:3])==ta[3] and sum(vb[:3])==tb[3]
            assert all(y<=x for x,y in zip(ta[1:],tb[1:]))
            assert all(y<=x for x,y in zip(va[:4],vb[:4]))
        for key,shot in a['shots'].items():
            other=b['shots'][key]
            assert shot['clock']==other['clock'] and shot['counts'][0]==other['counts'][0]
            assert not shot['error'] and not other['error']
            if key in ['portrait','wardrobe','pair']:
                assert shot==other
    elif resident:
        assert a['geometry']==b['geometry'] and a['textures']>b['textures']==b['peak']
    else:
        assert a['textures']==b['textures']
    assert len(a['trace'])==121 and len(a['shots'])==8
    stats[n]=dict(geometry=[a['geometry'],b['geometry']],textures=a['textures'],timing=[a['timing'],b['timing']])
    if views:
        for key in (['trace','views','poses'] if jp56 else ['trace','views']):
            stats[n][key]=[[sum(v)/len(v) if None not in v else None for v in zip(*run[key])] for run in (a,b)]
        print(n,stats[n])
    elif resident:
        stats[n].update(textureBytes=[a['textures'],b['textures']],maps=b['maps'],baseline=baseline)
        print(n,stats[n]['textureBytes'],b['maps'])
    for view,label in zip(['street','shop','high','follow','market','portrait','wardrobe','pair'],
                          ['街口','铺前','俯看','跟拍','逛市','近景','换装','谈笑']):
        rows.append(check('street',f'{n} 人 · {label}',f'{trial}/{n}-full-{view}.png',f'{trial}/{n}-{n}-{view}.png'))

summary=dict(stats=stats,frames=rows)
with (root/'comparison.json').open('x',encoding='utf-8') as f:
    json.dump(summary,f,indent=2,ensure_ascii=False)
content=['''<!doctype html><html lang="zh"><meta charset="utf-8"><title>京之町 · 近景复核</title>
<style>body{background:#161e20;color:#ede4d6;max-width:1600px;margin:auto;font:16px/1.65 "Microsoft YaHei",sans-serif;padding:1.4rem}
a{color:#efc789;text-decoration:none}nav{position:sticky;top:0;padding:.65rem 0;background:#161e20;z-index:1}
h1,h2,h3{margin:.5rem 0}h2{scroll-margin-top:4em}h3{font-size:14px;font-weight:normal;color:#d5e2da}em{color:#e79c7a}
section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
article{display:grid;grid-template-columns:1fr 1fr;gap:3px}img{width:100%;display:block;aspect-ratio:16/9}
body.wide section{grid-template-columns:1fr}button{background:#eef0db;padding:.35rem .7rem;border:none;border-radius:4px;cursor:pointer}
@media(max-width:920px){section{grid-template-columns:1fr}}</style>
<h1>京之町 · 近景与街道复核</h1>
<nav><a href="#detail">双侧与表情</a>　<a href="#front">正面</a>　<a href="#outfit">全身</a>　<a href="#street">街道</a>　
<button onclick="document.body.classList.toggle('wide')">切换大图</button>　<a href="京之町.html?people=54">进入街景</a></nav>
<p>左图为基准，右图为本轮。点击查看 1280 × 720 原帧。近景对照 r120，街道对照 r152。各项均核对身份、穿戴、相机时刻和绘制统计。</p>''']
content[0]=content[0].replace('近景对照 r120','近景对照 '+closeRef)
if views:
    content[0]=content[0].replace('街道对照 r152','街道对照 '+baseline)
    for n in [18,36,54]:
        if jp56:
            a,b=stats[n]['poses']
            content.append(f'<div>{n} 人　实时姿态 {a[0]:.1f} → {b[0]:.1f}　共享 {b[1]:.1f}　命中 {b[2]:.1f}　每帧上传 {a[4]:,.0f} → {b[4]:,.0f} B</div>')
            continue
        a,b=stats[n]['trace']
        content.append(f'<div>{n} 人　街口角色每帧三角形 {a[3]:,.0f} → {b[3]:,.0f}　绘制 {a[2]:.1f} → {b[2]:.1f}</div>')
elif resident:
    content[0]=content[0].replace('街道对照 r152','街道对照 '+baseline)
    for n in [18,36,54]:
        old,new=stats[n]['textureBytes']
        content.append(f'<div>{n} 人　人物纹理 {old/1e6:.1f} → {new/1e6:.1f} MB　减少 {(1-new/old):.1%}</div>')
for group,title in [('detail','六类人物 · 侧面、耳后、背面和表情'),('front','54 人 · 正面'),('outfit','54 人 · 全身'),('street','三档街道 · 八机位')]:
    items=[r for r in rows if r['group']==group]
    exact=sum(r['changed']==0 for r in items)
    print(group,exact,len(items),'peak',max(r['peak'] for r in items))
    content.append(f'<h2 id="{group}">{title}　{exact}/{len(items)} 组 RGB 一致</h2><section>')
    for r in items:
        diff='RGB 一致' if not r['changed'] else f'<em>{r["changed"]:,} 像素变化 · 最大通道差 {r["peak"]}</em>'
        content.append(f'<div><h3>{escape(r["label"])}　{diff}</h3><article>')
        for k in ['left','right']:
            content.append(f'<a href="{r[k]}"><img loading="lazy" alt="{escape(r["label"])}" src="{r[k]}"></a>')
        content.append('</article></div>')
    content.append('</section>')
with (root/'近景与街道复核.html').open('x',encoding='utf-8') as f:
    f.write('\n'.join(content))
