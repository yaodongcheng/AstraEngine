"""Optional offline tests. Python with numpy, scipy, soundfile and Pillow."""
import importlib.util
import tempfile
import unittest
from pathlib import Path
import numpy as np
import soundfile as sf
from PIL import Image
import base64, io, json

def tool(name):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).resolve().parents[1]/'tools'/(name+'.py'))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

class Assets(unittest.TestCase):
    def test_index_and_listen(self):
        with tempfile.TemporaryDirectory(prefix='astra-audio-') as tmp:
            root=Path(tmp)
            out=root/'bank'
            for key,freq in [('bell',880),('soft',330),('copy',880)]:
                sf.write(root/(key+'.wav'),.4*np.sin(2*np.pi*freq*np.arange(48000)/48000),48000)
            (root/'archive.fsb').write_bytes(b'container')
            tool('soundbank').scan(root,out,'internal','bell')
            index=out/'index.json'
            rows=json.loads(index.read_text(encoding='utf8'))['items']
            self.assertEqual(sum('duplicate' in x for x in rows),1)
            bell=next(r for r in rows if 'preview' in r)
            self.assertLess(abs(bell['centroid']-880),55)
            self.assertAlmostEqual(bell['rms'],-10.97,places=1)
            self.assertEqual(sf.info(out/bell['preview']).samplerate,32000)
            tool('audition').build(index)
            self.assertIn('bell.wav',(out/'catalog.html').read_text(encoding='utf8'))

    def test_height_channel(self):
        with tempfile.TemporaryDirectory(prefix='astra-material-') as tmp:
            root=Path(tmp)
            for kind in ['diff','nor_gl','arm','disp']:
                Image.new('RGB',(16,16),(86,86,86)).save(root/f'example_{kind}_1k.jpg')
            entry=tool('materials').pack(root,8)['example']
            self.assertEqual(len(entry['sha256']),4)
            raw=base64.b64decode(entry['armh'].split(',')[1])
            with Image.open(io.BytesIO(raw)) as tex:
                self.assertEqual(tex.size,(8,8))
                self.assertEqual(tex.getpixel((1,1))[3],86)

if __name__=='__main__':
    unittest.main()
