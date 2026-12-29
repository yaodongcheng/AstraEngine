"""Read requested public entries from the project's verified, local npm dependency."""
import base64,hashlib,json,tarfile,re,sys
from pathlib import Path

def _verified(project, key, entries=None):
    root=Path(project).resolve()
    package=json.loads((root/'package.json').read_bytes())
    def dependency(p):
        return p.get('dependencies',{}).get(key,p.get('devDependencies',{}).get(key))
    spec=dependency(package)
    packages=json.loads((root/'package-lock.json').read_bytes())['packages']
    pin=packages['node_modules/'+key]
    name=key[1:].replace('/','-')
    if pin['resolved']!=spec or dependency(packages[''])!=spec or not re.fullmatch(r'[\w.+-]+',pin['version']):
        raise ValueError('Expected matching local engine dependency and lock')
    filename=f"{name}-{pin['version']}.tgz"
    vendor=root/'vendor'
    if key=='@astra/resource-kit' and root.parent.name=='labs' and spec=='file:../../vendor/'+filename:
        vendor=root.parent.parent/'vendor'
    elif spec!='file:vendor/'+filename:
        raise ValueError('Unexpected vendor location')
    archive=(root/spec[5:]).resolve()
    if archive!=vendor/filename:
        raise ValueError('Bad engine archive path')
    installed=root/'node_modules'/key
    if installed.resolve()!=installed:
        raise ValueError('Expected a project-local installation')
    with archive.open('rb') as f:
        digest=base64.b64encode(hashlib.file_digest(f,'sha512').digest()).decode()
        if pin['integrity']!='sha512-'+digest:
            raise ValueError('Engine archive checksum mismatch')
        f.seek(0)
        with tarfile.open(fileobj=f,mode='r:gz') as tar:
            pkg=json.loads(tar.extractfile('package/package.json').read())
            if (installed/'package.json').resolve()!=installed/'package.json' or pkg['name']!=key or pkg['version']!=pin['version'] or pkg!=json.loads((installed/'package.json').read_bytes()):
                raise ValueError('Installed engine and package disagree')
            result={}
            for name in pkg['exports'] if entries is None else entries:
                src=pkg['exports'].get(name)
                pattern=r'\./src/[\w.-]+\.js' if key=='@astra/engine' else r'\./[\w.-]+\.js'
                if not isinstance(src,str) or not re.fullmatch(pattern,src) or (installed/src).resolve()!=installed/src:
                    raise ValueError(f'Missing public engine entry {name}')
                data=tar.extractfile('package/'+src[2:]).read()
                if data!=(installed/src).read_bytes():
                    raise ValueError(f'Installed engine differs for {name}')
                result[name]=data.decode('utf8')
            return result,dict(version=pin['version'], integrity=pin['integrity'], exports=list(result))

def locked_engine(project, *entries):
    result,_=_verified(project,'@astra/engine',['./'+name for name in entries])
    return {name[2:]:src for name,src in result.items()}

if __name__=='__main__':
    project=Path(sys.argv[1])
    pkg=json.loads((project/'package.json').read_bytes())
    keys=['@astra/engine']
    if any('@astra/resource-kit' in pkg.get(dep,{}) for dep in ('dependencies','devDependencies')):
        keys.append('@astra/resource-kit')
    print(json.dumps({key:_verified(project,key)[1] for key in keys}))
