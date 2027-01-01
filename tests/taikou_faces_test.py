import base64
import gzip
import json
import struct
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from taikou_faces import match, read_cast, unpack


class FaceStudy(unittest.TestCase):
    def test_identity_is_not_the_mesh(self):
        rows = [dict(id=1, name='A', alias='B', identity=1, source='first'),
                dict(id=2, name='C', identity=1, source='second')]
        cast = {'person': ('title', 'second', ['B'])}
        variants = match(rows, cast)['person']['variants']
        self.assertEqual([v['sameSource'] for v in variants], [False, True])
        with self.assertRaises(ValueError):
            match(rows + [dict(rows[0], identity=3)], cast)
        with self.assertRaises(ValueError):
            match([], cast)

    def test_only_literal_table_is_read(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'cast.py'
            path.write_text("raise RuntimeError()\nCAST = {'abc': 1}", encoding='utf8')
            self.assertEqual(read_cast(path), {'abc': 1})

    def test_accessories_follow_the_base_vertices(self):
        def encode(data):
            return base64.b64encode(gzip.compress(data)).decode()
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'model.js'
            face = encode(bytes(5414 * 48))
            def save(last):
                data = [face, encode(bytes(3 * 48)),
                        encode(struct.pack('<3H', 5414, 5415, last)), face, None]
                path.write_text('window.packedFaces[0]=' + json.dumps(data), encoding='utf8')
            save(5416)
            self.assertEqual(len(unpack(path, 0)), 64)
            with self.assertRaises(ValueError):
                unpack(path, 1)
            for last in [5413, 5417]:
                save(last)
                with self.assertRaises(ValueError):
                    unpack(path, 0)


if __name__ == '__main__':
    unittest.main()
