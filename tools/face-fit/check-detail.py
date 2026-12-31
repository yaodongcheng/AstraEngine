"""Exercise the same ES module as the browser, then audit actual edited skins."""
import json
import subprocess
from pathlib import Path
import numpy as np
from mesh import directory, library
from detail import oral_seam
from fit import jacobian_check

program = """
import {sample, sculpt, controls} from './editor.js'
import {readFileSync} from 'node:fs'
const b=readFileSync(0)
const stream=new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)
const empty=()=>controls.map(()=>0)
const values=Array.from({length:32},(_,i)=>sample(417+i))
for(let j=0;j<controls.length;j++){
 for(const sign of [-100,100]){
  const v=empty()
  v[j]=sign
  values.push(v)
 }
}
for(const v of values){
 const out=sculpt(stream,JSON.parse(process.argv[1]),v)
 process.stdout.write(Buffer.from(out.buffer))
}
"""


def check():
    folder = directory()
    info = json.loads((folder/'results.json').read_text())
    audit = json.loads((folder/'intersections.json').read_text())
    src = library(folder).pop()
    inner,skin = oral_seam(src)
    assert len(inner)==46
    fields = np.fromfile(folder/'fields.bin','<f').reshape(-1,4)
    np.testing.assert_array_equal(fields[inner],fields[skin])
    assert len(audit['rows']) == len(info['results']) == 7
    report = []
    for i,(row,record) in enumerate(zip(info['results'],audit['rows'])):
        assert row['id']==record['id']
        for mode in ('free','param'):
            assert not record[mode], (i,mode,record[mode][:3])
            pos = np.fromfile(folder/f'{i}-{mode}.bin','<f').reshape(-1,6)[:,:3]
            np.testing.assert_allclose(pos[inner],pos[skin],atol=1e-7,rtol=0)
        muscle = np.fromfile(folder/f'{i}-muscles.bin','u1').reshape(-1,8)
        np.testing.assert_array_equal(muscle[inner],muscle[skin])
        if i==6:
            break  # challenge stays outside the editor
        base = np.zeros((len(src.v),12),'<f')
        base[:,:3] = pos
        output = subprocess.run(['node','--input-type=module','-e',program,json.dumps(row['shape'])],
                                cwd=Path(__file__).resolve().parent,input=base.tobytes(),
                                stdout=subprocess.PIPE,check=True).stdout
        edits = np.frombuffer(output,'<f').reshape(52,len(src.v),12)[:,:,:3]
        assert np.isfinite(edits).all()
        np.testing.assert_allclose(edits[:,inner],edits[:,skin],atol=1e-7,rtol=0)
        signed = np.array([jacobian_check(src,v.astype(float)*1000).min() for v in edits])
        assert signed.min()>.05,(i,signed.argmin(),signed.min())
        report.append(dict(id=row['id'],minProjectedAreaRatio=float(signed.min()),edits=len(edits)))
    print(report)
    with (folder/'edits.json').open('x') as f:
        json.dump(report,f,indent=2)


if __name__=='__main__':
    check()
