"""Build a local, searchable listening catalog from soundbank.py output."""
import argparse,html,json,re
from pathlib import Path

def build(index,notes=None):
    data=json.loads(index.read_text(encoding='utf8'))
    root=Path(data['source'])
    ids={}
    if notes:
        for line in notes.read_text(encoding='utf-8-sig').splitlines():
            match=re.match(r'([a-zA-Z][a-zA-Z0-9_-]{3,})\s*(.*)',line.strip())
            if match and match[2]:
                ids[match[1].lower()]=match[2]
    rows=[]
    for item in data['items']:
        if 'cluster' not in item:continue
        file=root/item['path']
        tags=[item['category'],ids.get(file.stem.lower(),'')]
        tags.append('短音' if item['seconds']<.55 else '长音' if item['seconds']>=3 else '中长')
        tags.append('明亮' if item['centroid']>=3800 else '偏暗' if item['centroid']<1300 else '中频')
        if item['peak']-item['rms']>17:tags.append('强瞬态')
        if item['onsetMs']>80:tags.append('慢起音')
        if 'duplicate' in item:tags.append('重复')
        rows.append([item['path'],file.as_uri(),' '.join(tags),item['cluster'],item['seconds'],item['rms'],item['centroid']])
    payload=json.dumps(rows,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    page="""<!doctype html><html lang=zh><meta charset=utf-8><title>声音索引</title>
<style>body{background:#141b20;color:#ebdfc7;font:15px/1.7 system-ui;margin:4vh auto;max-width:1160px}button,select,input{background:#253037;color:inherit;font:inherit;padding:6px 10px;border:1px solid #746344}td{border-bottom:1px solid #35383a;padding:6px}table{width:100%}audio{width:100%}small{color:#e2b57b}h1{font:26px serif}</style>
<h1>声音索引</h1><small>LICENSE</small>
<p><input id="q" placeholder="文件、标签或编号"> <select id="group"><option value="">全部相似组</option></select> <button id="prev">上一页</button> <button id="next">下一页</button> <span id="count"></span></p>
<div id="now"></div><audio id="listen" controls></audio>
<table><thead><tr><th>文件</th><th>标签</th><th>相似组</th><th>秒</th><th>RMS dBFS</th><th>重心 Hz</th></tr></thead><tbody id="list"></tbody></table>
<script>
const rows=PAYLOAD,get=id=>document.getElementById(id)
for(const n of [...new Set(rows.map(r=>r[3]))].sort((a,b)=>a-b))get('group').add(new Option('组 '+n,n))
let start=0
function render(){
 const term=get('q').value.toLowerCase(),group=get('group').value
 const matches=rows.filter(r=>(!group||r[3]===+group)&&(r[0]+' '+r[2]).toLowerCase().includes(term))
 get('count').textContent=matches.length+' 条 · 第 '+(1+start/60)+' 页'
 get('prev').disabled=!start
 get('next').disabled=start+60>=matches.length
 get('list').replaceChildren()
 for(const [path,url,tags,id,...metrics] of matches.slice(start,start+60)){
  const tr=get('list').insertRow(),b=document.createElement('button')
  b.textContent=path;b.onclick=()=>{get('now').textContent=path;get('listen').src=url;get('listen').play()}
  tr.insertCell().append(b)
  for(const x of [tags,id,...metrics])tr.insertCell().textContent=x
 }
}
get('prev').onclick=()=>{start-=60;render()}
get('next').onclick=()=>{start+=60;render()}
get('group').onchange=get('q').oninput=()=>{start=0;render()}
render()
</script></html>"""
    (index.parent/'catalog.html').write_text(page.replace('PAYLOAD',payload).replace('LICENSE',html.escape(data['license']),1),encoding='utf8')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('index',type=Path)
    parser.add_argument('--notes',type=Path)
    args=parser.parse_args()
    build(args.index,args.notes)
