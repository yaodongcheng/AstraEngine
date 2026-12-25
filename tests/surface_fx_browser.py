"""Exercise the packaged GLSL independently of any scene, using a disposable Chrome profile."""
import base64
import os
from pathlib import Path
import subprocess
import tempfile

page = """<!doctype html><canvas width="96" height="96"></canvas><output></output>
<script type="module">
import {createProgram, noiseTexture} from 'data:text/javascript;base64,__webgl__'
import {surfaceFilmGLSL, surfaceVolumeGLSL} from 'data:text/javascript;base64,__surface-fx__'
const gl=document.querySelector('canvas').getContext('webgl2')
const p=createProgram(gl,`
  out vec2 uv;
  void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(2.*uv-1.,0.,1.);
  }`,surfaceFilmGLSL+surfaceVolumeGLSL+`
  in vec2 uv;
  uniform sampler2D grain,activity;
  uniform highp sampler3D wind;
  uniform vec4 coat;
  uniform float t,z;
  out vec4 color;
  void main(){
    vec3 eye=normalize(vec3(0.,-.65,.74));
    vec3 c=astraFilm(grain,grain,uv,uv*6.,eye,vec3(.065),coat,vec2(0.),t);
    vec4 f=astraPlume(activity,wind,vec4(-4.,-4.,14.,14.),vec3(uv*6.,z),eye,t,.5,32);
    color=vec4(c*(1.-f.a)+f.rgb,1.);
  }`)
gl.useProgram(p)
const loc=n=>gl.getUniformLocation(p,n)
noiseTexture(gl,107)
gl.activeTexture(gl.TEXTURE1)
gl.uniform1i(loc('wind'),1)
gl.bindTexture(gl.TEXTURE_3D,gl.createTexture())
gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
const bytes=new Uint8Array(64**3)
let state=42
for(let i=0;i<bytes.length;i++){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  bytes[i]=state>>>24
}
gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,bytes)
gl.activeTexture(gl.TEXTURE2)
gl.uniform1i(loc('activity'),2)
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
function sample(m,t=0,z=0){
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,
    new Uint8Array([m===5?255:0,m===6?255:0,0,0]))
  gl.uniform4fv(loc('coat'),[1,2,3,4].map(i=>+(m===i)))
  gl.uniform1f(loc('t'),t);gl.uniform1f(loc('z'),z)
  gl.drawArrays(gl.TRIANGLES,0,3)
  const pixels=new Uint8Array(96*96*4)
  gl.readPixels(0,0,96,96,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  if(gl.getError())throw Error('WebGL error')
  return pixels
}
const diff=(a,b)=>a.reduce((count,x,i)=>count+(Math.abs(x-b[i])>3),0)
const images=Array.from({length:7},(_,i)=>sample(i))
for(let i=1;i<=6;i++)for(let j=0;j<i;j++){
  if(diff(images[i],images[j])<900)throw Error('Materials indistinguishable '+i+' '+j)
}
for(const m of [2,4,5,6])if(diff(images[m],sample(m,.74))<100)throw Error('Static '+m)
if(diff(images[3],sample(3,3)))throw Error('Moving ice')
if(diff(images[0],sample(5,0,2.2)))throw Error('Volume beyond opaque depth')
if(diff(images[5],sample(5)))throw Error('Replay mismatch')
document.querySelector('output').textContent='PASS'
</script>"""
root = Path(__file__).resolve().parents[1]
for name in ('webgl', 'surface-fx'):
    source = (root / 'src' / (name + '.js')).read_bytes()
    page = page.replace('__' + name + '__', base64.b64encode(source).decode())
with tempfile.TemporaryDirectory(prefix='astra-films-', ignore_cleanup_errors=True) as d:
    path = Path(d) / 'surface.html'
    path.write_text(page, encoding='utf8')
    chrome = os.environ.get('CHROME_PATH', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
    result = subprocess.run([chrome, '--headless', '--no-first-run', '--no-default-browser-check',
                             '--disable-background-networking', '--user-data-dir=' + str(Path(d) / 'profile'),
                             '--dump-dom', path.as_uri()], capture_output=True, timeout=50,
                            creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    if result.returncode or b'<output>PASS</output>' not in result.stdout:
        raise RuntimeError((result.returncode, result.stdout[:130], result.stderr[-500:]))
    print('PASS 6 distinct materials, moving fluids, stable ice, depth occlusion and replay')
