"""Create a new offline R5 / R6 comparison. Never reuse a partial capture."""
from metrics import root,log,barrel,perf,compare
from pathlib import Path
import json,sys,hashlib

page=Path(sys.argv[2]).resolve()
versions=['r5','r6']
data={v:dict(perf=perf(v+'-perf'),motion=barrel(v+'-motion')) for v in versions}
assert hashlib.sha256(page.read_bytes()).hexdigest()==data['r6']['perf']['sha']
data['sets']={}
for m in ['route','cross','run','bay','still','motion']:
    src='pair5' if m=='cross' else 'r5'
    pre='sync-' if m=='route' else ''
    left,right=pre+src+'-'+m,pre+'r6-'+m
    for name,v in zip((left,right),versions):
        assert log(name)['sha']==data[v]['perf']['sha']
    diff=compare(m,src,'r6')
    print(m,len(diff),sum(i['changed'] for i in diff.values()),max(i['peak'] for i in diff.values()))
    data['sets'][m]=dict(left=left,right=right,delta=src+'-diff-'+m,diff=diff)
with (root/'r6-metrics.json').open('x',encoding='utf8') as f:
    json.dump(data,f,indent=2)
template=Path(__file__).with_name('light_review.html').read_text('utf8')
with (root/'r6.html').open('x',encoding='utf8') as f:
    f.write(template.replace('LAUNCH',page.with_name('Street.html').as_uri()).replace('DATA',json.dumps(data)))
