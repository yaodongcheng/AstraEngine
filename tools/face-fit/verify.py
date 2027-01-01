"""Rebuild from stored coefficients without reading the fitted residual or the target geometry."""
import hashlib
import json
from types import SimpleNamespace
import numpy as np
import trimesh as tm
from mesh import directory, library, Head
from fit import landmarks, cage, reconstruct, jacobian_check


def check():
    out = directory()
    info = json.loads((out/'results.json').read_text())
    heads = library(out)
    src = heads.pop()
    landmarks(src)
    centers, basis = cage(src)
    payload = centers.tobytes()+basis.tobytes()
    detail = None
    if info['controls'] > basis.shape[1]:
        from detail import detail_basis, separate
        detail = detail_basis(src)
        payload += detail.tobytes()
    digest = hashlib.sha256(payload).hexdigest()
    assert digest == info['basis'] and len(info['results']) == 7
    rebuilt = []
    for i, row in enumerate(info['results']):
        coeff = np.load(out/f'{i}-controls.npy', allow_pickle=False)
        assert coeff.shape == (info['controls'], 3)
        count = basis.shape[1]
        v = reconstruct(src, SimpleNamespace(child=i in (4,5)), basis, coeff[:count])
        if detail is not None:
            v = separate(src, v)+detail@coeff[count:]
        data = np.fromfile(out/f'{i}-param.bin', '<f').reshape(-1, 6)
        h = row['shape'][2]
        expected = v*.001+[0,0,h]
        assert np.max(abs(data[:,:3]-expected)) < 1e-7
        assert np.isfinite(data).all() and jacobian_check(src, v).min() > .099
        refined = np.fromfile(out/f'{i}-free.bin', '<f').reshape(-1,6)
        assert np.isfinite(refined).all() and refined.shape == data.shape
        assert jacobian_check(src, refined[:,:3].astype(float)*1000).min() > .09
        rebuilt.append((v, refined[:,:3]*1000-[0,0,h*1000]))
    # New evaluation samples at fixed cheek, forehead, chin and nasal bridge
    # rays. These are not anatomist annotations or independent scan surfaces.
    heads.append(Head(json.loads((out/'challenge.json').read_text())))
    report=[]
    for h, pair in zip(heads, rebuilt):
        samples = np.array([[-36,240,-30],[36,240,-30],[-21,240,38],[21,240,38],
                            [0,240,-95],[0,240,-19]], float)
        def probe(mesh):
            pts, idx, _ = mesh.ray.intersects_location(samples, np.tile([0,-1,0],(len(samples),1)),multiple_hits=False)
            assert len(idx) == len(samples)
            return pts[idx.argsort(),1]
        target = probe(h.skin)
        row = dict(id=h.id)
        for name,v in zip(('param','free'),pair):
            row[name] = np.round(abs(probe(tm.Trimesh(v, src.f, process=False))-target),3).tolist()
        report.append(row)
    print(json.dumps(report))
    with (out/'probes.json').open('x') as f:
        json.dump(report,f,indent=2)


if __name__ == '__main__':
    check()
