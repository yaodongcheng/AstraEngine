"""Read only the in-place walk of 市井动作 1.0.0, in the city's bind order."""
import json, sys, struct
from hashlib import sha256
from pathlib import Path
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.spatial.transform import Rotation

def bake(folder, rig):
    def pinned(file, digest):
        raw = (folder/file).read_bytes()
        assert sha256(raw).hexdigest() == digest, file
        return raw

    table = json.loads(pinned('动作表.json', 'f7816a60b7abe8a1970f8757517e066a3229e34efe9c1a5ef5142c0c43cab154'))
    digest = 'e52ada03f6147639483f5255560745be2fc183cc5bee12143e0449673022bf06'
    raw = pinned('市井动作.glb', digest)
    size, = struct.unpack_from('<I', raw, 12)
    doc = json.loads(raw[20:20+size])
    clip, = [x for x in table['clips'] if x['name']=='行走']
    anim, = [x for x in doc['animations'] if x['name']==clip['name']]
    assert (table['up'],table['forward'],table['root'],table['unit']) == ('Y','-Z','in-place','m')
    assert clip['frames']==64 and len(anim['channels'])==56
    # The source includes the final key. Both right-to-right strides are
    # distinct, in particular at the wrists. Wrap only after the second.
    frames = (clip['frames']-1)*4
    duration = clip['duration']
    hz = frames/duration
    stride = clip['speed']*duration/2
    names = rig['names']
    rest = np.array(rig['rest']).reshape(68,7)
    out = np.tile(rest, (frames,1,1))
    nodes = doc['nodes']
    indices = {i:names.index(nodes[i]['name']) for i in doc['skins'][0]['joints']}
    assert sorted(indices.values())==list(range(68))
    parents = {child:i for i in indices for child in nodes[i].get('children',[])}
    def city(v):
        return v[:,[0,2,1]]*[1,-1,1]
    for i,j in indices.items():
        assert indices.get(parents.get(i),-1)==rig['parents'][j]
        assert np.allclose(city(np.array([nodes[i]['translation']])),rest[j,:3],atol=1e-7)
        assert 'rotation' not in nodes[i] and 'scale' not in nodes[i]

    def values(index, width):
        a = doc['accessors'][index]
        view = doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and a['count']==64 and 'byteStride' not in view
        offset = size+28+view.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(raw,'<f4',64*width,offset).reshape(64,width)

    time = np.arange(frames)/frames
    for channel in anim['channels']:
        target = channel['target']
        j = indices[target['node']]
        sampler = anim['samplers'][channel['sampler']]
        assert sampler['interpolation']=='LINEAR'
        assert np.allclose(values(sampler['input'],1).ravel(),np.linspace(0,duration,64))
        rot = target['path']=='rotation'
        v = values(sampler['output'],4 if rot else 3)
        # Conjugating a rotation by the Y-up to Z-up basis rotates its axis.
        x = city(Rotation.from_quat(v).as_rotvec() if rot else v)
        # Close the small breathing / arm discrepancy over adjacent samples.
        x[0] = x[-1] = (x[0]+x[-1])*.5
        y = CubicSpline(np.linspace(0,1,64),x,bc_type='periodic')(time)
        if rot and names[j].startswith(('spine','clavicle','upperarm','lowerarm','hand','head')):
            freq = np.fft.rfftfreq(frames,1/hz)
            gain = np.clip((6-freq)/3,0,1)
            y = np.fft.irfft(np.fft.rfft(y,axis=0)*gain[:,None],n=frames,axis=0)
        if rot:
            out[:,j,3:] = Rotation.from_rotvec(y).as_quat()
        else:
            out[:,j,:3] = y
    assert np.isfinite(out).all()
    return dict(name='市井动作 1.0.0 · 行走',clip=clip['name'],source=folder.name+'/市井动作.glb',
                sourceHash=digest,sourceFrames=clip['frames'],frames=frames,hz=hz,stride=stride,strides=2), out

if __name__=='__main__':
    metadata, data = bake(Path(sys.argv[1]), json.load(sys.stdin))
    sys.stdout.buffer.write(json.dumps(metadata).encode()+b'\n'+data.astype('<f4').tobytes())
