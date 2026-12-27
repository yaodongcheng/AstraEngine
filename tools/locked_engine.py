"""Read requested public entries from the project's verified, local npm dependency."""
import base64,hashlib,json,tarfile
from pathlib import Path

def locked_engine(project, *entries):
    root=Path(project).resolve()
    key='@astra/engine'
    package=json.loads((root/'package.json').read_bytes())
    spec=package['dependencies'][key]
    pin=json.loads((root/'package-lock.json').read_bytes())['packages']['node_modules/'+key]
    if not spec.startswith('file:vendor/') or pin['resolved']!=spec:
        raise ValueError('Expected matching local engine dependency and lock')
    archive=(root/spec[5:]).resolve()
    if archive.parent!=root/'vendor' or archive.suffix!='.tgz':
        raise ValueError('Bad engine archive path')
    installed=root/'node_modules'/key
    with archive.open('rb') as f:
        digest=base64.b64encode(hashlib.file_digest(f,'sha512').digest()).decode()
        if pin['integrity']!='sha512-'+digest:
            raise ValueError('Engine archive checksum mismatch')
        f.seek(0)
        with tarfile.open(fileobj=f,mode='r:gz') as tar:
            pkg=json.loads(tar.extractfile('package/package.json').read())
            if pkg['name']!=key or pkg['version']!=pin['version'] or pkg!=json.loads((installed/'package.json').read_bytes()):
                raise ValueError('Installed engine and package disagree')
            result={}
            for name in entries:
                src=pkg['exports'].get('./'+name)
                if not src or not src.startswith('./src/') or '..' in Path(src).parts:
                    raise ValueError(f'Missing public engine entry {name}')
                data=tar.extractfile('package/'+src[2:]).read()
                if data!=(installed/src).read_bytes():
                    raise ValueError(f'Installed engine differs for {name}')
                result[name]=data.decode('utf8')
    return result
