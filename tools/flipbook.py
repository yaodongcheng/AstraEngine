"""Pack ordered straight-alpha sRGB PNG frames with extruded edges (Pillow)."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
from PIL import Image


def pack(src, dest, key, fps, author, source, license_name, columns=None, loop=None):
    if not re.fullmatch('[a-z][a-z0-9_-]{0,47}', key) or not 0 < fps <= 240:
        raise ValueError('id or fps')
    if not all(x.strip() for x in (author, source, license_name)):
        raise ValueError('missing provenance')
    paths = sorted(p for p in src.iterdir() if p.suffix.lower() == '.png')
    count = len(paths)
    if not 1 <= count <= 4096 or any(p.name != f'{i:04d}.png' for i, p in enumerate(paths)):
        raise ValueError('expected consecutive PNG files from 0000.png')
    if loop is not None and (len(loop) != 2 or not 0 <= loop[0] < loop[1] <= count):
        raise ValueError('loop interval')
    columns = math.ceil(math.sqrt(count)) if columns is None else columns
    if not 1 <= columns <= count:
        raise ValueError('columns')
    rows, pad = math.ceil(count/columns), 2
    digest = hashlib.sha256()
    with Image.open(paths[0]) as first:
        w, h = first.size
    tw, th = w + 2*pad, h + 2*pad
    if max(tw*columns, th*rows) > 4096:
        raise ValueError('atlas exceeds 4096 px')
    atlas = Image.new('RGBA', (tw*columns, th*rows))
    for i, path in enumerate(paths):
        digest.update(hashlib.sha256(path.read_bytes()).digest())
        with Image.open(path) as frame:
            if frame.size != (w, h) or frame.format != 'PNG' or frame.mode != 'RGBA' or frame.n_frames != 1:
                raise ValueError(f'expected {w}x{h} static RGBA PNG at {path}')
            if not frame.getbbox():
                raise ValueError(f'empty frame at {path}')
            # Reproduce the four corners too. No colour conversion or alpha blending.
            tile = Image.new('RGBA', (tw, th))
            tile.paste(frame, (pad, pad))
            for j in range(pad):
                tile.paste(frame.crop((0, 0, 1, h)), (j, pad))
                tile.paste(frame.crop((w-1, 0, w, h)), (tw-1-j, pad))
            for j in range(pad):
                tile.paste(tile.crop((0, pad, tw, pad+1)), (0, j))
                tile.paste(tile.crop((0, pad+h-1, tw, pad+h)), (0, th-1-j))
            atlas.paste(tile, (i % columns*tw, i // columns*th))
    png, meta = dest/(key+'.png'), dest/(key+'.json')
    dest.mkdir(parents=True, exist_ok=True)
    if png.exists() or meta.exists():
        raise FileExistsError('choose a fresh asset id or output directory')
    with png.open('xb') as out:
        atlas.save(out, format='PNG')
    data = dict(version=1, id=key, author=author, source=source, license=license_name,
                sourceHash=digest.hexdigest(), sha256=hashlib.sha256(png.read_bytes()).hexdigest(),
                colorSpace='srgb', alpha='straight', width=atlas.width, height=atlas.height,
                columns=columns, rows=rows, frames=count, fps=fps, padding=pad, loop=loop)
    with meta.open('x', encoding='utf8', newline='\n') as out:
        json.dump(data, out, indent=2, ensure_ascii=False)
        out.write('\n')
    return data


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('src', type=Path)
    p.add_argument('dest', type=Path)
    p.add_argument('key')
    p.add_argument('--fps', type=float, required=True)
    p.add_argument('--author', required=True)
    p.add_argument('--source', required=True)
    p.add_argument('--license', dest='license_name', required=True)
    p.add_argument('--columns', type=int)
    p.add_argument('--loop', type=int, nargs=2, metavar=('START', 'END_EXCLUSIVE'))
    print(pack(**vars(p.parse_args())))
