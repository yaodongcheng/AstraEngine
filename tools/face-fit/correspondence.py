"""Atlas-aware priors for the fixed r133 cage. Distances in mm."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.linalg import solve
from fit import smooth, reconstruct, jacobian_check, outer, neutral_normals
from detail import separate, oral_seam, lip_region, constrain


def shared_chart(src,h):
    # Correspondence across different vertex ordering and seam duplicates.
    dist,idx=cKDTree(h.uv).query(src.uv,k=5)
    if np.mean(dist[:,0]<.0005)<.65:
        return None
    spatial=np.linalg.norm(h.v[idx]-src.v[:,None,:],axis=2)
    j=(dist*3200+spatial).argmin(1)
    a=np.arange(len(j))
    good=(dist[a,j]<.001)&(spatial[a,j]<37)
    return idx[a,j],good


def cage_prior(src,h,B,D,chart):
    # Fit homologous points in parameter space, never copying target vertices
    # into the delivered stream. Preserve the collar and oral shell.
    idx,good=chart
    x,y,z=src.v.T
    w=good*smooth((z+133)/30)
    w*=np.isin(np.arange(len(x)),outer(src))
    weight=w*(1+1.7*((y>88)&(abs(x)<55)&(z>-100)&(z<28)))
    target=h.v[idx]-src.v
    left=B.T*weight
    c=solve(left@B+np.eye(B.shape[1])*.47,left@target,assume_a='pos')
    for factor in (1.,.85,.7,.55,.4,.25,.1,0):
        base=separate(src,reconstruct(src,h,B,c*factor))
        if jacobian_check(src,base).min()>.12:break
    c*=factor
    left=D.T*weight
    step=solve(left@D+np.eye(D.shape[1])*.28,left@(h.v[idx]-base),assume_a='pos')
    step=constrain(src,base,D,step)
    return c,step,base+D@step


def jaw_model(src,h,B,chart):
    # A single affine oral control. Regularize toward translation so this
    # cannot fit a different tongue or mouth by means of a vertex residual.
    shell=B[:,-7]>.99
    if chart:
        idx,good=chart
        take=shell&good
        if take.sum()>100:
            p=src.v[take]
            q=h.v[idx[take]]-p
            center=p.mean(0)
            rel=p-center
            linear=solve(rel.T@rel+1800*np.eye(3),rel.T@q,assume_a='pos')
            return np.vstack((linear,q.mean(0)-center@linear))
    if h.seam>-65 and h.id.startswith('J1-'):
        # Short mandible. Bring the posterior wall forward, preserving
        # the oral seam on the outside of the mesh.
        return np.array([[-.17,0.,0.],[0.,-.32,0.],[0.,0.,-.14],[0.,32.,-10.]])
    return np.zeros((4,3))


def jaw_pose(src,B,v,model):
    shell=B[:,-7]>.99
    rel=src.v[shell]
    result=v.copy()
    influence=smooth((113-rel[:,1])/38)
    result[shell]+=influence[:,None]*(rel@model[:3]+model[3])
    inner,skin=oral_seam(src)
    result[inner]=result[skin]
    return result


def short_profile(h,landmarks):
    # In a shallow chin the standard vertical interval misses the groove.
    x,y,z=h.v.T
    if (z[(abs(x)<10)&(y>94)].min()>-106 and h.tip[2]>-38):
        h.lip=-62.
        try:
            landmarks(h)
        except (IndexError,ValueError) as exc:
            if 'aperture' not in str(exc) and 'zero-size' not in str(exc):raise
    # A single failed ray must not pull the centre of the lip into a V.
    median=np.median(h.line[1:])
    if np.ptp(h.line[1:])<4 and abs(h.line[0]-median)>5:
        h.line[0]=median-.5
        h.seam=h.line[0]
        upper=(abs(x)<9)&(abs(z-h.seam-5)<5)
        if upper.any():h.crest=y[upper].max()


def ear_charts(src,h,v,uv):
    # Map the helix in ear-local coordinates. A skull-space nearest point
    # may otherwise lie on the scalp behind the ear.
    for side in (-1,1):
        def zone(p):
            x,y,z=p.T
            candidates=(x*side>63)&(y<42)&(abs(z+10)<40)
            if candidates.sum()<50:return None
            extent=np.percentile(x[candidates]*side,99)
            return candidates&(x*side>extent-14)
        target=zone(h.v)
        region=zone(v)
        if target is None or region is None or np.sum(target)<30:continue
        def local(p):
            low,high=np.percentile(p,[5,95],axis=0)
            return (p-(low+high)*.5)/np.maximum(high-low,5.)
        if np.sum(region)<30:continue
        tree=cKDTree(local(h.v[target]))
        dist,ids=tree.query(local(v[region]),k=5)
        weight=1/(.02+dist)**2
        tex=np.sum(h.uv[target][ids]*weight[:,:,None],axis=1)/weight.sum(1)[:,None]
        width=v[region,0]*side
        gain=smooth((width-width.min())/5)
        uv[region]+=gain[:,None]*(tex-uv[region])


def street_lips(h):
    # Street atlas has a deep oral strip. Its upper and lower *outer*
    # margins can be identified even when the subnasal groove is deeper.
    scale=2 if h.uv[:,0].max()<.51 else 1
    uv=h.uv*scale
    x,y,z=h.v.T
    region=(abs(x)<26)&(y>90)&(z<-46)&(z>-117)
    if np.sum(region)<10:return
    pts=h.v[region]
    tex=uv[region]
    line=[]
    for a in (0,6,12,18):
        d=np.abs(abs(pts[:,0])-a)
        ring=np.array([pts[np.argmin(d+420*abs(tex[:,1]-t))] for t in (.581,.623)])
        line.append(ring[:,2].mean())
    if -102<line[0]<-54 and np.ptp(line)<12:
        h.line=np.array(line)
        h.seam=line[0]
        upper=region&(abs(x)<8)&(abs(z-h.seam-6)<6)
        if upper.any():h.crest=y[upper].max()


def clearance(src,v,extra):
    if not extra:return v
    x,y,z=src.v.T
    u=src.uv[:,1]
    w=lip_region(src)*smooth((.016-abs(u-.5))/.009)
    w*=.48+.52*smooth((abs(x)-7)/7)
    v=v.copy()
    v[:,2]+=extra*np.where(u<.5,1.,-1.)*w
    inner,skin=oral_seam(src)
    v[inner]=v[skin]
    return v


def atlas(src,h,v,uv,stream,chart):
    if chart is not None:
        idx,good=chart
        # Authored charts provide the intended side of every UV seam.
        uv=src.uv.copy()
        n=neutral_normals(src,v)
        near=good&(np.linalg.norm(h.v[idx]-v,axis=1)<6)
        normal=h.normals[idx]
        near&=np.sum(normal*n,axis=1)>.5
        n[near]=.8*normal[near]+.2*n[near]
        stream[:,3:6]=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
        return uv,stream
    x,y,z=src.v.T
    a,b=src.skin.edges.T
    # Keep the left and right UV copies on opposite sides of the rear seam.
    side=(y<0)&(abs(x)<31)
    bad=side&((src.uv[:,0]<.5)!=(uv[:,0]<.5))&(abs(uv[:,0]-.5)>.32)
    uv[bad,0]=1-uv[bad,0]
    street=h.id.startswith('npc')
    if h.id.startswith('J1-'):
        ear_charts(src,h,v,uv)
    if street:
        scale=2 if h.uv[:,0].max()<.51 else 1
        origin=src.uv
        s=origin[:,1]
        # Monotone chart between bridge, tip, nostrils, vermilion and chin.
        sy=np.interp(s,[.23,.30,.36,.405,.438,.46,.475,.49,.496,.50,.504,.512,.53,.563,.64],
                        [.29,.35,.414,.466,.501,.535,.554,.572,.584,.603,.624,.630,.64,.664,.72])
        sx=.5+(origin[:,0]-.5)*np.interp(s,[.28,.4,.46,.50,.58],[1.15,1.17,1.19,1.24,1.23])
        prior=np.column_stack([sx,sy])/scale
        w=smooth((43-abs(x))/19)*smooth((y-92)/16)*smooth((-z-10)/20)*smooth((z+115)/17)
        w*=smooth((.70-s)/.1)
        uv+=w[:,None]*(prior-uv)
    # Denoise small, isolated projection glitches without averaging across
    # the original atlas boundaries or the upper and lower lip rings.
    preserve=(abs(abs(x)-32)<19)&(abs(z)<9)&(y>90)
    d=np.linalg.norm(src.uv[a]-src.uv[b],axis=1)
    for _ in range(3):
        delta=np.linalg.norm(uv[a]-uv[b],axis=1)
        valid=(d<.04)&(delta<.048)
        count=np.bincount(a,weights=valid,minlength=len(x))
        mean=np.array([np.bincount(a,weights=valid*t[b],minlength=len(x)) for t in uv.T]).T
        weight=((count>2)&~preserve)*.43
        uv+=(mean/np.maximum(count,1)[:,None]-uv)*weight[:,None]
    return uv,stream
