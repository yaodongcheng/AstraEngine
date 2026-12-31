"""Offline lip-track checks. No recordings or game assets required."""
import base64
import json
from pathlib import Path
import unittest

import numpy as np
from shijo_pronunciation import JA, REST, articulation, bake_reading, pinyin


def samples(lang, phrases):
    data = bake_reading(lang, phrases, np.full(86400, .2))
    return np.frombuffer(base64.b64decode(data), np.uint8).reshape(-1, 3) / 255


class ArticulationTests(unittest.TestCase):
    def test_contact(self):
        for onset in 'bpm':
            a = samples('zh', [(80, '40 '+onset+'u')])
            self.assertEqual(a[10, 0], 0)
            self.assertGreater(a[10, 2], .75)
        f = samples('zh', [(80, '40 fu')])
        self.assertGreater(f[10, 0], 0)
        self.assertLess(f[:, 2].max(), .5)

    def test_vowel_between_contacts(self):
        for reading in ['298 pi 314 bu', '298 mi 314 pa']:
            a = samples('zh', [(344, reading)])
            self.assertFalse(a[[75, 76, 79, 80], 0].any())
            self.assertGreater(a[77:79, 0].min(), .30)
            self.assertLess(a[77:79, 2].max(), .08)

    def test_language_changes_rounding(self):
        zh, ja = (samples(lang, [(80, '40 bu')]) for lang in ('zh', 'ja'))
        self.assertGreater(zh[17, 1] - ja[17, 1], .5)
        self.assertEqual(pinyin('lian')[1:], pinyin('xian')[1:])
        self.assertTrue(pinyin('qian')[2])

    def test_mora_context(self):
        self.assertEqual(articulation('ja', ':', '', JA['o'])[1], [JA['o']])
        for mora in ['Q', 'N']:
            self.assertEqual(articulation('ja', mora, 'pa', REST)[0], 'm')
            self.assertEqual(articulation('ja', mora, 'te', REST)[0], '')
        a = samples('ja', [(143, '84 ma 99 Q 117 te')])
        self.assertLess(a[27, 2], .2)
        self.assertGreater(a[27, 0], .1)

    def test_recording_layout(self):
        data = json.loads(Path(__file__).with_name('shijo-readings.json').read_bytes())
        self.assertEqual(set(data.pop('sha256')), set(data))
        for key, phrases in data.items():
            a = samples(key[:2], phrases)
            self.assertEqual(a.shape, (136, 3))
            self.assertFalse(a[[0, -1]].any())
            self.assertLessEqual(abs(np.diff(a[:, 0])).max(), 90/255)
            for (end, _), (_, line) in zip(phrases, phrases[1:]):
                self.assertFalse(a[(end+8)//4:int(line.split()[0])//4-1].any())

    def test_reject_bad_annotations(self):
        for phrases in [[(30, '40 ba')], [(541, '40 ba')], [(80, '40 ba 36 ma')],
                        [(60, '40 pi'), (90, '50 bu')], [(80, '40')]]:
            with self.assertRaises(ValueError):
                samples('zh', phrases)


if __name__ == '__main__':
    unittest.main()
