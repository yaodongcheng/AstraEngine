"""Build a new local study from the PC source tree and a read-only verified lock."""
import sys, json, hashlib, base64
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PC = ROOT/'ResourceLibrary/architecture/jp-sengoku/studies/pc-town'
GAME = ROOT.parent/'AstraProjects/Taikou3d'
sys.path.insert(0, str(PC))
import build as pc
from locked_engine import locked_engine

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def local(name):
    return (HERE/name).read_text('utf8')

def patch(src, before, after):
    if src.count(before) != 1:
        raise ValueError('Verify PC input: '+before)
    return src.replace(before, after)

def build(out, control=False, field=False, shared_light=False, merchants=False, district=False, machiya=False, soil=False, imprint=False, wake=False):
    imprint=imprint or wake
    soil=soil or imprint
    machiya=machiya or soil
    district=district or machiya
    merchants=merchants or district
    shared_light=shared_light or merchants
    field=field or shared_light
    if field and control: raise ValueError('choose one build')
    out.mkdir(parents=True, exist_ok=False)
    inputs = [PC/'playable/Town.html', GAME/'package-lock.json', PC/'build.py']
    inputs += sorted((PC/'src').glob('*.*')) + [PC/'data'/p for p in ('street.bin','panels.json','surface.webp','branch.webp')]
    read = pc.read
    if not control:
        from daylight import inject
        pool = locked_engine(GAME,'resources')['resources']
        mats = [GAME/'labs/front/sources'/f'{m}_{kind}_1k.jpg'
                for m in ('brown_mud_03','weathered_planks') for kind in ('diff','nor_gl','arm')]
        if field:
            from field import refine
            mats += [GAME/'labs/front/sources'/f'{m}_disp_1k.jpg' for m in ('brown_mud_03','weathered_planks')]
        if soil:
            mats += [GAME/'labs/front/sources'/f'forest_ground_04_{kind}_1k.jpg'
                     for kind in ('diff','nor_gl','arm','disp')]
        life=ROOT/'tools/kiyosu/lifetime.js'
        inputs += mats+[life]
        encoded = json.dumps([base64.b64encode(p.read_bytes()).decode() for p in mats])
        if shared_light:
            from shared_light import integration
            integrate=integration(patch,local)
        def transform(name):
            src=inject(name, read(name), patch, local, pool, encoded, life.read_text('utf8'))
            if field: src=refine(name,src,patch,local)
            if shared_light: src=integrate(name,src)
            if merchants:
                from merchant import furnish
                src=furnish(name,src,patch,local)
            if district:
                from district import deepen
                src=deepen(name,src,patch,local)
            if machiya:
                from machiya import renovate
                src=renovate(name,src,patch,local)
            if soil:
                from soil import resurface
                src=resurface(name,src,patch,local)
            if imprint:
                from imprint import stamp
                src=stamp(name,src,patch,local)
            if wake:
                from shoal import water
                src=water(name,src,patch,local)
            return src
        pc.read = transform
    try:
        pc.build(GAME,out/'Town.html',sole=True,hem=True,fit_camera=True,track_lift=True)
    finally:
        pc.read = read
    inputs += [p for p in HERE.iterdir() if p.suffix in ('.py','.js','.glsl')]
    (out/'inputs.json').write_text(json.dumps({str(p):sha(p) for p in inputs},indent=2),'utf8')
    base, trial = [json.loads((folder/'Town.json').read_bytes()) for folder in (PC/'playable',out)]
    assert trial['controlHash'] == base['controlHash']
    if field:
        (out/'Street.html').write_bytes((HERE/'street.html').read_bytes())
    print('Changes vs playable', [k for k,s in trial['sections'].items() if s['sha256']!=base['sections'][k]['sha256']])

if __name__ == '__main__':
    build(Path(sys.argv[1]).resolve(), '--control' in sys.argv, '--field' in sys.argv, '--shared-light' in sys.argv, '--merchants' in sys.argv, '--district' in sys.argv, '--machiya' in sys.argv, '--soil' in sys.argv, '--imprint' in sys.argv, '--wake' in sys.argv)
