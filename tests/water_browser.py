"""Offline WebGL2 regression. Run python -I -B tests/water_browser.py with Chrome installed."""
import base64
import os
from pathlib import Path
import subprocess
import tempfile


def check():
    root = Path(__file__).resolve().parents[1]
    module = base64.b64encode((root/'src/webgl.js').read_bytes()).decode('ascii')
    html = """<!doctype html><canvas width="128" height="64"></canvas><output>loading</output>
<script type="module">
import {waterPass} from 'data:text/javascript;base64,__WEBGL__'
const result=document.querySelector('output')
try {
  const gl=document.querySelector('canvas').getContext('webgl2')
  const matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1], sun=[.6,0,.8]
  function checkGL(stage){
    const error=gl.getError()
    if(error)throw Error(stage+' WebGL error '+error)
  }
  function sample(flow) {
    const pass=waterPass(gl,{width:3,field:new Uint8Array([flow,128,85,flow,128,127,flow,128,255]),
                             bounds:[-1,1,2,-2]})
    checkGL('setup')
    pass.begin()
    gl.clearColor(.2,.4,.5,1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(0,0,64,64)
    gl.clearColor(.4,.6,.2,0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.disable(gl.SCISSOR_TEST)
    checkGL('capture')
    function frame(time,amount=1) {
      pass.draw({matrix,sun,time,amount})
      const data=new Uint8Array(128*64*4)
      gl.readPixels(0,0,128,64,gl.RGBA,gl.UNSIGNED_BYTE,data)
      checkGL('composite')
      return data
    }
    const base=frame(0,0), a=frame(.2), b=frame(.9), c=frame(.2)
    pass.dispose()
    checkGL('dispose')
    if(a.some((v,i)=>v!==c[i]))throw Error('repeat')
    if(a.some((v,i)=>i%512<256&&(v!==b[i]||v!==base[i])))throw Error('dry mask')
    if(!a.some((v,i)=>v!==b[i]))throw Error('no motion')
    return a
  }
  const east=sample(230), west=sample(26)
  if(!east.some((v,i)=>v!==west[i]))throw Error('flow ignored')
  result.textContent='PASS'
} catch(e) {result.textContent=String(e)}
</script>"""
    chrome = os.environ.get('CHROME_PATH',r'C:\Program Files\Google\Chrome\Application\chrome.exe')
    with tempfile.TemporaryDirectory(prefix='astra-water-') as td:
        page = Path(td)/'water.html'
        page.write_text(html.replace('__WEBGL__',module),encoding='utf8')
        run = subprocess.run([chrome,'--headless','--no-first-run','--disable-background-networking',
                              '--no-default-browser-check','--user-data-dir='+str(Path(td)/'profile'),
                              '--dump-dom',page.as_uri()],capture_output=True,timeout=45,
                             creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        if run.returncode or b'<output>PASS</output>' not in run.stdout:
            raise RuntimeError((run.stdout[:200],run.stderr[-500:]))
    print('PASS: WebGL2 water, reversed flow, dry mask, animation and replay')


if __name__ == '__main__':
    check()
