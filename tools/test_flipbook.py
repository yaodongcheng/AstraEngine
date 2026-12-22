import tempfile
import unittest
from pathlib import Path
from PIL import Image
from flipbook import pack


class AtlasTest(unittest.TestCase):
    def test_validation_and_extrusion(self):
        with tempfile.TemporaryDirectory(prefix='astra-atlas-') as tmp:
            src = Path(tmp)
            def run():
                return pack(src, src/'out', 'test', 24, 'author', 'test', 'fixture')
            red = (255, 0, 0, 128)
            Image.new('RGBA', (2, 3), red).save(src/'0000.png')
            Image.new('RGBA', (2, 3), 'blue').save(src/'0002.png')
            with self.assertRaisesRegex(ValueError, 'consecutive'):
                run()
            for size, color in [((3, 3), red), ((2, 3), None)]:
                Image.new('RGBA', size, color).save(src/'0001.png')
                with self.assertRaises(ValueError):
                    run()
            Image.new('RGBA', (2, 3), 'green').save(src/'0001.png')
            self.assertEqual(run()['frames'], 3)
            with Image.open(src/'out/test.png') as atlas:
                self.assertEqual(atlas.size, (12, 14))
                self.assertEqual(atlas.getpixel((5, 6)), red)
                self.assertEqual(atlas.getpixel((6, 6)), (0, 128, 0, 255))
                self.assertEqual(atlas.getpixel((0, 7)), (0, 0, 255, 255))
                self.assertEqual(atlas.getpixel((6, 7))[3], 0)
            with self.assertRaises(FileExistsError):
                run()


if __name__ == '__main__':
    unittest.main()
