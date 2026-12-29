"""Audit successive street studies, including all intentional changes to previous placements."""
from metrics import root,log,barrel,perf,image
from pathlib import Path
import json,sys,hashlib,cv2
import numpy as np

page=Path(sys.argv[2]).resolve()
modes=dict(trade=26,route=20,cross=15,still=27,motion=40,bay=18,run=14)
imprint='--imprint' in sys.argv
soil='--soil' in sys.argv or imprint
machiya='--machiya' in sys.argv or soil
district='--district' in sys.argv or machiya
if district:modes.update(survey=11)
base,trial,full=('r7d','r8','full8') if district else ('r6','r7d','full7d')
if machiya:
    modes.update(loft=10,facade=4)
    base,trial,full='r8','r9','full9'
if soil:
    modes.update(soil=23)
    base,trial,full='r9','r10','full10'
if imprint:
    modes.update(footfall=19,heel=22)
    base,trial,full='r10','r11c','full11c'
versions=[base,trial]
data={v:dict(perf=perf(v+'-perf'),motion=barrel(v+'-motion')) for v in versions}
sha=hashlib.sha256(page.read_bytes()).hexdigest()
assert sha==data[trial]['perf']['sha']
expanded=log(trial+'-perf')
baseline=log(base+'-perf')
prior=baseline.get('trade',dict(added=[],triangles=0,additionalBytes=0))
assert expanded['originalLayout']==baseline.get('originalLayout',baseline['layout'])
assert expanded['triangles']==baseline['triangles']+expanded['trade']['triangles']-prior['triangles']
assert expanded['trade']['additionalBytes']-prior['additionalBytes']==data[trial]['perf']['stream']['sourceCPU']-data[base]['perf']['stream']['sourceCPU']
if district:
    expected=[list(p) for p in prior['added']]
    if soil:
        from soil_motion import ground_motion
        data['soilMotion']=ground_motion(page,imprint)
        if imprint:
            assert baseline['sha']=='5e046119ede551d38fa32d687e86c019000ed7bb6eb2869e3e0f21e0bab880a5'
            assert data['soilMotion']['bed']['changed']==0
            assert expanded['extra']['surfaceBytes']==baseline['extra']['surfaceBytes']
            data['footfalls']={}
        else:
            assert baseline['sha']=='289079a6fd9372a9a67a2166caa107370a66271aae75e6da3bb4e34eaf2f15ce'
            assert expanded['extra']['surfaceBytes']==baseline['extra']['surfaceBytes']*3//2
        assert expanded['trade']==prior and expanded['layout']==baseline['layout']
        assert expanded['terrainBytes']-baseline['terrainBytes']==expanded['extra']['verge']['bytes']-baseline['extra']['verge']['bytes']
        data['drain']=expanded['drain']
        data['ground']={key:row['extra'] for key,row in zip(versions,[baseline,expanded])}
    elif machiya:
        assert baseline['sha']=='bc08ac3ee71185a5a06216abeea5e5e9caaf0e60377c8049b306cba6128d60eb'
        # Only the three monitors of the high houses may move with their ridges.
        assert len(expected)==60 and len(expanded['trade']['added'])==72
        for i in (26,27,29):
            assert expected[i][0]=='clayVent' and expected[i][4]==7.55
            expected[i][4]=9.51
        assert expanded['trade']['raised']==54421
        data['drain']=expanded['drain']
    else:
        assert baseline['sha']=='06c2dd6f421b130d825d686aa6e460c3df1e843f5b7c3881c0dc5ed8c44f6df1'
    assert expanded['trade']['added'][:len(expected)]==expected
    # The original verge resamples the altered bed. Some pre-existing stones
    # and grass switch above/below water, independently of the new colonies.
    verge=expanded['extra']['verge']['triangles']
    colonies=expanded['grove']['triangles']
    assert 0<colonies<verge
    data['resampledVerge']=verge-colonies-data.get('drain',{}).get('triangles',0)
    data['resampledDelta']=data['resampledVerge']-baseline['extra']['verge']['triangles']+baseline.get('grove',{}).get('triangles',0)
    if soil:data['resampledDelta']+=baseline['drain']['triangles']
    data['grove']=expanded['grove']
data['trade']=expanded['trade']
if machiya:data['strictTrackFailures']=[]
def check(mode,ref):
    pre='sync-' if mode=='route' else ''
    left,right=pre+ref+'-'+mode,pre+trial+'-'+mode
    a,b=log(left),log(right)
    assert a['sha']==(sha if ref==full else data[base]['perf']['sha']) and b['sha']==sha
    assert ('&full' in a['url'])==(ref==full) and '&full' not in b['url']
    for row in [a,b]:
        assert not row['errors'] and row['final']
        if imprint and mode in ('heel','footfall'):
            assert row['final']['actor']['prints']==11
            if mode=='footfall':
                assert row['shots']['rest']['actor']['visibleMarks']==11
                assert row['shots']['cleared']['actor']['visibleMarks']==0
            if row['sha']==sha:
                assert row['contacts']=={'mud':10,'water':1,'blocked':0}
                data['footfalls'][mode]=row['contacts']
        truth=expanded if row['sha']==sha else baseline
        if district and truth is expanded:
            assert row['grove']==expanded['grove']
            if machiya:
                assert row['drain']==expanded['drain']
                assert all(s['roomLight']['peak']>0 and s['roomLight']['casts']>0 for s in row['shots'].values())
        for k in ['layout','triangles','trade','originalLayout','extra']:
            assert row.get(k)==truth.get(k)
    assert all(a[k]==b[k] for k in ('msaa','poses','device','browser','viewport'))
    assert len(a['shots'])==modes[mode] and a['shots'].keys()==b['shots'].keys()
    assert len(a['routes'])==dict(route=3,trade=2,bay=2,run=1).get(mode,0)
    frames=0
    for l,r in zip(a['routes'],b['routes'],strict=True):
        for t,u in zip(l['track'],r['track'],strict=True):
            if machiya and ref==base and mode=='run':
                # Preserve EVERY failed sample. Still fail strict equality after
                # the evidence is written, so the route remains inspectable.
                assert t[:5]==u[:5] and t[5][:2]==u[5][:2] and t[6:9]==u[6:9]
                if t[:9]!=u[:9] or t[21]!=u[21]:
                    data['strictTrackFailures'].append(dict(mode=mode,frame=t[0],baseEye=t[5],trialEye=u[5],
                        baseGaps=t[21],trialGaps=u[21]))
            else:
                assert t[:9]==u[:9] and t[21]==u[21],(mode,t,u)
            for row in [t,u]:assert row[9]==row[10] and row[11:13]==[0,0]
            if ref==full:assert t[9:13]==u[9:13]
            frames+=1
    delta=ref+'-to-'+trial[1:]+'-'+mode
    out=root/delta
    out.mkdir()
    scores={}
    for k,s in a['shots'].items():
        t=b['shots'][k]
        for f in ('frames','sun','climate','light','eye','pitch','yaw','camera','actor'):
            assert t[f]==s[f],(mode,k,f,s[f],t[f])
        for r in (s,t):assert r['tri']==r['full'] and r['missing']==r['nearFallback']==r['fetching']==0
        if ref==full:assert s['tri']==t['tri']
        d=cv2.absdiff(image(left,k),image(right,k))
        assert cv2.imwrite(str(out/(k+'.png')),d)
        scores[k]=dict(mean=round(float(d.mean()),6),peak=int(d.max()),changed=int(np.count_nonzero(d.max(axis=2))))
    print(mode,ref,len(scores),frames,sum(v['changed'] for v in scores.values()),max(v['peak'] for v in scores.values()))
    return dict(left=left,right=right,delta=delta,diff=scores,frames=frames)
data['sets']={m:check(m,base) for m in modes}
data['full']={m:check(m,full) for m in ['trade','still','run']+(['survey'] if district else [])+(['loft','facade'] if machiya else [])+(['soil'] if soil else [])+(['footfall','heel'] if imprint else [])}
with (root/(trial+'-metrics.json')).open('x',encoding='utf8') as f:json.dump(data,f,indent=2)
html=Path(__file__).with_name('district_review.html' if district else 'merchant_review.html').read_text('utf8')
if machiya:
    from machiya import comparison
    html=comparison(html)
if soil:
    from soil import ground_view
    html=ground_view(html)
if imprint:
    from imprint import contact_view
    html=contact_view(html)
with (root/(trial+'.html')).open('x',encoding='utf8') as f:
    url=page.as_uri()+('?street&clean&light=0' if soil else '?light=0')
    f.write(html.replace('LAUNCH',url).replace('DATA',json.dumps(data)))
if machiya:
    assert not data['strictTrackFailures'],f"{len(data['strictTrackFailures'])} unequal track samples. Inspect strictTrackFailures in {trial}-metrics.json."
