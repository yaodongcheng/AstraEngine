"""BGR8 throughout. Scores are computed on the original resolution."""
import base64
import hashlib
import io

import cv2
import numpy as np
from PIL import Image


def digest(data):
    return hashlib.sha256(data).hexdigest()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def reference(data, expected, size):
    require(digest(data) == expected, 'source hash mismatch')
    with Image.open(io.BytesIO(data)) as image:
        require(image.format == 'DDS' and list(image.size) == size, 'wrong reference format / size')
        return cv2.cvtColor(np.asarray(image.convert('RGB')), cv2.COLOR_RGB2BGR)


def ssim(a, b):
    def blur(x):
        return cv2.boxFilter(x, -1, (7, 7))
    a, b = [cv2.cvtColor(x, cv2.COLOR_BGR2GRAY).astype('float32') for x in (a, b)]
    x, y = blur(a), blur(b)
    cov = (blur(a*b)-x*y)*49/48
    var = (blur(a*a)-x*x+blur(b*b)-y*y)*49/48
    q = ((2*x*y+6.5025)*(2*cov+58.5225))/((x*x+y*y+6.5025)*(var+58.5225))
    return float(q[3:-3, 3:-3].mean())


def compare(ref, actual, policy):
    require(ref.shape == actual.shape, 'resolution mismatch')
    diff = cv2.absdiff(ref, actual)
    peak = diff.max(axis=2)
    h, w = peak.shape
    rows, cols = 6, 8
    require(h % rows == 0 and w % cols == 0, 'nonintegral tile size')
    dy, dx = h//rows, w//cols
    grid = diff.reshape(rows, dy, cols, dx, 3).mean(axis=(1, 3, 4))
    y, x = map(int, np.unravel_index(grid.argmax(), grid.shape))
    floor = policy['floor']
    scores = dict(mae=float(diff.mean()), ssim=ssim(ref, actual), hot=float((peak > 50).mean()),
                  maxError=int(peak.max()), mismatched=int(np.count_nonzero(peak)),
                  tiles=grid.tolist(), worst=[x*dx, y*dy, dx, dy], worstMAE=float(grid.max()))
    failed = [key for key in ('mae', 'hot') if scores[key] > floor[key]]
    if scores['ssim'] < floor['ssim']:
        failed.append('ssim')
    scores['floorPass'] = not failed
    if scores['maxError'] > policy['maxChannelError']:
        failed.append('pixels')
    return scores, failed, peak


def measure(sample, policy):
    names = ['full', 'base', 'geometry', 'lit', 'noShadow', 'restored', 'other']
    frames = {}
    for key in names:
        data = base64.b64decode(sample[key]['data'], validate=True)
        img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
        size = policy['size'] if key == 'full' else [320, 180]
        require(img is not None and img.shape == (size[1], size[0], 3), 'invalid frame '+key)
        frames[key] = img
    base = sample['full']
    failures = []
    if sample['faults'] or sorted(sample['textures']) != policy['textures']:
        failures.append('renderPath')
    if any(sample[k]['triangles'] < 1000 for k in names):
        failures.append('mesh')
    if not all(sample[k]['matrix'] == base['matrix'] for k in names[1:-1]):
        failures.append('cameraDrift')
    if any(sample[k]['shadow'] < 1000 for k in ('lit', 'noShadow', 'restored')):
        failures.append('shadowPass')
    geo = frames['geometry']
    depth = float(geo[:, :, 0].std())
    normals = geo[:, :, 1:].astype('int32')//16
    bins = np.bincount((normals[:, :, 0]*16 + normals[:, :, 1]).ravel())
    directions = int((bins > 100).sum())
    if depth < 5 or directions < 4:
        failures.append('geometry')
    lit = frames['lit']

    def changed(key):
        return float((cv2.absdiff(lit, frames[key]).max(axis=2) > 5).mean())
    sun, shadow, view = map(changed, ('base', 'noShadow', 'other'))
    if sun < .005:
        failures.append('sun')
    if shadow < .001 or not np.array_equal(lit, frames['restored']):
        failures.append('shadows')
    if view < .05 or sample['other']['matrix'] == base['matrix']:
        failures.append('view')
    stats = dict(triangles=base['triangles'], depthStd=depth, directions=directions,
                 sun=sun, shadow=shadow, view=view, geometryHash=digest(geo.tobytes()),
                 frameHash=digest(frames['full'].tobytes()), faults=sample['faults'],
                 textures=sorted(sample['textures']), matrix=base['matrix'])
    return frames, stats, failures


def thumbnail(img):
    small = cv2.resize(img, (320, 180), interpolation=cv2.INTER_AREA)
    ok, data = cv2.imencode('.webp', small, [cv2.IMWRITE_WEBP_QUALITY, 82])
    require(ok, 'preview encoding failed')
    return base64.b64encode(data).decode('ascii')


def evidence(ref, frames, peak, rect):
    x, y, w, h = rect
    heat = cv2.applyColorMap(peak, cv2.COLORMAP_INFERNO)
    cv2.rectangle(heat, (x, y), (x+w-1, y+h-1), (255, 255, 255), 7)
    shadow = cv2.absdiff(frames['lit'], frames['noShadow'])
    return [thumbnail(img) for img in (ref, frames['full'], heat, frames['geometry'],
                                      frames['other'], cv2.convertScaleAbs(shadow, alpha=4))]
