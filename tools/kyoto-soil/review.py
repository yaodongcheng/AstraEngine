"""Offline Kyoto R13 / R14 / R15 capture audit. Never update prior reports or images."""
import hashlib, json, sys
from pathlib import Path
import cv2
import numpy as np

root=Path(sys.argv[1]).resolve()
out=root/(sys.argv[2] if len(sys.argv)>2 else 'review')
out.mkdir()
assert out.parent==root
r14=len(sys.argv)>3 and sys.argv[3]=='r14d'
r19=len(sys.argv)>3 and sys.argv[3]=='r19e'
r18=r19 or (len(sys.argv)>3 and sys.argv[3]=='r18f')
r17=r18 or (len(sys.argv)>3 and sys.argv[3]=='r17d')
r16=r17 or (len(sys.argv)>3 and sys.argv[3]=='r16a')
r15=r16 or (len(sys.argv)>3 and sys.argv[3]=='r15c')
variants=(['d-zip-all','r14d-native-all','r14d-all','r14d-zip-all'] if r14 else
          ['r18f-zip-all','r19e-native-all','r19e-all','r19e-zip-all'] if r19 else
          ['r17d-zip-all','r18f-native-all','r18f-all','r18f-zip-all'] if r18 else
          ['r16a-zip-all','r17d-native-all','r17d-all','r17d-zip-all'] if r17 else
          ['r15c-zip-all','r16a-native-all','r16a-all','r16a-zip-all'] if r16 else
          ['r14d-zip-all','r15c-native-all','r15c-all','r15c-zip-all'] if r15 else
          ['base-all','native-all','d-all','d-zip-all'])
keys=['v'+str(i+1) for i in range(78)]+['low'+str(i) for i in [1,2,11,26,8,17,21,47]]+['begin']+[k+str(i) for k in 'ws' for i in range(10)]+['returned']
def load(name):
    log=json.loads((root/name/'log.json').read_bytes())
    f=Path(log['file']).resolve()
    assert hashlib.sha256(f.read_bytes()).hexdigest()==log['sha']
    log['bytes']=f.stat().st_size
    log['url']=f.as_uri()+'?clean&light=0'
    return log
def save(name,data):
    with (out/name).open('x',encoding='utf8') as f:
        json.dump(data,f,ensure_ascii=False,indent=2)
def png(name):
    im=cv2.imdecode(np.frombuffer(name.read_bytes(),dtype=np.uint8),cv2.IMREAD_COLOR)
    assert im.shape==(720,1280,3)
    return im
def diff(a,b):
    x=cv2.absdiff(a,b)
    return dict(changed=cv2.countNonZero(x.max(axis=2)),mae=round(float(x.mean()),5),
                lower=round(float(x[396:].mean()),5),maximum=int(x.max()))
def texture_score(im):
    region=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)[396:].astype(np.float32)
    return round(float(np.abs(region-cv2.GaussianBlur(region,(9,9),2)).mean()),4)
def timing(name):
    log=load(name)
    assert not log['errors'] and log['mode']==('bank-live' if name.endswith('bank-live') else 'live')
    data=log['live']
    assert len(data)>=700
    def measure(i):
        a=[r[i] for r in data if r[i]!=None]
        return dict(samples=len(a),median=float(np.median(a)),p95=float(np.percentile(a,95)),peak=max(a)) if a else None
    xyz=np.array([r[4] for r in data])
    return dict(browser=log['browser'],device=log['info']['device'],sha=log['sha'],interval=measure(1),
        cpu=measure(2),gpu=measure(3),fps=len(data)*1000/sum(r[1] for r in data),length=float(np.linalg.norm(np.diff(xyz,axis=0),axis=1).sum()),
        missing=measure(5),pages=measure(6),heap=measure(9),final=log['final'])

runs=[load(n) for n in variants]
base,ref,hd,pack=runs
problems=[]
for n,d in zip(variants,runs):
    assert d['mode']=='all' and list(d['frames'])==keys and not d['errors'] and 'final' in d
    for field,value in base['info'].items():
        if d['info'][field]!=value:problems.append([n,field])
    if d['browser']!=base['browser']:problems.append([n,'browser'])
    if d!=base and d['info']!=pack['info']:problems.append([n,'info'])
old=Path(base['file']).with_name('京之町压缩.html').read_bytes()
if r15:
    expected='1a1fc66cfa8ed0500be461be769fa694aea111bf1c2752dd86b2ab34f44b9f34' if r16 else '922b1d2e0a869b7211f68a671fb1b191ac1e93655c3ab51b4db3449ed0f009b7'
    if r17:expected='f0602b27b6cfae41d7cfd62ee328397d177d3368df67f4ea30d42646a1df4bc6'
    if r18:expected='37622f0e704c71da5bc0fefe8247377bb0a2eb7a53eaf69c0c9f7a869de3003c'
    if r19:expected='6bdb3b80ca8b8992b162eed691de618b848873d4524822783ac0dde0ec8f79f6'
    assert hashlib.sha256(old).hexdigest()==base['sha']==expected
    if pack['bytes']>745000:problems.append(['size',pack['bytes']])
elif r14:
    assert hashlib.sha256(old).hexdigest()==base['sha']=='c717989f6dc7342ed003c4ee0445cc3cc5afdc2982544c8db855df069bf20c0a'
    if pack['bytes']>len(old):problems.append(['size',pack['bytes']])
else:
    assert hashlib.sha256(old).hexdigest()=='e1419ac41518c099bc3475cd27d4f13250c79db51c7965d292cec321e599c4b4'
assert Path(pack['file']).parent==Path(hd['file']).parent
assert json.loads(Path(hd['file']).with_name('inputs.json').read_bytes())['sha']==hd['sha']
report=dict(folders=variants,old=len(old),growth=pack['bytes']-len(old),runs=[{k:d[k] for k in ['sha','file','url','bytes','browser']} for d in runs],
    info=pack['info'],problems=problems,frames={})
if r15:
    street=['approach','clay']+[k+str(i+1) for k in ['cross','back'] for i in range(5)]
    report['street']=street
    for n,d in zip(variants,runs):
        extra=load(n.replace('-all','-street'))
        assert extra['mode']=='street' and list(extra['frames'])==street and not extra['errors'] and 'final' in extra
        for field in ('sha','browser','info','file'):
            if extra[field]!=d[field]:problems.append([n,'street',field])
        d['frames'].update(extra['frames'])
    keys+=street
per_sheet=20 if r15 else 18
for j,key in enumerate(keys):
    if j%per_sheet==0:sheet=np.zeros((per_sheet//2*85,2*4*145,3),dtype=np.uint8)
    frames=[d['frames'][key] for d in runs]
    for i,s in enumerate(frames):
        for field in ('eye','yaw','pitch','sun','frames','climate','full','resident','tri'):
            if s[field]!=frames[0][field]:problems.append([key,variants[i],field])
        for field in ('missing','fetching','nearFallback'):
            if s[field]:problems.append([key,variants[i],field,s[field]])
        if i and s!=frames[-1]:problems.append([key,variants[i],'state'])
    folders=[n.replace('-all','-street') for n in variants] if r15 and key in street else variants
    images=[png(root/n/(key+'.png')) for n in folders]
    x=j%2*580
    y=j%per_sheet//2*85
    for i,im in enumerate(images):
        sheet[y:y+81,x+145*i:x+145*i+144]=cv2.resize(im,(144,81),interpolation=cv2.INTER_AREA)
    if j%per_sheet==per_sheet-1:(out/('sheet%d.png'%(j//per_sheet))).write_bytes(cv2.imencode('.png',sheet)[1].tobytes())
    report['frames'][key]={name:diff(images[i],images[3]) for i,name in enumerate(variants[:3])}
    if key.startswith('low'):
        report['frames'][key]['contrast']={name:texture_score(im) for name,im in zip(variants,images)}
if r16:
    # Extra paired flight views. Keep the four-way replay audit separate.
    aerial=['pass'+str(i) for i in range(7)]+['gate']
    paths=[variants[i].replace('-all','-axles') for i in (0,3)]
    both=[load(p) for p in paths]
    for d,i in zip(both,[0,3]):
        assert d['mode']=='axles' and list(d['frames'])==aerial and not d['errors'] and 'final' in d
        for field in ('sha','browser','info','file'):
            if d[field]!=runs[i][field]:problems.append([paths[i//3],'axles',field])
    report['axles']={}
    for k in aerial:
        first,last=[d['frames'][k] for d in both]
        for field in ('eye','yaw','pitch','sun','frames','climate','full','resident','tri'):
            if first[field]!=last[field]:problems.append([k,field])
        for d in (first,last):
            for field in ('missing','fetching','nearFallback'):
                if d[field]:problems.append([k,field,d[field]])
        report['axles'][k]={variants[0]:diff(*(png(root/n/(k+'.png')) for n in paths))}
report['replayExact']=all(d[variants[2]]['changed']==0 for d in report['frames'].values())
if r15:
    routes=json.loads((root/'route.json').read_bytes())
    assert len(routes)==4
    report['routes']=[]
    for d,i in zip(routes,[0,3,3,0]):
        assert d['sha']==runs[i]['sha'] and d['dev']==runs[i]['info']['device']
        if d['missing'] or abs(d['distance']-56)>2:problems.append([d['id'],d['pass'],'route'])
        report['routes'].append({k:v for k,v in d.items() if k!='rows'})
    report['live']=[]
else:
    report['live']=[timing(n.replace('-all','-live')) for n in (variants[0],variants[-1])]
if r14:
    report['bank']=[timing(n.replace('-all','-bank-live')) for n in (variants[0],variants[-1])]
    for d,i in zip(report['bank'],[0,3]):
        assert d['sha']==runs[i]['sha'] and d['device']==runs[i]['info']['device'] and d['browser']==runs[i]['browser']
for d,i in zip(report['live'],[0,3]):
    assert d['sha']==runs[i]['sha'] and d['device']==runs[i]['info']['device'] and d['browser']==runs[i]['browser']
if (root/'baseline-zip-b').exists() or (root/'d-zip-b').exists():
    report['repeat']=[timing(n) for n in ['baseline-zip-b','d-zip-b']]
    for d,sha in zip(report['repeat'],[hashlib.sha256(old).hexdigest(),pack['sha']]):
        assert d['sha']==sha and d['device']==pack['info']['device'] and d['browser']==pack['browser']
save('audit.json',report)
template=Path(__file__).with_name('review.html').read_text(encoding='utf8')
if r14:
    template=template.replace('R13d','R14d').replace('原京之町','R13d 旧版').replace("show('w3')","show('low11')")
if r15:
    template=template.replace('R13d','R15c').replace('原京之町','R14d 旧版').replace("show('w3')","show('clay')")
    template=template.replace('<button data-k="low1">四条脚下</button>', '<button data-k="clay">车辙近看</button><button data-k="approach">街口平视</button><button data-k="cross5">路边</button>')
    if (root/'t-ruts.png').is_file():
        template=template.replace('<a id="old"', '<a href="../t-ruts.png" target="_blank">寺前町参考（不同场景）</a>　<a id="old"')
if r16:
    template=template.replace('R15c','R16a').replace('R14d','R15c').replace("show('clay')","show('w1')")
if r17:
    template=template.replace('雨后的路','倒影与路肩').replace('>路边<','>湿泥路肩<').replace('>车辙近看<','>泥脊近看<')
    template=template.replace('R16a','R17d').replace('R15c','R16a').replace("show('w1')","show('cross5')")
if r18:
    template=template.replace('R17d','R18f').replace('R16a','R17d').replace("show('cross5')","show('approach')")
    report['newVsOldExact']=all(d[variants[0]]['changed']==0 for d in [*report['frames'].values(),*report['axles'].values()])
    report['buffers']={key:[d['frames'][key]['resident'] for d in runs] for key in keys}
if r19:
    template=template.replace('R18f','R19e').replace('R17d','R18f')
    template=template.replace('id="timing"></p>', 'id="timing"></p><p><a href="../speed.html">\u8fde\u7eed\u516d\u8f6e\u4e0e\u9e2d\u5ddd\u8fc7\u754c</a></p>')
(out/'index.html').write_text(template.replace('/*REPORT*/',json.dumps(report,ensure_ascii=False)),encoding='utf8')
print('mismatches',len(problems),'exact replay',report['replayExact'])
for n in variants[:-1]:
    scores=[(v[n]['lower'],k) for k,v in report['frames'].items()]
    print(n,'different',sum(v[n]['changed']>0 for v in report['frames'].values()),'lower max',sorted(scores)[-3:])
if problems or not report['replayExact']:sys.exit(1)
