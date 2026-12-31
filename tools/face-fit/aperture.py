"""Local orthographic occlusion tests for indexed neutral heads, in mm."""
import numpy as np
import trimesh as tm
from scipy.ndimage import label


def embedded(v,tri,uv):
    # Some J2 head files pack textured eyes inside the skin primitive. Identify
    # closed spherical components by their actual positions, never vertex IDs.
    _,weld=np.unique(v.round(2),axis=0,return_inverse=True)
    weld=weld.ravel()
    edges=weld[tri[:,[0,1,1,2,2,0]].reshape(-1,2)]
    pick=np.zeros(len(v),bool)
    sides=set()
    for component in tm.graph.connected_components(edges,min_len=200):
        idx=np.flatnonzero(np.isin(weld,component))
        pts=v[idx]
        lo,hi=pts.min(0),pts.max(0)
        center=(lo+hi)*.5
        if not (24<abs(center[0])<40 and abs(center[1]-103)<6 and abs(center[2])<5):continue
        if not np.all((hi-lo>22)&(hi-lo<43)) or np.ptp(hi-lo)>2:continue
        if uv[idx,0].max()>.20 or uv[idx,1].min()<.80:continue
        pick[idx]=True
        sides.add(np.sign(center[0]))
    if not pick.any():return None
    assert len(sides)==2 and np.all(pick[tri].all(1)==pick[tri].any(1))
    return pick[tri].all(1)


def depth(v,tri,side,step=.5):
    # Scan a fixed front-view window around each eye. A true depth test
    # distinguishes a covered socket from an eyeball crossing the skin.
    w,h=int(40/step),int(28/step)
    x,y,z=v.T
    px=(side*x-12)/step-.5
    pz=(z+14)/step-.5
    use=(abs(px-w/2)<w*.85)&(abs(pz-h/2)<h*.86)&(y>70)
    faces=tri[use[tri].any(1)]
    u,q=px[faces],pz[faces]
    def ranges(t,n):
        low=np.maximum(0,np.ceil(t.min(1)).astype(int))
        return low,np.maximum(0,np.minimum(n-1,np.floor(t.max(1)).astype(int))-low+1)
    l,nx=ranges(u,w)
    b,nz=ranges(q,h)
    count=nx*nz
    ids=np.repeat(np.arange(len(count)),count)
    off=np.arange(len(ids))-(np.cumsum(count)-count)[ids]
    col=l[ids]+off%nx[ids]
    row=b[ids]+off//nx[ids]
    ax,bx,cx=u.T
    az,bz,cz=q.T
    den=(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
    den[abs(den)<1e-10]=np.nan
    dx,dz=col-ax[ids],row-az[ids]
    m=(dx*(cz-az)[ids]-dz*(cx-ax)[ids])/den[ids]
    n=(dz*(bx-ax)[ids]-dx*(bz-az)[ids])/den[ids]
    valid=(m>=-1e-8)&(n>=-1e-8)&(m+n<=1.00000001)
    ay,by,cy=y[faces].T
    result=np.full((h,w),-np.inf)
    np.maximum.at(result,(row[valid],col[valid]),(ay[ids]+m*(by-ay)[ids]+n*(cy-ay)[ids])[valid])
    return result


def visibility(p,f,globe,side,step=.5):
    return globe>depth(p,f,side,step)


def profile(mask,step=.5):
    labels,n=label(mask)
    if n==0:return np.empty((0,3))
    main=labels==(1+np.argmax(np.bincount(labels.ravel())[1:]))
    col=np.flatnonzero(main.any(0))
    low=np.argmax(main,axis=0)[col]
    high=len(mask)-np.argmax(main[::-1],axis=0)[col]
    return np.column_stack([(col+.5)*step-20,low*step-14,high*step-14])


def iou(a,b):
    return np.count_nonzero(a&b)/max(1,np.count_nonzero(a|b))


def kernel(x):
    a=np.exp(-.5*((x[:,None]-np.arange(-12,13,6))/4.8)**2)
    return a/np.maximum(a.sum(1,keepdims=True),.1)


def controls(src,side):
    from fit import smooth
    x,y,z=src.v.T
    t=x*side-src.eye
    rim=src.rim[int(side>0)]
    lo,hi=[np.interp(t,rim[:,0],a) for a in rim[:,1:].T]
    phase=smooth((z-lo)/np.maximum(hi-lo,2.))
    # Move each eyelid together with its inner fold. Fade to zero before
    # the brow, nose and orbital bone. The globe does not move.
    soft=smooth((y-78)/24)*smooth((24-abs(t))/10)*smooth((24-abs(z))/14)
    arc=kernel(t)*soft[:,None]
    lateral=np.clip(t/10,-1,1)
    return np.column_stack([arc*(1-phase[:,None]),arc*phase[:,None],soft,
                            lateral*soft,lateral**2*soft])


def apply_lids(src,v,parameters):
    p=v.copy()
    for side,c in zip((-1,1),parameters):
        mat=controls(src,side)
        p[:,2]+=mat[:,:10]@np.asarray(c[:10])
        p[:,1]+=mat[:,10:len(c)]@np.asarray(c[10:])
    return p


def adjust(src,v,h,outer,eye,indices,side):
    # Optimize each side independently, measuring the actually exposed eye
    # through the projected surface. Fit low-dimensional rim displacements.
    M=controls(src,side)
    active=np.flatnonzero(M[:,10]>0)
    a=src.f[np.any(M[src.f,10]>0,axis=1)]
    abc=src.v[a]
    n=np.cross(abc[:,1]-abc[:,0],abc[:,2]-abc[:,0])
    reference_area_sq=np.sum(n*n,axis=1)
    def admissible(p):
        t=p[a]
        cross=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
        return np.all(np.einsum('ij,ij->i',cross,n)>.1*reference_area_sq)
    globe=depth(eye,indices,side)
    ref=visibility(h.v,outer,globe,side)
    target=profile(ref)
    best=np.zeros(13)
    region=src.f[np.any((np.abs(side*v[:,0]-32)<33)[src.f]&(np.abs(v[:,2])<29)[src.f],axis=1)]
    def place(c):
        p=v.copy()
        p[active,2]+=M[active,:10]@c[:10]
        p[active,1]+=M[active,10:]@c[10:]
        return p
    def score(c):
        p=place(c)
        if not admissible(p):return -1.,None
        mask=visibility(p,region,globe,side)
        # Prefer smaller moves when projected agreement is comparable.
        dy=np.max(abs(p[active,1]-v[active,1]))
        if dy>5.25:return -1.,None
        rough=np.linalg.norm(np.diff(c[:10].reshape(2,5),2,axis=1))
        return iou(ref,mask)-.00095*dy**2-.0006*rough-.00055*np.linalg.norm(c[:10]),mask
    quality,mask=score(best)
    if quality<0 or len(target)<18 or quality>.951:return best
    for dy in (.55,1.2,2.,3.1,4.4):
        trial=np.zeros(13)
        trial[10]=dy
        q,check=score(trial)
        if q>quality:
            best,quality,mask=trial,q,check
    for iteration in range(6):
        found=profile(mask)
        if len(found)<12:break
        low=max(found[0,0],target[0,0])
        high=min(found[-1,0],target[-1,0])
        subset=target[(target[:,0]>=low)&(target[:,0]<=high)]
        if len(subset)<10:break
        points=subset[:,0]
        delta=subset[:,1:]-np.column_stack([np.interp(points,found[:,0],y) for y in found[:,1:].T])
        weights=kernel(points)
        delta=np.clip(delta,-3.8,3.8)
        dc=np.linalg.solve(weights.T@weights+.65*np.eye(5),weights.T@delta)
        dc=np.r_[dc.T.ravel(),0.,0.,0.]
        previous=quality
        start=best.copy()
        for k in (1.,.6,.3,.15,.07):
            trial=start+k*dc
            if abs(trial[:10]).max()>5.5:continue
            q,check=score(trial)
            if q>quality:
                best,quality,mask=trial,q,check
        # Split the depth of the inner and outer corners. A single forward
        # displacement can conceal one puncture but leave the other exposed.
        if iteration in (0,2,4) or quality<=previous+.001:
            scale=1.35 if iteration<2 else .65 if iteration<4 else .32
            for j in ([11,12,10,2,7,1,8,3,6,4,9,0,5] if quality<.88 else [11,12,10]):
                start=best.copy()
                for sign in (-1,1):
                    trial=start.copy()
                    trial[j]+=sign*scale
                    if abs(trial[j])>5.5:continue
                    q,check=score(trial)
                    if q>quality+.00025:
                        best,quality,mask=trial,q,check
        if quality<=previous+.0001 and iteration>=3:break
    return best


def measure(ref,outer,eye,indices,p,f,step=.32):
    result=[]
    for side in (-1,1):
        globe=depth(eye,indices,side,step)
        a=visibility(ref,outer,globe,side,step)
        b=visibility(p,f,globe,side,step)
        result.append(round(iou(a,b),5))
    return result
