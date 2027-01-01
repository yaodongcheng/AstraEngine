"""Read the local neutral skin in millimetres, preserving the original vertex order."""
import base64
import gzip
import json
from pathlib import Path
import re
import sys

import numpy as np
import trimesh as tm


def directory():
    name = sys.argv[1]
    if not re.fullmatch(r'r\d+[a-z]?', name):
        raise ValueError(name)
    return Path(__file__).resolve().parents[2]/'ResourceLibrary/reference/studies/kyoto-cast-local'/name


def unpack(raw, dtype, width):
    return np.frombuffer(gzip.decompress(base64.b64decode(raw)), dtype).reshape(-1, width)


class Head:
    def __init__(self, m):
        self.id = m['id']
        self.shape = np.array(m['shape'])*1000
        self.eye, self.depth, self.height, lip = self.shape
        self.lip = lip-self.height
        rows = unpack(m['v'], '<f', 12)
        self.v = rows[:, :3].astype(float)*1000-[0, 0, self.height]
        self.normals = rows[:, 3:6]
        self.uv = rows[:, 6:8]
        self.f = unpack(m['i'], '<u2', 3).astype(int)
        # Children have separate oral solids in the skin buffer.
        keep = (rows[self.f, 10] >= 0).all(axis=1)
        self.skin_faces = self.f[keep]
        self.skin = tm.Trimesh(self.v, self.f[keep], process=False)
        self.skin.remove_unreferenced_vertices()
        self.tip = self.v[self.v[:, 1].argmax()]
        self.child = self.id.startswith('J1-')
        assert len(rows) == m['count'] and np.isfinite(self.v).all()


def library(folder):
    rows = json.loads((folder/'library.json').read_text())
    assert [m['model'] for m in rows] == [0, 1, 2, 3, 4, 5, 10]
    return [Head(m) for m in rows]


def roi(v):
    x, y, z = v.T
    return (y > 42) & (z > -115) & (z < 65) & (np.abs(x) < 79)


def metrics(src, dst, v, samples=3000):
    # Exact nearest triangle on the entire opposing skin, sampled in both directions.
    fit = tm.Trimesh(v, src.f, process=False)
    def distances(a, b):
        pts = tm.sample.sample_surface(a, samples*4, seed=417)[0]
        pts = pts[roi(pts)][:samples]
        dist = tm.proximity.closest_point(b, pts)[1]
        return [len(pts), *np.percentile(dist, [50, 95]).round(4).tolist()]
    n = src.skin.face_normals
    dot = (fit.face_normals*n).sum(axis=1)
    return dict(toTarget=distances(fit, dst.skin), toFit=distances(dst.skin, fit),
                reversed=int((dot <= 0).sum()), collapsed=int((fit.area_faces < .05*src.skin.area_faces).sum()))
