"""Second-stage skin registration on the immutable 0046 cage.
All axes, radii and distances below are in local mm. No target indices
are used by the reconstructed surface.
"""
import json
import hashlib
import numpy as np
import trimesh as tm
from scipy.spatial import cKDTree
from scipy.spatial.distance import cdist
from scipy.linalg import solve
from mesh import Head, directory, library, metrics, unpack
from fit import (city, cage, landmarks, reconstruct, jacobian_check,
                 neutral_normals, outer, smooth, solve as coarse)


def oral_seam(src):
    inside = sorted(tm.graph.connected_components(src.skin.edges,min_len=1),key=len)[-2]
    skin = outer(src)
    distance,index = cKDTree(src.v[skin]).query(src.v[inside])
    same = distance < .001
    return inside[same],skin[index[same]]


def lip_region(src):
    x,y,z = src.v.T
    return smooth((32-abs(x))/9)*smooth((y-99)/10)*smooth((17-abs(z-src.seam))/10)


def separate(src, v):
    # The upper and lower rings share spatial positions and have different UVs.
    # The threshold applies only to this exact template, never to a target.
    u = src.uv[:,1]
    amount = np.where(u < .5, 1., -1.)*smooth((.017-abs(u-.5))/.011)
    v = v.copy()
    v[:,2] += amount*lip_region(src)*.21
    inner,skin = oral_seam(src)
    v[inner] = v[skin]
    return v


def detail_basis(src):
    # Smaller, local handles in the nasolabial area, shared by all seven.
    x,y,z = src.v.T
    ids = np.flatnonzero((y>65)&(abs(x)<65)&(z>-120)&(z<57)&(src.normals[:,1]>.22))
    points = src.v[ids]
    radius = 8-3.6*smooth((106+points[:,2])/20)*smooth((23-points[:,2])/20)
    radius += 2.3*smooth((abs(points[:,0])-20)/26)
    closest = np.full(len(ids),np.inf)
    centers = []
    while True:
        best = np.argmax(closest/radius)
        if closest[best] < radius[best]:
            break
        centers.append(best)
        closest = np.minimum(closest,np.linalg.norm(points-points[best],axis=1))
    width = radius[centers]*1.08
    D = cdist(src.v,points[centers])/width
    B = np.exp(-.5*D*D)
    B /= np.maximum(B.sum(1,keepdims=True),.3)
    front = smooth((y-46)/40)*smooth((z+139)/29)
    # The rear ear attachment is a separate control, not part of cheek width.
    ears = smooth((abs(x)-60)/23)*smooth((49-y)/37)*smooth((z+83)/45)
    return np.column_stack([B*front[:,None],ears*(x<0),ears*(x>0)])


def surface(h):
    # Exclude disconnected oral solids; preserve original face IDs for UV transfer.
    g = h.skin
    main = np.isin(g.faces, outer(h)).all(1)
    tri = g.triangles[main]
    norm = g.face_normals[main]
    ids = h.skin_faces[main]
    tree = cKDTree(tri.mean(1))

    def correspond(v,n):
        k = 18
        choices = tree.query(v,k=k)[1]
        p = tm.triangles.closest_point(tri[choices.ravel()],np.repeat(v,k,axis=0)).reshape(-1,k,3)
        alignment = np.einsum('ijk,ik->ij',norm[choices],n)
        error = np.linalg.norm(p-v[:,None],axis=2)
        score = error+2.3*(1-alignment)+9*(alignment<-.1)
        i = np.arange(len(v))
        j = score.argmin(1)
        idx = choices[i,j]
        return p[i,j],norm[idx],ids[idx],alignment[i,j]
    return correspond


def tracks(src,dst,base):
    # Measure each lid at multiple lateral positions, accounting for the
    # current opening. Both margins must follow the same canthus mapping.
    x,y,z = base.T
    _,sy,sz = src.v.T
    rims = city['eye_rim']((base+[0,0,dst.height])*.001,src.f,dst.shape*.001)
    delta = np.zeros_like(base)
    gain = np.zeros(len(x))
    for side,r,t in zip((-1,1),rims,dst.rim):
        local = side*x-dst.eye
        ax = np.clip(local,r[0,0],r[-1,0])
        bx = np.interp(ax,r[[0,-1],0],t[[0,-1],0])
        lo,hi = [np.interp(ax,r[:,0],v) for v in r[:,1:].T]
        bottom,top = [np.interp(bx,t[:,0],v) for v in t[:,1:].T]
        w = smooth((17-abs(z))/10)*smooth((8-abs(local-ax))/7)*smooth((y-dst.depth+1)/8)
        vertical = smooth((z-lo)/np.maximum(hi-lo,2))
        delta[:,0] += side*(bx-ax)*w
        delta[:,2] += ((1-vertical)*(bottom-lo)+vertical*(top-hi))*w
        gain += w
    # Track the seam across the full width, instead of centring the mouth
    # at a single hinge. Calculate the post-cage groove on both sides.
    rim = (abs(src.uv[:,1]-.5)<.006)&(sy>111)&(abs(sz+80)<3.)
    for side in (-1,1):
        samples = np.array([0,6,12,18,22,25])
        ref = np.array([np.average(z[rim],weights=np.exp(-.5*((x[rim]*side-a)/1.85)**2)) for a in samples])
        vertical = np.interp(abs(x),samples,np.r_[dst.line,dst.line[-1],dst.line[-1]]-ref)
        corner = smooth((abs(x)-14)/9)
        vertical += corner*.52
        w = smooth((37-abs(x))/11)*smooth((sy-97)/11)*smooth((19-abs(sz-src.seam))/11)*(x*side>=0)
        delta[:,0] -= side*corner*w*1.6
        delta[:,2] += vertical*w
        gain += w
    return delta, np.minimum(1.,gain)


def admissible(src, v, step):
    # Apply a common step within each spatial basis. Keep the orientation
    # of the authored surface, including the small folded socket triangles.
    for a in (1.,.75,.5,.33,.2,.1,.05,.025,.01):
        if jacobian_check(src,v+step*a).min()>.1:
            return a
    return 0.


def constrain(src, v, basis, step):
    # Project only the violating control directions. A single tight socket
    # should not prevent corrections at the opposite ear, chin and lips.
    for _ in range(10):
        candidate = v+basis@step
        bad = np.flatnonzero(jacobian_check(src,candidate)<.105)
        if not len(bad):
            break
        for i in bad:
            a,b,c = src.f[i]
            u,w = candidate[[b,c]]-candidate[a]
            n = src.skin.face_normals[i]/(2*src.skin.area_faces[i])
            gradient = (np.outer(basis[b]-basis[a],np.cross(w,n))+
                        np.outer(basis[c]-basis[a],np.cross(n,u)))
            length = np.sum(gradient**2)
            if length>1e-10:
                correction = .118-np.dot(np.cross(u,w),n)
                step += gradient*(correction/length)*.78
    return step*admissible(src,v,basis@step)


def register(src,dst,basis,base):
    query = surface(dst)
    guide,gain = tracks(src,dst,base)
    x,y,z = src.v.T
    front = (y>69)&(z>-121)&(z<58)
    active = np.flatnonzero(front)
    inner,skin = oral_seam(src)
    ear_zone = (abs(dst.v[:,0])>58)&(dst.v[:,1]<47)&(abs(dst.v[:,2]+13)<39)
    ear_width = np.percentile(abs(dst.v[ear_zone,0]),99)
    limit = np.clip(ear_width-np.percentile(abs(base[(abs(x)>75)&(y<35),0]),99),-12.,12.)
    B = basis[active]
    coef = np.zeros((basis.shape[1],3))
    for reg in (.85,.52,.33,.25,.16,.10,.08):
        v = base+basis@coef
        normal = neutral_normals(src,v)
        q,n,_,dot = query(v[active],normal[active])
        d = q-v[active]
        valid = ((dot>.16)&(np.linalg.norm(d,axis=1)<8)).astype(float)
        # Prefer the surface normal over a slide along the skin.
        d = .25*d+.75*n*np.sum(n*d,axis=1,keepdims=True)
        w = gain[active]
        target = guide[active]-(v-base)[active]
        # Orthogonal constraints allow a change in facial depth even at
        # a fixed eye opening or at the crease between the lips.
        step = np.zeros_like(coef)
        for axes,lock in [([0,2],w*4),([1],np.zeros_like(w))]:
            weight = valid+lock
            rhs = valid[:,None]*d[:,axes]+lock[:,None]*target[:,axes]
            left = (B.T*weight)@B+reg*np.eye(B.shape[1])
            step[:,axes] = solve(left,B.T@rhs-reg*coef[:,axes],assume_a='pos')
        if reg==.85:
            step[-2:,0] = [-limit,limit]
        else:
            step[-2:] = 0
        coef += constrain(src,v,basis,step)
    param = base+basis@coef
    # Residual is an independent geometric refinement, not a source-mesh swap.
    free = param.copy()
    protect = (gain>.45)|(y<80)|(z<-109)|(z>51)
    protect[inner] = protect[skin] = True
    for strength in (.55,.42,.30):
        normal = neutral_normals(src,free)
        p,n,_,dot = query(free[active],normal[active])
        move = np.zeros_like(free)
        good = (~protect[active])&(dot>.60)
        move[active[good]] = (p-free[active])[good]
        move *= np.minimum(strength,.62/np.maximum(np.linalg.norm(move,axis=1),1e-6))[:,None]
        for _ in range(9):
            bad = jacobian_check(src,free+move)<.105
            if not bad.any():
                break
            move[np.unique(src.f[bad])] *= .4
        free += move*admissible(src,free,move)
    return coef,param,free


def transfer(src,dst,v):
    # Reproject authored corner normals and UV together on the same chart.
    n = neutral_normals(src,v)
    q,_,tri,dot = surface(dst)(v,n)
    weights = tm.triangles.points_to_barycentric(dst.v[tri],q)
    sample = lambda attr:np.einsum('ij,ijk->ik',weights,attr[tri])
    fitted = sample(dst.normals)
    u = sample(dst.uv)
    x,y,z = v.T
    # Cut down texture streaks across seams, using neighbour agreement.
    a,b = src.skin.edges.T
    front = (y>dst.depth-14)&(abs(x)<58)&(z>-114)&(z<55)
    for _ in range(3):
        outlier = np.linalg.norm(u[a]-u[b],axis=1)>.072
        bad = np.bincount(a,weights=outlier,minlength=len(x))>src.skin.vertex_degree*.38
        for i in np.flatnonzero(bad&front):
            other = b[a==i]
            if len(other):
                u[i] = np.median(u[other],axis=0)
    mix = smooth((y-46)/32)*smooth((z+132)/28)*smooth((dot+.15)/.7)
    n += (fitted-n)*mix[:,None]*.91
    n /= np.maximum(1e-9,np.linalg.norm(n,axis=1,keepdims=True))
    return u.astype('<f'),np.column_stack([v*.001+[0,0,dst.height*.001],n]).astype('<f')


def close_lids(xyz,shape,rims):
    original = city['eyelid_offsets'](xyz,shape,rims)
    offsets = original.astype(float)/127
    x,y,z = (xyz-[0,shape[1],shape[2]]).T*1000
    for side,rim in zip((-1,1),rims):
        t = side*x-shape[0]*1000
        a,low,high = rim.T
        # A fitted arc avoids the abrupt kink where the projected aperture
        # meets a recessed tear duct. Roll both rims over the sphere.
        arc = np.polyfit(a,.78*low+.22*high,2)
        seam = np.polyval(arc,t)
        upper = offsets[:,0]<0
        distance = np.where(upper,z-np.interp(t,a,high),np.interp(t,a,low)-z)
        w = smooth((t-a[0]+1)/4)*smooth((a[-1]+1-t)/4)*smooth((y+1)/6)
        w *= smooth((5-distance)/4)*(abs(z)<16)*(abs(offsets[:,0])>0)
        goal = seam+np.where(upper,-.82,.48)+np.where(upper,1,-1)*np.maximum(0,distance-.55)*.68
        offsets[:,0] += w*((goal-z)/16-offsets[:,0])
        offsets[:,1] += w*np.where(upper,.23,.03)
    return np.rint(np.clip(offsets,-1,1)*127).astype('i1')


def run():
    out = directory()
    heads = library(out)
    src = heads.pop()
    landmarks(src)
    centers,B = cage(src)
    D = detail_basis(src)
    fingerprint = hashlib.sha256(centers.tobytes()+B.tobytes()+D.tobytes()).hexdigest()
    with (out/'basis.npz').open('xb') as f:
        np.savez(f,centers=centers,weights=B,detail=D,template=src.v,indices=src.f)
    info = dict(template=src.id,vertices=len(src.v),triangles=len(src.f),
                controls=B.shape[1]+D.shape[1],basis=fingerprint,results=[])
    print(info,flush=True)
    raw = json.loads((out/'library.json').read_text())[-1]
    fields = unpack(raw['v'],'<f',12)[:,8:].copy()
    lip = lip_region(src)
    # The commissures move as one surface. Taper hinge travel to the
    # same intermediate value on both lips before reaching the corner.
    open_weight = smooth((26-abs(src.v[:,0]))/15)
    hinge = .43+((src.uv[:,1]>.5).astype(float)-.43)*open_weight
    fields[:,0] += (hinge-fields[:,0])*lip
    inner,skin = oral_seam(src)
    fields[inner] = fields[skin]
    fields.astype('<f').tofile(out/'fields.bin')
    for i in range(7):
        h = heads[i] if i<6 else Head(json.loads((out/'challenge.json').read_text()))
        landmarks(h)
        initial = coarse(src,h,centers,B)[0]
        base = separate(src,reconstruct(src,h,B,initial))
        coef,param,free = register(src,h,D,base)
        np.save(out/f'{i}-controls.npy',np.vstack([initial,coef]))
        shape = h.shape*.001
        xyz = param*.001+[0,0,shape[2]]
        rims = city['eye_rim'](xyz,src.f,shape)
        lids = close_lids(xyz,shape,rims)
        lids.tofile(out/f'{i}-lids.bin')
        (out/f'{i}-muscles.bin').write_bytes(gzip_bytes(city['expression_fields'](xyz,fields,shape)))
        if h.child:
            w = np.zeros((len(xyz),4))
            city['child'].neck_weights(xyz[:,2],w,['head','neck_01','spine_03','unused'])
            w.astype('<f').tofile(out/f'{i}-neck.bin')
        row = dict(id=h.id,shape=shape.tolist())
        for name,v in [('param',param),('free',free)]:
            uv,stream = transfer(src,h,v)
            assert np.isfinite(uv).all() and np.isfinite(stream).all()
            stream.tofile(out/f'{i}-{name}.bin')
            uv.tofile(out/f'{i}-{name}-uv.bin')
            row[name] = metrics(src,h,v)
            row[name]['minProjectedAreaRatio'] = round(float(jacobian_check(src,v).min()),5)
        row['residual'] = np.percentile(np.linalg.norm(param-free,axis=1),[50,95,100]).tolist()
        info['results'].append(row)
        print(i, row['param'],row['free']['reversed'],flush=True)
        (out/'results.json').write_text(json.dumps(info,indent=2))


def gzip_bytes(encoded):
    import base64
    import gzip
    return gzip.decompress(base64.b64decode(encoded))


if __name__=='__main__':
    run()
