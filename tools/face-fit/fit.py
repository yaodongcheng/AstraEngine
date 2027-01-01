"""Neutral identity fitting. The fixed cage is derived from one library mesh only."""
import json
import hashlib
import runpy
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.distance import cdist
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import factorized
import trimesh as tm
from mesh import Head, directory, library, metrics

city = runpy.run_path(str(Path(__file__).resolve().parents[1]/'kyoto-actor/shijo-import.py'))


def landmarks(h):
    # Detect the actual central groove between the two lips. The rig jaw
    # hinge can be several millimetres away and must not define this seam.
    z = h.lip+np.arange(-14, 14.1, .25)
    h.line = []
    for x in (0, 6, 12, 18):
        origins = np.column_stack([np.full_like(z,x), np.full_like(z, 230), z])
        hit, idx, _ = h.skin.ray.intersects_location(origins, np.tile([0,-1,0], (len(z),1)), multiple_hits=False)
        profile = np.interp(z, z[np.sort(idx)], hit[idx.argsort(), 1])
        notch = np.minimum(np.roll(profile, 12), np.roll(profile, -12))-profile
        notch[:12] = notch[-12:] = -1
        j = notch.argmax()
        h.line.append(z[j] if notch[j] > .15 else h.lip)
        if x == 0:
            h.seam = h.line[0]
            h.crest = np.max(profile[(z > h.seam) & (z <= h.seam+7)])
    h.rim = city['eye_rim']((h.v+[0,0,h.height])*.001, h.f, h.shape*.001)


def lid_columns(src):
    x,y,z = src.v.T
    for side, rim in zip((-1,1), src.rim):
        t = side*x-src.eye
        lo, hi = [np.interp(t, rim[:,0], a) for a in rim[:,1:].T]
        w = smooth((y-src.depth+2)/9)*smooth((21-abs(t))/10)*smooth((19-abs(z))/10)
        vertical = smooth((z-lo)/np.maximum(hi-lo, 3))
        yield w*(1-vertical)
        yield w*vertical
        yield w*t/12


def smooth(t):
    x = np.clip(t, 0, 1)
    return x*x*(3-2*x)


def outer(h):
    return max(tm.graph.connected_components(h.skin.edges, min_len=1), key=len)


def cage(src):
    # Sample a reproducible set of compact radial controls on the outer shell.
    v = src.v
    pts = v[outer(src)]
    pts = pts[pts[:, 2] > -147]
    spacing = 24-11*smooth((pts[:, 1]-68)/37)
    centers = [src.tip]
    dist = np.full(len(pts), np.inf)
    while True:
        dist = np.minimum(dist, np.linalg.norm(pts-centers[-1], axis=1))
        i = np.argmax(dist/spacing)
        if dist[i] < spacing[i]:
            break
        centers.append(pts[i])
    c = np.array(centers)
    width = 24-11*smooth((c[:, 1]-68)/37)
    weight = np.exp(-.5*(cdist(v, c)/width)**2)
    weight /= weight.sum(axis=1, keepdims=True)
    weight *= smooth((v[:, 2:3]+172)/60)
    # Give the internal oral shell one translation. Do not let the field
    # sampled across the cheeks drag the palate inside out.
    mouth = sorted(tm.graph.connected_components(src.skin.edges, min_len=1), key=len)[-2]
    weight = np.column_stack([weight, np.zeros(len(v))])
    weight[mouth] = 0
    weight[mouth, -1] = 1
    return np.vstack([c, [0, 110, src.seam]]), np.column_stack([weight, *lid_columns(src)])


def predict(src, dst, v):
    # Eye sockets and oral seam are independent constraints in rig space.
    x, y, z = v.T
    face = smooth((y-10)/76)
    eye = np.exp(-.5*(((abs(x)-src.eye)/24)**2+(z/27)**2))*face
    lip = np.exp(-.5*((x/44)**2+((z-src.seam)/30)**2))*face
    delta = np.zeros_like(v)
    delta[:, 0] = np.tanh(x/14)*(dst.eye-src.eye)*eye
    delta[:, 1] = (dst.depth-src.depth)*face
    seam_delta = np.interp(abs(x), [0,6,12,18], np.subtract(dst.line,src.line))
    delta[:, 2] = seam_delta*lip
    delta[:, 1] += (dst.crest-src.crest-dst.depth+src.depth)*lip
    if dst.child:
        delta[:, 0] += .23*x*(1-eye)*smooth((z+125)/85)
        delta[:, 2] += .22*z*smooth(z/75)
    return delta


def projector(dst):
    skin = dst.skin
    main = outer(dst)
    keep = np.isin(skin.faces, main).all(axis=1)
    tri = skin.triangles[keep]
    norm = skin.face_normals[keep]
    tree = cKDTree(tri.mean(axis=1))

    def match(v, n, protect):
        # Candidate triangles only for iteration. Final distances use the full BVH.
        idx = tree.query(v, k=9)[1]
        query = np.repeat(v, 9, axis=0)
        near = tm.triangles.closest_point(tri[idx.ravel()], query).reshape(-1, 9, 3)
        dot = np.einsum('ij,ikj->ik', n, norm[idx])
        delta = near-v[:, None]
        cost = np.linalg.norm(delta, axis=2)+3*(1-dot)
        cost[dot < .25] = np.inf
        j = np.argmin(cost, axis=1)
        i = np.arange(len(v))
        ok = np.isfinite(cost[i, j]) & ~protect
        return delta[i, j], ok
    return match


def jacobian_check(src, v):
    tri = v[src.f]
    cross = np.cross(tri[:, 1]-tri[:, 0], tri[:, 2]-tri[:, 0])
    return np.einsum('ij,ij->i', cross, src.skin.face_normals)/(2*src.skin.area_faces)


def accept(src, current, delta):
    for factor in (1, .7, .4, .2, .1, .05, .02):
        trial = current+delta*factor
        if np.min(jacobian_check(src, trial)) > .1:
            return factor
    return 0


def protected(src):
    x, y, z = src.v.T
    # No nearest-surface attractions inside either lid or across the lip seam.
    eye = (np.abs(abs(x)-src.eye) < 18) & (abs(z) < 8)
    lip = (abs(x) < 27) & (abs(z-src.seam) < 7)
    isolated = ~np.isin(np.arange(len(x)), outer(src))
    ear = (abs(x) > 64) & (y < 32)
    return isolated | ear | ((eye | lip) & (y > 76)) | (z < -137)


def solve(src, dst, centers, basis, *, bounded_start=False):
    pred = predict(src, dst, src.v)
    prior = predict(src, dst, centers)
    special = []
    for side, a, b in zip((-1,1), src.rim, dst.rim):
        for k in [1,2]:
            special.append([0, 0, np.interp(0,b[:,0],b[:,k])-np.interp(0,a[:,0],a[:,k])])
        special.append([side*(np.ptp(b[:,0])-np.ptp(a[:,0]))*.5,0,0])
    pred += basis[:, -6:]@special
    prior = np.vstack([prior,special])
    coeff = prior.copy()
    if bounded_start:
        # Some targets have a much shorter philtrum or wider canthi.
        # Start inside the same admissible region used by the line search.
        rest = reconstruct(src, dst, basis, np.zeros_like(coeff))
        bound = reconstruct(src, dst, basis, coeff)
        coeff *= min(accept(src, src.v, basis@coeff), accept(src, rest, bound-rest))
    active = ~protected(src)
    project = projector(dst)
    x, y, z = src.v.T
    fixed = ((abs(abs(x)-src.eye) < 13) & (abs(z) < 6) |
             ((abs(x) < 23) & (abs(z-src.seam) < 6))) & (y > 92)
    nose = src.v[:, 1].argmax()
    targets = pred.copy()
    targets[nose] = dst.tip-src.tip
    for reg in (1.6, 1., .6, .4, .3, .2, .15, .13, .11, .09):
        offset = basis@coeff
        v = src.v+offset
        delta, ok = project(v, src.normals, ~active)
        w = ok.astype(float)
        w[fixed] = 5
        w[nose] = 40
        delta[fixed] = targets[fixed]-offset[fixed]
        delta[nose] = targets[nose]-offset[nose]
        left = basis.T*w
        change = np.linalg.solve(left@basis+reg*np.eye(len(coeff)),
                                 left@delta+reg*(prior-coeff))
        bound = reconstruct(src, dst, basis, coeff)
        next_bound = reconstruct(src, dst, basis, coeff+change)
        coeff += change*min(accept(src, v, basis@change), accept(src, bound, next_bound-bound))
    param = reconstruct(src, dst, basis, coeff)
    assert jacobian_check(src, param).min() > .1
    # Independent, per-vertex refinement in the tangent neighbourhood.
    # Weld close copies for solving only. Expand to the exact template for playback.
    _, inv = np.unique(src.v.round(1), axis=0, return_inverse=True)
    inv = inv.ravel()
    a, b = inv[src.skin.edges].T
    count = len(src.v)
    S = csr_matrix((np.ones(count), (np.arange(count), inv)))
    adj = csr_matrix((np.ones(len(a)), (a, b)), shape=(S.shape[1],)*2)
    adj = adj.maximum(adj.T)
    lap = diags(np.asarray(adj.sum(axis=1)).ravel())-adj
    v = param.copy()
    trust = smooth((y-12)/65)*smooth((z+140)/32)
    for strength in (2., 1., .6, .35, .18):
        delta, ok = project(v, src.normals, ~active)
        mass = np.asarray(S.T@(ok.astype(float)+.1+fixed*2)).ravel()
        solve_step = factorized((diags(mass)+strength*lap).tocsc())
        move = S@solve_step(S.T@(delta*ok[:, None]))
        # Keep unsupported ear and collar fragments out of the residual.
        move *= trust[:,None]
        move *= np.minimum(1., .95/np.maximum(np.linalg.norm(move, axis=1),1e-9))[:,None]
        # Limit only the neighbourhood that would fold. Apply limits to
        # every UV copy, so one poor ear triangle cannot freeze the face.
        for _ in range(12):
            bad = jacobian_check(src, v+move) <= .1
            if not bad.any():
                break
            move[np.isin(inv, inv[src.f[bad]])] *= .45
        v += move*accept(src, v, move)
    return coeff, param, v


def reconstruct(src, dst, basis, coeff):
    v = src.v+basis@coeff
    # Tuck the adult shoulder apron into the costume. Children have a
    # separate body neck under this mesh. Preserve the mandibular edge.
    x,y,z = src.v.T
    neck = smooth((-z-118)/60)*smooth((86-y)/48)
    if dst.child:
        neck = smooth((-z-75)/85)*smooth((86-y)/48)
        rear = smooth((-z-103)/64)
        neck += (rear-neck)*smooth((-y-4)/36)
    v[:,0] *= 1-neck*(.64 if dst.child else .47)
    tuck = neck*(.57 if dst.child else .24)
    if not dst.child:
        tuck += .32*smooth((-z-105)/58)*smooth(-y/48)
    v[:,1] += tuck*(8-v[:,1])
    return v


def neutral_normals(src, v):
    # Preserve artist split normals by applying the change in geometric normal.
    n = src.normals+tm.Trimesh(v, src.f, process=False).vertex_normals-src.skin.vertex_normals
    return n/np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-8)


def encode(src, dst, v):
    return np.column_stack([v*.001+[0, 0, dst.height*.001], neutral_normals(src, v)]).astype('<f')


def material_uv(src, dst, free):
    # A single UV per canonical vertex. Keep geometry and expression fields
    # independent of the texture donor. UV islands can still disagree.
    q, _, fi = tm.proximity.closest_point(dst.skin, free)
    x,y,z = free.T
    # Front-facing lips and nose must sample the outer sheet, not the
    # opposing lip or the inside of the nostril across a UV seam.
    selected = np.flatnonzero((abs(x)<30)&(y>dst.depth+3)&(z<-21)&(z>dst.seam-18)&(src.normals[:,1]>.1))
    hit, idx, faces = dst.skin.ray.intersects_location(free[selected]+[0,35,0],
        np.tile([0,-1,0], (len(selected),1)), multiple_hits=False)
    valid = abs(hit[:,1]-free[selected[idx],1]) < 6
    q[selected[idx[valid]]] = hit[valid]
    fi[selected[idx[valid]]] = faces[valid]
    weights = tm.triangles.points_to_barycentric(dst.skin.triangles[fi], q)
    return np.einsum('ij,ijk->ik', weights, dst.uv[dst.skin_faces[fi]]).astype('<f')


def main():
    out = directory()
    if (out/'basis.npz').exists():
        raise FileExistsError('Pick an unused study revision')
    srcs = library(out)
    src = srcs.pop()
    landmarks(src)
    centers, basis = cage(src)
    fingerprint = hashlib.sha256(centers.tobytes()+basis.tobytes()).hexdigest()
    np.savez(out/'basis.npz', centers=centers, weights=basis, template=src.v, indices=src.f)
    info = dict(template=src.id, vertices=len(src.v), triangles=len(src.f),
                controls=basis.shape[1], basis=fingerprint, results=[])
    for i in range(7):
        dst = srcs[i] if i < 6 else Head(json.loads((out/'challenge.json').read_text()))
        landmarks(dst)
        coeff, param, free = solve(src, dst, centers, basis)
        assert np.allclose(reconstruct(src, dst, basis, coeff), param) and np.isfinite(free).all()
        np.save(out/f'{i}-controls.npy', coeff)
        material_uv(src, dst, free).tofile(out/f'{i}-uv.bin')
        shape = dst.shape*.001
        xyz = param*.001+[0,0,shape[2]]
        rims = city['eye_rim'](xyz, src.f, shape)
        city['eyelid_offsets'](xyz,shape,rims).tofile(out/f'{i}-lids.bin')
        if dst.child:
            w = np.zeros((len(xyz),4))
            city['child'].neck_weights(xyz[:,2],w,['head','neck_01','spine_03','unused'])
            w.astype('<f').tofile(out/f'{i}-neck.bin')
        row = dict(id=dst.id, shape=(dst.shape*.001).tolist())
        for kind, v in [('param', param), ('free', free)]:
            encode(src, dst, v).tofile(out/f'{i}-{kind}.bin')
            row[kind] = metrics(src, dst, v)
            row[kind]['minProjectedAreaRatio'] = round(float(jacobian_check(src, v).min()), 4)
        row['residual'] = np.percentile(np.linalg.norm(free-param, axis=1), [50, 95, 100]).round(4).tolist()
        print(i, row, flush=True)
        info['results'].append(row)
        (out/'results.json').write_text(json.dumps(info, indent=2))


if __name__ == '__main__':
    main()
