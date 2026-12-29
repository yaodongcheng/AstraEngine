"""Archive checks use synthetic packages, including a deliberately stale older install."""
import base64
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('locked_engine', Path(__file__).with_name('locked_engine.py'))
engine = importlib.util.module_from_spec(spec)
spec.loader.exec_module(engine)


class Archive(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix='astra-pin-')
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name) / 'game/labs/example'

    def fixture(self, kit=False):
        key = '@astra/resource-kit' if kit else '@astra/engine'
        entry, source = ('.', './index.js') if kit else ('./a', './src/a.js')
        filename = key[1:].replace('/', '-') + '-0.1.0.tgz'
        path = ('../../vendor/' if kit else 'vendor/') + filename
        specifier = 'file:' + path
        archive = self.root / path
        installed = self.root / 'node_modules' / key
        installed.mkdir(parents=True)
        archive.parent.mkdir(parents=True, exist_ok=True)
        pkg = {'name':key, 'version':'0.1.0', 'exports':{entry:source}}
        with tarfile.open(archive, 'w:gz') as tar:
            for file, data in [('package.json', json.dumps(pkg).encode()), (source[2:], b'old\r\n')]:
                (installed/file).parent.mkdir(parents=True, exist_ok=True)
                (installed/file).write_bytes(data)
                info = tarfile.TarInfo('package/' + file)
                info.size = len(data)
                tar.addfile(info, io.BytesIO(data))
        digest = base64.b64encode(hashlib.sha512(archive.read_bytes()).digest()).decode()
        pin = dict(version='0.1.0', resolved=specifier, integrity='sha512-'+digest)
        manifest = {'devDependencies' if kit else 'dependencies':{key:specifier}}
        (self.root/'package.json').write_text(json.dumps(manifest))
        (self.root/'package-lock.json').write_text(json.dumps({'packages':{'':manifest,'node_modules/'+key:pin}}))
        return installed/source

    def test_old_install_drift(self):
        src = self.fixture()
        self.assertEqual(engine.locked_engine(self.root,'a'),{'a':'old\r\n'})
        src.write_bytes(b'old\n')
        with self.assertRaisesRegex(ValueError,'differs'):
            engine._verified(self.root,'@astra/engine')

    def test_shared_development_archive(self):
        src = self.fixture(True)
        self.assertEqual(engine._verified(self.root,'@astra/resource-kit')[1]['exports'],['.'])
        src.write_bytes(b'unexpected')
        with self.assertRaises(ValueError):
            engine._verified(self.root,'@astra/resource-kit')

    def test_reject_unlocked_fallback(self):
        self.fixture()
        (self.root/'package.json').write_text('{"dependencies":{"@astra/engine":"latest"}}')
        with self.assertRaises(ValueError):
            engine.locked_engine(self.root,'a')


if __name__ == '__main__':
    unittest.main()
