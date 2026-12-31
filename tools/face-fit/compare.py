"""Run off-line controls. No third-party geometry enters the Shijo pack."""
import json
import sys
from pathlib import Path
from time import perf_counter

import numpy as np
import trimesh as tm
from mesh import directory, library, roi, metrics


def obj(file):
    points, groups = [], {}
    with file.open(encoding='utf8') as lines:
        for line in lines:
            if line.startswith('v '):
                points.append([float(x) for x in line.split()[1:4]])
            elif line.startswith('usemtl '):
                group = groups.setdefault(line.split()[1], set())
            elif line.startswith('f ') and groups:
                group.update(int(k.split('/')[0])-1 for k in line.split()[1:])
    return np.array(points), groups


def controls(deps, target):
    base = deps/'ICT-FaceKit'
    v, groups = obj(base/'generic_neutral_mesh.obj')
    face = sorted(groups['M_Face'])
    eyes = np.array([v[list(groups['M_Sclera'+s])].mean(0) for s in ('Left', 'Right')])
    scale = 2*target.eye/np.linalg.norm(eyes[0]-eyes[1])
    aligned = (v[face]-eyes.mean(0))[:, [0, 2, 1]]*scale+[0, target.depth, 0]
    pts = aligned[roi(aligned)]
    d = tm.proximity.closest_point(target.skin, pts)[1]
    info = dict(vertices=len(v), parts=len(groups), face=len(face), scale=scale,
                alignedToFemale=[len(d), *np.percentile(d, [50, 95])])
    for key in ('identity000', 'eyeBlink_L'):
        comp, other = obj(base/(key+'.obj'))
        assert comp.shape == v.shape and other == groups
        delta = (comp-v)[face]*scale
        info[key] = int((np.linalg.norm(delta, axis=1) > .01).sum())
    base = deps/'mpfb2'
    neutral = obj(base/'base.obj')[0]
    result = dict(vertices=len(neutral))
    for name in ('chin-height-incr', 'nose-scale-horiz-incr'):
        data = np.loadtxt(base/(name+'.target.gz'))
        indices = data[:, 0].astype(int)
        edited = neutral.copy()
        edited[indices] += data[:, 1:]
        dist = np.linalg.norm(edited-neutral, axis=1)
        result[name] = dict(changed=int((dist > 0).sum()), maximumNative=float(dist.max()))
    return dict(ict=info, mpfb=result)


def main():
    folder = directory()
    heads = library(folder)
    src, dst = heads[-1], heads[1]
    report = controls(Path(sys.argv[2]), dst)
    print(report, flush=True)
    # Identical full template, sparse landmarks and target for both controls.
    ids = np.array([src.v[:, 1].argmax(), *[
        np.linalg.norm(src.v-[s*src.eye, 115, 0], axis=1).argmin() for s in (-1, 1)]])
    marks = src.v[ids].copy()
    marks[0] = dst.tip
    marks[1:, 0] += np.array([-1, 1])*(dst.eye-src.eye)
    # Without constraints the isolated mouth shell migrates to the back
    # of the head and the tiny UV islands make the affine solve singular.
    components = sorted(tm.graph.connected_components(src.skin.edges, min_len=1), key=len)
    anchors = np.concatenate(components[:-1])
    ids = np.r_[ids, anchors]
    marks = np.vstack([marks, src.v[anchors]])
    for name, steps in [('amberg', [[.05, 10, .5, 3], [.02, 4, .5, 3]]),
                        ('sumner', [[1, .001, 1, 1000, 0], [10, .001, 1, 1000, 0]])]:
        start = perf_counter()
        solver = getattr(tm.registration, 'nricp_'+name)
        options = dict(face_pairs_type='edge') if name == 'sumner' else {}
        try:
            v = solver(src.skin.copy(), dst.skin.copy(), ids, marks.copy(), steps=steps, **options)
            if not np.isfinite(v).all():
                raise ArithmeticError('non-finite result')
            np.save(folder/(name+'.npy'), v)
            report[name] = dict(seconds=perf_counter()-start, **metrics(src, dst, v))
        except Exception as error:
            report[name] = dict(error=repr(error))
        print(name, report[name], flush=True)
        (folder/'controls.json').write_text(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
