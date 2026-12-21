"""Mutation tests. No live project, profile, report, network or browser required."""
import base64
from contextlib import contextmanager, redirect_stdout
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gate_core as gate
from metrics import digest


def encode(a):
    return base64.b64encode(cv2.imencode('.png', a)[1]).decode()


def fixture(image):
    rng = np.random.default_rng(345)
    sample = dict(textures=['known'], faults=[])
    for key in ('full','base','geometry','lit','noShadow','other'):
        frame = image if key == 'full' else rng.integers(0, 256, (180, 320, 3), dtype=np.uint8)
        sample[key] = dict(data=encode(frame), triangles=2000, shadow=2000, matrix=[int(key == 'other')])
    sample['restored'] = sample['lit'].copy()
    return sample


class GateTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.site = Path(temp.name).resolve()
        self.game = self.site / 'game'
        self.source = self.site / 'refs/0/000.dds'
        self.release = self.game / 'release/index.html'
        self.candidate = self.game / 'candidate/index.html'
        for path in (self.source, self.release, self.candidate):
            path.parent.mkdir(parents=True)
        self.release.write_bytes(b'old')
        self.candidate.write_bytes(b'new')
        self.image = np.zeros((48, 64, 3), dtype=np.uint8)
        Image.fromarray(self.image).save(self.source)
        self.sample = fixture(self.image)
        self.policy = dict(schema=1, sources={'0/000.dds':digest(self.source.read_bytes())},
                           references=str(self.source.parents[1]), project=str(self.game),
                           controls=dict(views=['alternate']), textures=['known'], layouts=1,
                           floor=dict(mae=20, hot=.161, ssim=.61), maxChannelError=0, size=[64,48])
        self.contract = self.site/'contract.json'
        self.contract.write_text(json.dumps(self.policy))
        self.pin = digest(self.contract.read_bytes())

    def check(self, code, reason=None, publish=True):
        @contextmanager
        def fake_browser(*args):
            yield lambda *args: self.sample, 'test fixture'
        with patch.object(gate, 'browser', fake_browser), redirect_stdout(io.StringIO()):
            self.assertEqual(gate.run(self.site, self.pin, publish), code)
        record = json.loads((self.site/'latest/report.json').read_bytes())
        self.assertEqual(record['status'], ('PASS','BLOCKED','ERROR')[code])
        self.assertEqual(self.release.read_bytes(), b'new' if publish and code == 0 else b'old')
        if reason:
            self.assertIn(reason, record['rows'][0]['failures'])
        return record

    def test_exact_pass_and_explicit_promotion(self):
        self.check(0, publish=False)
        self.check(0)

    def test_one_channel_one_pixel_even_with_forged_prior_pass(self):
        self.check(0, publish=False)
        self.image[47, 63, 0] = 1
        self.sample['full']['data'] = encode(self.image)
        row = self.check(1, 'pixels')['rows'][0]
        self.assertEqual(row['worst'], [56,40,8,8])
        self.assertTrue(row['floorPass'])
        self.assertEqual(row['mismatched'], 1)

    def test_flat_card(self):
        self.sample['geometry']['data'] = encode(np.full((180,320,3), 80, np.uint8))
        self.check(1, 'geometry')

    def test_static_light(self):
        self.sample['lit'] = self.sample['base']
        self.check(1, 'sun')

    def test_fake_shadow_and_failed_restore(self):
        self.sample['noShadow'] = self.sample['lit']
        self.check(1, 'shadows')
        self.sample['noShadow'] = self.sample['base']
        self.sample['restored'] = self.sample['base']
        self.check(1, 'shadows')

    def test_fixed_camera_and_unapproved_texture(self):
        self.sample['other'] = self.sample['lit']
        self.check(1, 'view')
        self.sample['textures'].append('reference')
        self.check(1, 'renderPath')

    def test_missing_and_replaced_source(self):
        self.source.write_bytes(b'changed')
        self.check(2)
        self.source.unlink()
        self.check(2)

    def test_tampered_contract(self):
        self.contract.write_bytes(b'{}')
        self.check(2)

    def test_reject_incomplete_evidence_and_timeout(self):
        with patch.object(gate,'audit',return_value=None):
            self.check(1)
        with patch.object(gate,'audit',side_effect=TimeoutError('browser timed out')):
            self.check(2)

    def test_candidate_changed_before_replace(self):
        old_atomic = gate.atomic
        def change(path, data, before_replace=None):
            if path == self.release:
                self.candidate.write_bytes(b'switched')
            old_atomic(path, data, before_replace)
        with patch.object(gate,'atomic',change):
            self.check(2)
        self.assertEqual(list(self.release.parent.iterdir()), [self.release])

    def test_unknown_release_contents(self):
        extra = self.release.with_name('preserve.txt')
        extra.write_bytes(b'untouched')
        self.check(2)
        self.assertEqual(extra.read_bytes(), b'untouched')

    def test_corrupt_frame(self):
        self.sample['geometry']['data'] = '!'
        self.check(2)

    def test_no_batch_average_or_duplicate_ids(self):
        row = self.check(0, publish=False)['rows'][0]
        pair = {'sources': {row['source']: row['sha256'], 'another': 'other hash'}}
        second = dict(row, id=1, source='another', sha256='other hash')
        self.assertTrue(gate.accepted(pair, [second, row]))
        self.assertFalse(gate.accepted(pair, [row, row]))
        self.assertFalse(gate.accepted(pair, [row, dict(second, failures=['shadows'])]))
        self.assertFalse(gate.accepted(pair, [row, dict(second, mismatched=1)]))


if __name__ == '__main__':
    unittest.main()
