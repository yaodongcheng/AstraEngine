"""Account for physical bytes exactly. Attribute gzip bytes by decoder cursor, never as savings."""
import argparse, gzip, hashlib, json, struct, zlib
from pathlib import Path

def digest(data):
    return hashlib.sha256(data).hexdigest()

def parts(raw, sizes):
    offset=0
    for name,n in sizes:
        if n<0 or offset+n>len(raw):
            raise ValueError(name)
        yield name,raw[offset:offset+n]
        offset+=n
    if offset!=len(raw):
        raise ValueError('Unassigned bytes')

def gzip_rows(blob, chunks):
    # How many input bytes were consumed at each output boundary?
    dec=zlib.decompressobj(31)
    tail=blob
    for name,data in chunks:
        if not data:
            continue
        if dec.decompress(tail,len(data))!=data:
            raise ValueError(name)
        n=len(tail)-len(dec.unconsumed_tail)
        yield name,data,tail[:n]
        tail=dec.unconsumed_tail
    if not dec.eof or dec.unused_data or tail:
        raise ValueError('Incomplete or trailing stream')

def report(rows, previous=None):
    out={}
    for name,data,stored in rows:
        if name in out:
            raise ValueError(name)
        out[name]=dict(raw=len(data),stored=len(stored),sha256=digest(data),
                       isolatedGzip=len(gzip.compress(data,9,mtime=0)))
    r={'sections':out, 'total':sum(x['stored'] for x in out.values())}
    if previous is not None:
        old=previous['sections']
        changes={}
        for k in sorted(old.keys()|out.keys()):
            a,b=old.get(k,{}),out.get(k,{})
            n=b.get('stored',0)-a.get('stored',0)
            if n or a.get('sha256')!=b.get('sha256'):
                changes[k]=[n,'added' if not a else 'removed' if not b else
                            'content' if a['sha256']!=b['sha256'] else 'encoding/context']
        r.update(delta=r['total']-previous['total'],changes=changes)
    return r

def compare_reports(before,after):
    """Physical page plus the declared dependency union, separate from response bytes."""
    def budget(row):
        def size(n):
            if type(n) is not int or n<0:raise ValueError('Invalid byte count')
            return n
        if sum(size(v['stored']) for v in row['sections'].values())!=size(row['total']):
            raise ValueError('Unbalanced report')
        if row.get('referenceOnly'):raise ValueError('Include all research sources before comparing')
        deps={}
        for item in row.get('external',[]):
            key=item['sha256']
            if len(key)!=64 or any(c not in '0123456789abcdef' for c in key):raise ValueError('Invalid digest')
            amount=size(item['bytes'])
            if deps.setdefault(key,amount)!=amount:raise ValueError('Conflicting shared bytes')
        installed=row['total']+sum(deps.values())
        if row.get('combined',installed)!=installed:raise ValueError('Dependency mismatch')
        return deps,installed
    a,old=budget(before)
    b,new=budget(after)
    shared=a.keys()&b.keys()
    if any(a[k]!=b[k] for k in shared):raise ValueError('Conflicting shared bytes')
    diff={}
    for k in sorted(before['sections'].keys() | after['sections'].keys()):
        v=before['sections'].get(k,{})
        w=after['sections'].get(k,{})
        n=w.get('stored',0)-v.get('stored',0)
        raw=w.get('raw',0)-v.get('raw',0)
        if n or raw or v.get('sha256')!=w.get('sha256'):
            reason=('added' if not v else 'removed' if not w else
                    'content' if v['sha256']!=w['sha256'] else 'encoding/context')
            diff[k]=dict(raw=raw,stored=n,reason=reason)
    result=dict(previous=before.get('sha256'),current=after.get('sha256'),page=after['total']-before['total'],
                changes=diff,installedBefore=old,installedAfter=new,installedDelta=new-old,
                retainedExternal=sum(a[k]for k in shared),addedExternal={k:b[k]for k in sorted(b.keys()-a.keys())},
                removedExternal={k:a[k]for k in sorted(a.keys()-b.keys())})
    if all('initialResponseBytes' in r for r in (before,after)):
        result['firstResponseDelta']=after['initialResponseBytes']-before['initialResponseBytes']
    return result

def unpack(src):
    marker=b'<script id="packed" type="application/octet-stream">'
    head,r=src.split(marker)
    coded,end=r.split(b'</script>',1)
    blob=coded
    for c in (0,13,60,126):
        blob=blob.replace(bytes((126,c+64)),bytes([c]))
    raw=gzip.decompress(blob)
    n,m,z=struct.unpack_from('<3I',raw)
    return head+marker,coded,blob,raw[:12],raw[12:12+n],raw[12+n:12+n+m],raw[12+n+m:12+n+m+z],raw[12+n+m+z:],b'</script>'+end

def street(src):
    h,encoded,blob,header,js,recipe,tex,leaves,t=unpack(src)
    # frozen V22 layout. Line numbers refer to the unmodified decoded input.
    lines=js.splitlines(keepends=True)
    if len(js)!=162103 or not lines[3061].startswith(b'modules["./street.js"]'):
        raise ValueError('Unknown source map')
    cuts=[(1,'stability'),(71,'stabilityGLSL'),(85,'engine'),(236,'skyGLSL'),
          (417,'engineWebGL'),(890,'geometryTerrainDetailPool'),(1222,'terrain'),
          (1289,'streetGLSL'),(1860,'materials'),(2001,'woodwork'),(2256,'temples'),
          (2408,'foliage'),(2521,'layoutCode'),(2554,'rebuild'),(3030,'rasterAndUpload'),
          (3062,'rendererSetup'),(3261,'inputUI'),(3390,'movement'),(3407,'passes')]
    data=[('header',header)]
    data.extend((k,b''.join(lines[i-1:j-1])) for (i,k),(j,_) in zip(cuts,cuts[1:]+[(len(lines)+1,None)]))
    names=['positionsUV','indices','faceMaterials','branches','planViewsBounds']
    data.append(('sectionSizes',recipe[:20]))
    data.extend(parts(recipe[20:],zip(names,struct.unpack_from('<5I',recipe))))
    _,layout=data.pop()
    cuts=[layout.index(token) for token in [b'{"views":',b',"plan":',b',"keys":',b',"items":']]+[len(layout)]
    data.extend((name,layout[i:j]) for name,i,j in zip(['views','layout','keys','modelBounds'],cuts,cuts[1:]))
    data.extend([('swatch',tex),('branchImage',leaves)])
    escape=bytes(len(encoded)-len(blob))
    rows=[('shell',h,h),*gzip_rows(blob,data),('escapeOverhead',b'',escape),('loader',t,t)]
    if sum(len(x[2]) for x in rows)!=len(src):
        raise ValueError('Unbalanced')
    return rows

def split_street(src):
    # Hypothetical install model. The original page is still a single stream.
    groups={'code':[],'models':[],'art':[],'site':[]}
    for k,data,_ in street(src):
        name=('site' if k in ('layout','views') else
              'art' if k in ('swatch','branchImage') else
              'models' if k in ('sectionSizes','positionsUV','indices','faceMaterials','branches','keys','modelBounds') else 'code')
        groups[name].append(data)
    result={}
    for name,items in groups.items():
        payload=b''.join(items)
        blob=payload if name=='art' else gzip.compress(payload,9,mtime=0)
        result[name]=dict(key=digest(blob),bytes=len(blob),raw=len(payload))
    return result

def main():
    p=argparse.ArgumentParser()
    p.add_argument('files',nargs='+',type=Path)
    p.add_argument('--v22',action='store_true')
    p.add_argument('--compare-reports',action='store_true',help='compare one existing section report with --previous')
    p.add_argument('--previous',type=Path)
    p.add_argument('--out',type=Path)
    args=p.parse_args()
    if args.compare_reports:
        if args.v22 or not args.previous or len(args.files)!=1:p.error('use one report and --previous')
        if args.out and args.out.resolve() in (args.previous.resolve(),args.files[0].resolve()):p.error('use a new output')
        result=compare_reports(json.loads(args.previous.read_bytes()),json.loads(args.files[0].read_bytes()))
        value=json.dumps(result,ensure_ascii=False,indent=2)
        if args.out:args.out.write_text(value,encoding='utf8')
        else:print(value)
        return
    rows=[]
    for f in args.files:
        b=f.read_bytes()
        rows.extend(street(b) if args.v22 else [(f.name,b,b)])
    result=report(rows,json.loads(args.previous.read_bytes()) if args.previous else None)
    if args.v22:
        result['sha256']=digest(b)
        result['independent']=split_street(b)
    s=json.dumps(result,ensure_ascii=False,indent=2)
    if args.out:
        args.out.write_text(s,encoding='utf8')
    else:
        print(s)
if __name__=='__main__':
    main()
