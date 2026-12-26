"""WebGL2 smoke test for the dispersive slope field and Z-up lighting."""
import base64
import os
from pathlib import Path
import subprocess
import tempfile

page = """<!doctype html><canvas width="128" height="128"></canvas><output></output>
<script type="module">
import {createProgram} from 'data:text/javascript;base64,__webgl__'
import {createWaveField,waterSurfaceGLSL} from 'data:text/javascript;base64,__water__'
const gl=document.querySelector('canvas').getContext('webgl2')
const field=createWaveField(gl,createProgram,{resolution:128})
const p=createProgram(gl,`
  out vec2 uv;
  void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(2.*uv-1.,0.,1.);
  }`,waterSurfaceGLSL+`
    uniform highp sampler2D waves;
    in vec2 uv;
    out vec4 color;
    void main(){
      vec3 n=astraWaterNormal(waves,uv,dFdx(uv),dFdy(uv),vec2(1.,0.),1.);
      vec3 eye=vec3(0.,0.,1.);
      float g=astraWaterGlint(reflect(-eye,n),eye,.14);
      color=vec4(n.xy+.5,astraWaterFresnel(n,eye)+g,1.);
    }`)
function sample(t){
  field.update(t)
  gl.useProgram(p)
  gl.drawArrays(gl.TRIANGLES,0,3)
  const buf=new Uint8Array(128*128*4)
  gl.readPixels(0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,buf)
  if(gl.getError())throw Error('GL')
  return buf
}
const a=sample(0),b=sample(.4),c=sample(0)
if(a.some((x,i)=>x!==c[i]))throw Error('Replay')
for(const channel of [0,1,2]){
  if(a.filter((x,i)=>i%4===channel&&Math.abs(x-b[i])>2).length<1024)throw Error('Static channel')
}
field.dispose()
gl.deleteProgram(p)
document.querySelector('output').textContent='PASS'
</script>"""
for name in ['webgl','water']:
    data = (Path(__file__).resolve().parents[1]/'src'/(name+'.js')).read_bytes()
    page = page.replace('__'+name+'__',base64.b64encode(data).decode())
with tempfile.TemporaryDirectory(prefix='astra-wave-') as d:
    html = Path(d)/'wave.html'
    html.write_text(page,encoding='utf8')
    chrome = os.environ.get('CHROME_PATH',r'C:\Program Files\Google\Chrome\Application\chrome.exe')
    run = subprocess.run([chrome,'--headless','--no-first-run','--disable-background-networking',
                          '--no-default-browser-check','--user-data-dir='+str(Path(d)/'profile'),
                          '--dump-dom',html.as_uri()],capture_output=True,timeout=45,
                         creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    assert run.returncode==0 and b'<output>PASS</output>' in run.stdout,(run.stdout[:160],run.stderr[-320:])
    print('PASS WebGL2 wave field, both slope axes, sun response and replay')
