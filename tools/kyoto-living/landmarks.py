"""Fit the four existing R20 atlas portraits. Only numeric correspondences leave this step."""
import json
import sys
from pathlib import Path

import mediapipe as mp
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from portrait import topology, landmarks

root = Path(sys.argv[1])
base = root.parent / "kyoto-life-r20"
reference, _ = topology(base / "face-01/canonical_face_model.obj")
source = root / 'faces' if len(sys.argv)>2 and sys.argv[2]=='extra' else base
pixels = np.asarray(Image.open(source / "atlas.png").convert("RGB"))
assert pixels.shape == (1254, 1254, 3)
rows = []
for idx in range(4):
    with mp.solutions.face_mesh.FaceMesh(static_image_mode=True, max_num_faces=2) as mesh:
        pos, uv = landmarks(mesh, pixels, reference, region=[627 * (idx % 2), 627 * (idx // 2), 627, 627])
        assert np.isfinite(pos).all() and np.isfinite(uv).all()
        print(idx, uv[1] * 1254, pos[1])
        rows.append(np.column_stack((uv, pos)).round(7).tolist())
with ((root if source==base else source) / "profiles.json").open("x", encoding="utf8") as handle:
    json.dump(rows, handle, separators=(',', ':'))
