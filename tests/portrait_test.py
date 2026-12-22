"""Offline portrait math and glTF regression tests. No models required."""
import base64
import importlib.util
import unittest
from pathlib import Path
from types import SimpleNamespace as Obj

import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('portrait', Path(__file__).resolve().parents[1]/'tools/portrait.py')
portrait = importlib.util.module_from_spec(spec)
spec.loader.exec_module(portrait)


class Portrait(unittest.TestCase):
    def test_oblique_atlas_preserves_both_eyes(self):
        half = np.random.default_rng(19).normal(size=(234, 3)) * .025
        half[:, 0] = -abs(half[:, 0])
        half[0] = [-.07, 0, 0]
        half[220] = [-.07, .002, 0]
        half[33] = [-.046, .025, .01]
        half[133] = [-.021, .025, .01]
        ref = np.vstack([half, half * [-1, 1, 1]])
        ref[[367, 362]] = ref[[362, 367]]
        ref[[267, 263]] = ref[[263, 267]]
        ref[[0, 234]] = ref[[234, 0]]
        for sign in [-1, 1]:
            xyz = ref * [1, -1, -1] + [.5, .5, 0]
            xyz[:, 2] -= ref[:, 0] * sign
            face = Obj(landmark=[Obj(x=x, y=y, z=z) for x, y, z in xyz])
            mesh = Obj(process=lambda _: Obj(multi_face_landmarks=[face]))
            projection = {}
            _, uv = portrait.landmarks(mesh, np.zeros((100, 100, 3)), ref,
                                       projection=projection)
            np.testing.assert_array_equal(uv, xyz[:, :2])
            weights = np.array(projection['weights'])
            np.testing.assert_array_equal(weights[[33, 133, 362, 263]], 0)
            hidden, visible = (220, 454) if sign == 1 else (454, 220)
            self.assertEqual(projection['opposite'][hidden], visible)
            np.testing.assert_array_equal(weights[[hidden, visible]], [1, 0])

    def test_hidden_cheek_uses_visible_uv_in_both_directions(self):
        half = np.random.default_rng(24).normal(size=(234, 3)) * .03
        half[:, 0] = -abs(half[:, 0])
        ref = np.vstack([half, half * [-1, 1, 1]])
        ref[234] = [-.07, 0, 0]
        ref[0] = [.07, 0, 0]
        ref[454] = [.07, .001, 0]
        ref[220] = [-.07, .001, 0]
        uv = np.random.default_rng(28).random((468, 2))
        for sign in [-1, 1]:
            camera = ref.copy()
            camera[:, 2] += camera[:, 0] * sign
            points, fixed = portrait.fit_face(camera, uv, ref)
            source, dest = (454, 220) if sign == 1 else (220, 454)
            np.testing.assert_allclose(fixed[dest], uv[source])
            np.testing.assert_allclose(fixed[source], uv[source])
            np.testing.assert_allclose(points[dest], points[source] * [-1, 1, 1])
        np.testing.assert_array_equal(portrait.fit_face(ref, uv, ref)[1], uv)
        blink = portrait.blink_delta(ref, ref)
        np.testing.assert_allclose((ref + blink)[159], (ref + blink)[145])
        np.testing.assert_allclose(blink[1], 0)

    def test_portrait_pose_and_expression(self):
        points = np.random.default_rng(42).normal(size=(468, 3)) * .03
        turned = points[:, [2, 1, 0]] * [-1800, 1800, 1800] + [256, 200, 1]
        np.testing.assert_allclose(portrait.align(turned, points), points, atol=1e-10)
        with self.assertRaises(ValueError):
            portrait.align(np.zeros_like(points), points)
        turned[13, 1] += 9
        delta = portrait.align(turned, points) - points
        np.testing.assert_allclose(delta[13], [0, .005, 0], atol=1e-10)

        doc = portrait.gltf(points, np.zeros((468, 2)), np.array([[0, 1, 2]]),
                            {'smile': delta}, Image.new('RGB', (8, 8)))
        mesh = doc['meshes'][0]
        self.assertEqual(mesh['extras']['targetNames'], ['smile'])
        self.assertEqual(mesh['weights'], [0])
        acc = doc['accessors'][mesh['primitives'][0]['targets'][0]['POSITION']]
        view = doc['bufferViews'][acc['bufferView']]
        self.assertEqual(view['byteOffset'] % 4, 0)
        data = base64.b64decode(doc['buffers'][0]['uri'].split(',')[1])
        actual = np.frombuffer(data, dtype='<f4', offset=view['byteOffset'])
        np.testing.assert_allclose(actual, delta.ravel(), atol=1e-8)

    def test_portrait_multiple_candidates_require_hint(self):
        half = np.random.default_rng(44).random((234, 3))
        xyz = np.vstack([half, half * [-1, 1, 1]])
        def face(x):
            pts = [Obj(x=a, y=b, z=c) for a, b, c in xyz]
            pts[1] = Obj(x=x, y=.5, z=0)
            return Obj(landmark=pts)
        mesh = Obj(process=lambda _: Obj(multi_face_landmarks=[face(.25), face(.75)]))
        rgb = np.zeros((80, 100, 3))
        for hint in [None, (50, 40)]:
            with self.assertRaises(ValueError):
                portrait.landmarks(mesh, rgb, xyz, hint)
        _, uv = portrait.landmarks(mesh, rgb, xyz, (75, 40))
        np.testing.assert_allclose(uv[1], [.75, .5])


if __name__ == '__main__':
    unittest.main()
