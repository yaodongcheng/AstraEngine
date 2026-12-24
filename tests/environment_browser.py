"""Offline smoke test for the trusted, single-file seven-scene example."""
from html import escape
import os
from pathlib import Path
import subprocess
import sys
import tempfile


CLOCK = """<script>
const jobs=[]
window.requestAnimationFrame=fn=>jobs.push(fn)
window.step=t=>jobs.splice(0).forEach(fn=>fn(t))
</script>"""

CHECK = """<output>loading</output>
<script>
function run(w){
  const out=document.querySelector('output')
  try{
    const doc=w.document,gl=doc.querySelector('canvas').getContext('webgl2')
    const list=id=>Array.from(doc.getElementById(id).children)
    const frames=new Set(), pixels=new Uint8Array(4*256*256)
    function capture(ms){
      w.step(ms)
      gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      const error=gl.getError()
      if(error || doc.querySelector('output').textContent)throw Error('WebGL '+error)
      let min=255,max=0,hash=0
      for(let i=0;i<pixels.length;i+=4){
        min=Math.min(min,pixels[i+1]);max=Math.max(max,pixels[i+1])
        hash=(Math.imul(hash,31)+pixels[i]+3*pixels[i+1]+5*pixels[i+2])|0
      }
      if(min===max)throw Error('blank image')
      return hash
    }
    const places=list('places')
    for(const scene of places){
      scene.click()
      for(const hour of list('hours')){
        hour.click()
        for(const face of list('face')){
          face.click()
          const hash=capture(0)
          if(frames.has(hash))throw Error('duplicate '+scene.dataset.value+hour.dataset.value+face.dataset.value)
          frames.add(hash)
        }
      }
      const start=capture(0)
      w.dispatchEvent(new w.KeyboardEvent('keydown',{code:'KeyW'}))
      const end=capture(75)
      w.dispatchEvent(new w.KeyboardEvent('keyup',{code:'KeyW'}))
      if(start===end)throw Error('no motion')
    }
    if(frames.size!==108)throw Error('unexpected view count')
    places[0].click()
    if(!frames.has(capture(0)))throw Error('non-repeatable scene')
    out.textContent='PASS '+frames.size
  }catch(e){out.textContent='FAIL '+e.message}
}
</script>"""


def check(page):
    source = page.read_text('utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8">'+CLOCK, 1)
    html = (CHECK + '<iframe width="256" height="256" style="border:0" onload="run(this.contentWindow)" '
            + 'srcdoc="' + escape(source, quote=True) + '"></iframe>')
    chrome = os.environ.get('CHROME_PATH', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
    with tempfile.TemporaryDirectory(prefix='astra-environment-') as td:
        path = Path(td)/'verify.html'
        path.write_text('<!doctype html><meta charset="utf-8">'+html, encoding='utf8')
        run = subprocess.run([chrome, '--headless', '--no-first-run', '--no-default-browser-check',
                              '--disable-background-networking', '--force-device-scale-factor=1',
                              '--user-data-dir='+str(Path(td)/'profile'), '--dump-dom', path.as_uri()],
                             capture_output=True, timeout=120, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        result = run.stdout.partition(b'<output>')[2].partition(b'</output>')[0][:180]
        if run.returncode or result != b'PASS 108':
            raise RuntimeError((result, run.stderr[-350:]))
        print(result.decode('ascii'))


if __name__ == '__main__':
    check(Path(sys.argv[1]))
