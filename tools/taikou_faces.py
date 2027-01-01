"""Read-only check of the local Taikou portrait study and a consumer's CAST table."""
import argparse
import ast
import base64
import gzip
import hashlib
import json
import struct
from pathlib import Path


def read_cast(path):
    for stmt in ast.parse(path.read_text(encoding='utf-8-sig')).body:
        if isinstance(stmt, ast.Assign) and any(
                isinstance(t, ast.Name) and t.id == 'CAST' for t in stmt.targets):
            return ast.literal_eval(stmt.value)
    raise ValueError('Missing CAST table')


def match(rows, cast):
    result = {}
    for key, (_, asset, names) in cast.items():
        hits = [m for m in rows if m['name'] in names or m.get('alias') in names]
        identities = {m['identity'] for m in hits}
        if len(identities) != 1:
            raise ValueError(f'{key}: missing or ambiguous identity {sorted(identities)}')
        identity = identities.pop()
        family = [m for m in rows if m['identity'] == identity]
        result[key] = dict(identity=identity, game=asset, variants=[
            dict(id=m['id'], source=m['source'], sameSource=m['source'] == asset)
            for m in family])
    return result


def unpack(path, number):
    prefix, sep, data = path.read_text(encoding='utf-8-sig').partition('=')
    if not sep or prefix != f'window.packedFaces[{number}]':
        raise ValueError(f'Wrong model id in {path}')
    fields = json.loads(data)
    if len(fields) != 5:
        raise ValueError(f'Wrong field count in {path}')
    face, extra, indices, neutral, rest = [
        gzip.decompress(base64.b64decode(field, validate=True)) if field is not None else None
        for field in fields]
    if len(face) != 5414 * 48 or len(neutral) != len(face):
        raise ValueError(f'Wrong head layout in {path}')
    if len(extra) % 48 or (rest is not None and len(rest) != len(extra)):
        raise ValueError(f'Wrong accessory layout in {path}')
    if len(indices) % 6 or any(not 5414 <= i < 5414 + len(extra) // 48
                              for i, in struct.iter_unpack('<H', indices)):
        raise ValueError(f'Bad accessory indices in {path}')
    return hashlib.sha256(neutral).hexdigest()


def audit(folder, cast):
    catalog = folder / 'catalog.json'
    rows = json.loads(catalog.read_bytes())
    if [m['id'] for m in rows] != list(range(1292)):
        raise ValueError('Incomplete or reordered catalog')
    previous = json.loads((folder.parent / 'catalog.json').read_bytes())
    neutral, restored = {}, []
    for m in rows:
        i, identity = m['id'], m['identity']
        model = Path('模型') / f'{i}.js'
        photo = f'{i}-画中方向.jpg'
        digest = unpack(folder / model, i)
        if digest != neutral.setdefault(identity, digest):
            raise ValueError(f'{i}: variant changed neutral face')
        image = folder / '成片' / photo
        if not image.stat().st_size:
            raise ValueError(f'{i}: empty render')
        if identity == 517:
            if (m != previous[i] or
                    (folder / model).read_bytes() != (folder.parent / model).read_bytes() or
                    image.read_bytes() != (folder.parent / '新近景' / photo).read_bytes()):
                raise ValueError(f'{i}: restore differs from the previous edition')
            restored.append(i)
    if restored != [517, 1172, 1173, 1174]:
        raise ValueError('Unexpected Tokichiro variants')
    if len(neutral) != 1255 or len(set(neutral.values())) != len(neutral):
        raise ValueError('Unexpected neutral identity count')
    return dict(portraits=len(rows), identities=len(neutral), restored=restored,
                catalogSHA256=hashlib.sha256(catalog.read_bytes()).hexdigest(),
                cast=match(rows, cast))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path, help='local 风姿 folder')
    parser.add_argument('cast', type=Path, help='consumer historical_cast.py')
    args = parser.parse_args()
    print(json.dumps(audit(args.folder, read_cast(args.cast)), indent=2))
