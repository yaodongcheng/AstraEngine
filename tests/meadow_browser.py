"""Run python -I -B tests/meadow_browser.py <standalone meadow HTML> in Chrome."""
from html import escape
import os
from pathlib import Path
import subprocess
import sys
import tempfile


# Supply a deterministic frame clock, keep the scene's actual controls, shaders and wind.
CLOCK = """<script>
let pending=[]
window.requestAnimationFrame=fn=>pending.push(fn)
window.tick=ms=>pending.splice(0).forEach(fn=>fn(ms))
</script>"""

CHECK = """<output>loading</output>
<script>
function check(w){
  const out=document.querySelector('output')
  const key=type=>w.dispatchEvent(new w.KeyboardEvent(type,{code:'KeyW'}))
  w.document.querySelector('#east').click()
  w.tick(0)
  key('keydown')
  for(let i=1;i<=11;i++)w.tick(i*100)
  key('keyup')
  w.tick(1900)
  const gl=w.document.querySelector('canvas').getContext('webgl2')
  if(gl.drawingBufferWidth!==1058 || gl.drawingBufferHeight!==788)throw Error('viewport')
  const count=900*150, pixels=new Uint8Array(count*4)
  const last=new Uint8Array(count), delta=new Int16Array(count)
  let reversals=0, motion=0
  for(let frame=0;frame<=60;frame++){
    w.tick(2000+frame*1000/60)
    gl.readPixels(75,282,900,150,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    for(let i=0;i<count;i++){
      const v=(pixels[i*4]+pixels[i*4+1]*2+pixels[i*4+2])>>2
      const d=v-last[i]
      if(frame>1){
        motion+=Math.abs(d)
        if(d*delta[i]<0 && Math.min(Math.abs(d),Math.abs(delta[i]))>20)reversals++
      }
      last[i]=v
      delta[i]=d
    }
  }
  const rate=reversals/(59*count), mean=motion/(59*count)
  const ok=rate<.005 && mean>.25 && gl.getError()===0
  out.textContent=(ok?'PASS':'FAIL')+' reversals='+rate+' motion='+mean
}
</script>"""


def check(page):
    source = page.read_text('utf8').replace('<head>', '<head>'+CLOCK, 1)
    if CLOCK not in source:
        source = source.replace('<meta charset="utf-8">', '<meta charset="utf-8">'+CLOCK, 1)
    html = (CHECK + '<iframe width="1058" height="788" style="border:0" onload="check(this.contentWindow)" '
            + 'srcdoc="' + escape(source, quote=True) + '"></iframe>')
    chrome = os.environ.get('CHROME_PATH', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
    with tempfile.TemporaryDirectory(prefix='astra-meadow-') as td:
        path = Path(td)/'motion.html'
        path.write_text('<!doctype html><meta charset="utf-8">'+html, encoding='utf8')
        run = subprocess.run([chrome, '--headless', '--no-first-run', '--no-default-browser-check',
                              '--disable-background-networking', '--force-device-scale-factor=1',
                              '--window-size=1100,920', '--user-data-dir='+str(Path(td)/'profile'),
                              '--dump-dom', path.as_uri()], capture_output=True, timeout=60,
                             creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        result = run.stdout.partition(b'<output>')[2].partition(b'</output>')[0][:140]
        if run.returncode or not result.startswith(b'PASS '):
            raise RuntimeError((result, run.stderr[-350:]))
        print(result.decode('ascii'))


if __name__ == '__main__':
    check(Path(sys.argv[1]))
