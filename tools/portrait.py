"""Offline single-face study. Exports an open facial surface, never a complete head."""
import argparse
import base64
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image


def topology(path):
    vertices, faces = [], []
    for line in path.read_text(encoding="utf8").splitlines():
        fields = line.split()
        if fields[:1] == ["v"]:
            vertices.append([float(x) for x in fields[1:]])
        elif fields[:1] == ["f"]:
            faces.append([int(x.split("/")[0]) - 1 for x in fields[1:]])
    v, f = np.asarray(vertices), np.asarray(faces)
    if (v.shape != (468, 3) or not np.isfinite(v).all() or f.shape != (898, 3)
            or f.min() < 0 or f.max() >= len(v)):
        raise ValueError("Expected MediaPipe canonical_face_model.obj")
    return v / 100, f  # canonical centimetres to glTF metres


def align(points, reference):
    """Fit one similarity transform at eye corners, temples and nose bridge."""
    stable = [33, 133, 362, 263, 127, 356, 168, 6, 197, 195, 234, 454]
    a, b = points[stable], reference[stable]
    x, y = a - a.mean(0), b - b.mean(0)
    u, s, vt = np.linalg.svd(x.T @ y)
    sign = np.array([1, 1, np.linalg.det(u @ vt)])
    if s[1] < 1e-12:
        raise ValueError("Degenerate face")
    rotation = (u * sign) @ vt
    return (points - a.mean(0)) @ rotation * ((s @ sign) / (x*x).sum()) + b.mean(0)


def mirror_map(reference):
    # The canonical mesh has a centre seam and no triangles straddling it.
    positions = {tuple(p): i for i, p in enumerate(reference)}
    return np.array([positions[(-x, y, z)] for x, y, z in reference])


def atlas_layout(path):
    """Read the standard face UV island in glTF's top-left convention."""
    texcoords = []
    layout = np.full((468, 2), np.nan)
    for line in path.read_text(encoding="utf8").splitlines():
        fields = line.split()
        if fields[:1] == ["vt"]:
            texcoords.append([float(fields[1]), 1 - float(fields[2])])
        if fields[:1] == ["f"]:
            for token in fields[1:]:
                vertex, tex = token.split("/")[:2]
                layout[int(vertex)-1] = texcoords[int(tex)-1]
    if not np.isfinite(layout).all():
        raise ValueError("Expected canonical UVs for all landmarks")
    return layout


def projection_weights(reference, hidden):
    """Blend samples only outside the eyes, nose, and mouth. Never lerp UVs across eyes."""
    x, y, _ = reference.T
    eye_band = np.clip(1 - np.abs(y - .03)/.028, 0, 1)
    inner = .032 + .018*eye_band
    fade = np.clip((np.abs(x) - inner)/.014, 0, 1)
    fade[(y > .014) & (y < .047) & (np.abs(x) < .051)] = 0
    return hidden * fade * fade * (3 - 2*fade)


def fit_face(camera, uv, reference, repair=True):
    """Regularize oblique views before reusing the visible side's UVs."""
    points = align(camera, reference)
    across = camera[454] - camera[234]
    yaw = across[2] / max(np.linalg.norm(across), 1e-9)
    if repair and abs(yaw) > .23:
        opposite = mirror_map(reference)
        # Camera +Z points towards the viewer. Avoid projecting the occluded cheek.
        hidden = reference[:, 0] * yaw < 0
        uv = uv.copy()
        uv[hidden] = uv[opposite[hidden]]
        symmetric = (points + points[opposite] * [-1, 1, 1]) * .5
        points = .65 * symmetric + .35 * reference
    return points, uv


def landmarks(mesh, rgb, reference, nose=None, repair=True, projection=None):
    detected = mesh.process(rgb).multi_face_landmarks or []
    h, w = rgb.shape[:2]
    if nose is not None:
        x, y = nose
        detected = [f for f in detected
                    if np.hypot(f.landmark[1].x*w-x, f.landmark[1].y*h-y) < min(w, h)*0.06]
    if len(detected) != 1:
        raise ValueError(f"Expected one matching face, got {len(detected)}")
    xyz = np.array([(p.x, p.y, p.z) for p in detected[0].landmark])
    # MediaPipe z is relative to image width, negative towards the camera.
    points, uv = fit_face(xyz * [w, -h, -w], xyz[:, :2], reference, repair)
    if projection is not None and repair and not np.array_equal(uv, xyz[:, :2]):
        # The viewer bakes the two projections into one UV island before animation.
        # A generic glTF reader keeps the source gaze, even without that step.
        hidden = np.any(uv != xyz[:, :2], axis=1)
        projection.update(opposite=mirror_map(reference).tolist(),
                          weights=projection_weights(reference, hidden).round(5).tolist())
        uv = xyz[:, :2]
    return points, uv


def expression_delta(target, base, reference):
    # Remove residual pose drift at the scalp and bound outliers from different views.
    delta = target - base
    delta = .5 * (delta + delta[mirror_map(reference)] * [-1, 1, 1])
    x, y, _ = reference.T
    fade = np.clip((.073 - abs(x)) / .025, 0, 1) * np.clip((.075 - y) / .025, 0, 1)
    limit = np.minimum(1, .012 / np.maximum(np.linalg.norm(delta, axis=1), 1e-9))
    return delta * (fade * limit)[:, None]


def blink_delta(points, reference):
    upper = np.array([246, 161, 160, 159, 158, 157, 173])
    lower = np.array([7, 163, 144, 145, 153, 154, 155])
    opposite = mirror_map(reference)
    top = np.r_[upper, opposite[upper]]
    bottom = np.r_[lower, opposite[lower]]
    line = .22 * points[top] + .78 * points[bottom]
    delta = np.zeros_like(points)
    delta[top], delta[bottom] = line - points[top], line - points[bottom]
    return delta


def gltf(points, uv, triangles, deltas, image):
    data, views, accessors = bytearray(), [], []

    def append(array, kind, index=False):
        values = np.asarray(array, dtype="<u2" if index else "<f4")
        data.extend(bytes(-len(data) % 4))
        views.append(dict(buffer=0, byteOffset=len(data), byteLength=values.nbytes,
                          target=34963 if index else 34962))
        data.extend(values.tobytes())
        acc = dict(bufferView=len(views)-1, componentType=5123 if index else 5126,
                   count=len(values), type=kind)
        if kind == "VEC3":
            acc.update(min=values.min(0).tolist(), max=values.max(0).tolist())
        accessors.append(acc)
        return len(accessors)-1

    primitive = dict(attributes=dict(POSITION=append(points, "VEC3"),
                                     TEXCOORD_0=append(uv, "VEC2")),
                     indices=append(triangles.ravel(), "SCALAR", True), material=0)
    mesh = dict(primitives=[primitive])
    if deltas:
        primitive["targets"] = [dict(POSITION=append(d, "VEC3")) for d in deltas.values()]
        mesh.update(weights=[0]*len(deltas), extras=dict(targetNames=list(deltas)))
    png = io.BytesIO()
    image.save(png, format="PNG")
    texture = "data:image/png;base64," + base64.b64encode(png.getvalue()).decode()
    binary = "data:application/octet-stream;base64," + base64.b64encode(data).decode()
    return dict(asset=dict(version="2.0"), scene=0, scenes=[dict(nodes=[0])],
                nodes=[dict(mesh=0)], meshes=[mesh], accessors=accessors, bufferViews=views,
                buffers=[dict(uri=binary, byteLength=len(data))], images=[dict(uri=texture)],
                textures=[dict(source=0)], extensionsUsed=["KHR_materials_unlit"],
                materials=[dict(doubleSided=True, extensions=dict(KHR_materials_unlit={}),
                                pbrMetallicRoughness=dict(baseColorTexture=dict(index=0)))])


def extract(mesh, segmenter, reference, triangles, row, folder, root, layout):
    def load(path):
        with Image.open(root / path) as src:
            image = src.convert("RGBA")
        gray = Image.new("RGBA", image.size, (128, 128, 128, 255))
        rgb = np.array(Image.alpha_composite(gray, image).convert("RGB"))
        return image, rgb

    image, rgb = load(row["image"])
    projection = {}
    points, uv = landmarks(mesh, rgb, reference, row.get("nose"), row.get("repair", True), projection)
    expressions = row.get("expressions", {})
    deltas = {}
    if expressions:
        driver = load(row["driver"])[1] if "driver" in row else rgb
        base = landmarks(mesh, driver, reference, None if "driver" in row else row.get("nose"),
                         repair=False)[0]
        for name, path in expressions.items():
            target = landmarks(mesh, load(path)[1], reference, repair=False)[0]
            deltas[name] = expression_delta(target, base, reference)
    if row.get("blink"):
        if "blink" in deltas:
            raise ValueError("blink already provided")
        deltas["blink"] = blink_delta(points, reference)
    asset = gltf(points, uv, triangles, deltas, image)
    if projection:
        projection["layout"] = layout.round(7).tolist()
        asset["meshes"][0].setdefault("extras", {})["faceProjection"] = projection
    folder.mkdir()
    (folder / "face.gltf").write_text(json.dumps(asset, allow_nan=False), encoding="utf8")
    if segmenter and row.get("clothes", False):
        import mediapipe as mp
        mask = segmenter.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)).category_mask
        alpha = np.where(mask.numpy_view() == 4, np.asarray(image)[:, :, 3], 0)
        image.putalpha(Image.fromarray(alpha))
        image.save(folder / "clothes.png")


def main():
    import mediapipe as mp
    from contextlib import ExitStack
    from mediapipe.tasks.python import BaseOptions, vision

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("canonical", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--selfie", type=Path)
    args = parser.parse_args()
    rows = json.loads(args.manifest.read_text(encoding="utf-8-sig"))
    reference, triangles = topology(args.canonical)
    layout = atlas_layout(args.canonical)
    if any(row.get("clothes") for row in rows) and not args.selfie:
        parser.error("clothes requires --selfie (SelfieMulticlass)")
    with ExitStack() as stack:
        mesh = stack.enter_context(mp.solutions.face_mesh.FaceMesh(
            static_image_mode=True, max_num_faces=2, min_detection_confidence=0.5))
        segmenter = None
        if args.selfie:
            options = vision.ImageSegmenterOptions(
                base_options=BaseOptions(model_asset_buffer=args.selfie.read_bytes()),
                output_category_mask=True, output_confidence_masks=False)
            segmenter = stack.enter_context(vision.ImageSegmenter.create_from_options(options))
        args.output.mkdir()
        for i, row in enumerate(rows):
            print(i, row["image"], flush=True)
            extract(mesh, segmenter, reference, triangles, row, args.output / str(i),
                    args.manifest.parent, layout)


if __name__ == "__main__":
    main()
