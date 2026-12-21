"""Offline browser, disposable profile, no game imports."""
import json
import os
import subprocess
import tempfile
import time
import urllib.request
from contextlib import contextmanager
from itertools import count
from pathlib import Path

import websocket


@contextmanager
def browser(payload, controls, size):
    with tempfile.TemporaryDirectory(prefix='astra-qc-', ignore_cleanup_errors=True) as td:
        page = Path(td) / 'index.html'
        page.write_bytes(payload)
        profile = Path(td) / 'profile'
        port = profile / 'DevToolsActivePort'
        chrome = Path(os.environ['ProgramFiles']) / 'Google/Chrome/Application/chrome.exe'
        proc = subprocess.Popen([
            chrome, '--headless', '--no-first-run', '--no-default-browser-check',
            '--disable-background-networking', '--remote-debugging-port=0',
            '--user-data-dir=' + str(profile), 'about:blank'
        ], creationflags=subprocess.CREATE_NO_WINDOW, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        sock = None
        try:
            deadline = time.monotonic() + 1200
            for _ in range(150):
                if port.is_file() and port.stat().st_size:
                    break
                time.sleep(.1)
            addr = 'http://127.0.0.1:' + port.read_text().splitlines()[0]
            with urllib.request.urlopen(addr + '/json/list', timeout=5) as response:
                tab = next(t for t in json.load(response) if t['type'] == 'page' and t['url'] == 'about:blank')
            sock = websocket.create_connection(tab['webSocketDebuggerUrl'], timeout=45, suppress_origin=True)
            ids = count(1)

            def call(method, **params):
                seq = next(ids)
                sock.send(json.dumps(dict(id=seq, method=method, params=params)))
                while True:
                    if time.monotonic() > deadline:
                        raise TimeoutError('QC browser deadline')
                    msg = json.loads(sock.recv())
                    event = msg.get('method')
                    if event == 'Runtime.exceptionThrown':
                        raise RuntimeError(str(msg['params']['exceptionDetails'])[:300])
                    if event == 'Network.requestWillBeSent':
                        url = msg['params']['request']['url']
                        if url != page.as_uri() and not url.startswith(('data:', 'blob:')):
                            raise RuntimeError('Unexpected request ' + url[:120])
                    if event == 'Network.webSocketCreated':
                        raise RuntimeError('Unexpected websocket')
                    if msg.get('id') == seq:
                        if 'error' in msg:
                            raise RuntimeError(str(msg['error'])[:300])
                        return msg['result']

            def evaluate(expression):
                r = call('Runtime.evaluate', expression=expression, returnByValue=True, awaitPromise=True)
                if r.get('exceptionDetails'):
                    raise RuntimeError(str(r['result'].get('description', r))[:400])
                return r['result'].get('value')

            call('Runtime.enable')
            call('Page.enable')
            call('Network.enable')
            call('Network.setCacheDisabled', cacheDisabled=True)
            call('Network.emulateNetworkConditions', offline=True, latency=0, downloadThroughput=0, uploadThroughput=0)
            call('Emulation.setDeviceMetricsOverride', width=size[0], height=size[1], deviceScaleFactor=1, mobile=False)
            js = Path(__file__).with_name('meter.js').read_text('utf8')
            call('Page.addScriptToEvaluateOnNewDocument', source=js.replace('CONFIG', json.dumps(controls)))
            call('Page.navigate', url=page.as_uri())

            def capture(scene, angle, view):
                if scene:
                    evaluate('location.hash=' + json.dumps(controls['route'] + str(scene)))
                attr = json.dumps(controls['attribute'])
                for _ in range(250):
                    if evaluate(f'document.body?.getAttribute({attr})') == str(scene):
                        break
                    time.sleep(.05)
                else:
                    raise TimeoutError(f'No frame for {scene}')
                return evaluate(f'__astraMeasure({scene},{angle},{json.dumps(view)})')

            yield capture, call('Browser.getVersion')['product']
        finally:
            if sock:
                try:
                    sock.send(json.dumps(dict(id=0, method='Browser.close')))
                except Exception:
                    pass
                sock.close(timeout=1)
            try:
                proc.wait(timeout=4)
            except subprocess.TimeoutExpired:
                proc.terminate()
                proc.wait(timeout=5)
