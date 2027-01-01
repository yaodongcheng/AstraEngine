"""Read the supplied Kyoto ZIP offline. Leave UVs, texture payloads and head
topology intact. All rig coordinates below are metres in city bind space."""
import base64, gzip, hashlib, json, struct, sys, zipfile
from pathlib import Path
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
sys.path.insert(0,str(Path(__file__).resolve().parent))
from jaw_binding import jaw_mask
import shijo_child as child

def digest(data): return hashlib.sha256(data).hexdigest()
def encode(data): return base64.b64encode(data).decode('ascii')
def pack(data): return encode(gzip.compress(data.tobytes(), compresslevel=2, mtime=0))
def ease(x):
    t=np.clip(x,0,1)
    return t*t*(3-2*t)

# Slots are indexed by household member. Source landmarks are measured
# in source mm (eye centre x/y/z and lip crease y). Units differ by export.
# Mesh ids are local to each GLB or glTF, never material slots in the city.
profiles=[
 ('npc_11_14.glb',(33,1706,96,1626),.925,{1:1,2:2,0:0,7:7,8:8},[4,6]),
 ('a11_38.glb',(34,1613,93,1537),.973,{0:1,1:2,3:6,6:7,9:0,10:8},[5]),
 ('a11_42.glb',(34,1715,83,1628),.93,{4:1,5:2,9:7,12:0,13:0,14:0},[8]),
 ('a11_40.glb',(35,1675,112,1591),.956,{3:1,4:2,8:7,11:0,12:8},[7]),
 ('a10_0828_MODEL_0.gltf',(28,1033,57,981),1.46,{2:1,0:7,9:0},[3,4,5]),
 ('a10_0830_MODEL_0.gltf',(28,1033,57,981),1.46,{2:1,0:7,9:0,11:0,12:0,13:0,7:6},[3,4,5,6])
]
class Source:
    def __init__(self,arc,file):
        path,=[k for k in arc.namelist() if k.endswith('/'+file)]
        self.path=path
        self.arc=arc
        self.unit=.01 if file.endswith('.gltf') else 1.
        data=arc.read(path)
        self.sha=digest(data)
        if self.unit==1:
            length=struct.unpack_from('<I',data,12)[0]
            self.g=json.loads(data[20:20+length])
            self.buf=data[28+length:]
        else:
            self.g=json.loads(data)
            self.buf=self.relative(self.g['buffers'][0]['uri'])
    def relative(self,uri):
        return self.arc.read(self.path.rsplit('/',1)[0]+'/'+uri)
    def view(self,i):
        v=self.g['bufferViews'][i]
        off=v.get('byteOffset',0)
        return self.buf[off:off+v['byteLength']]
    def attr(self,i):
        a=self.g['accessors'][i]
        v=self.g['bufferViews'][a['bufferView']]
        assert 'byteStride' not in v and 'sparse' not in a
        width={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        return np.frombuffer(self.view(a['bufferView']),{5126:'<f',5123:'<H',5125:'<I',5121:'B'}[a['componentType']],count=a['count']*width,offset=a.get('byteOffset',0)).reshape(-1,width)
    def jaw(self,k,name):
        nodes=self.g['nodes']
        parents=dict.fromkeys(range(len(nodes)))
        parents.update({c:i for i,n in enumerate(nodes) for c in n.get('children',[])})
        joint,=[i for i,n in enumerate(nodes) if n.get('name')==name]
        skin,=[n['skin'] for n in nodes if n.get('mesh')==k]
        mask=np.asarray(jaw_mask(parents,joint,self.g['skins'][skin]['joints']))
        pr,=self.g['meshes'][k]['primitives']
        ids=np.unique(self.attr(pr['indices']))
        att=pr['attributes']
        j,w=[np.hstack([self.attr(att[a])[ids] for a in sorted(att) if a.startswith(prefix)])
             for prefix in ('JOINTS_','WEIGHTS_')]
        reduced=(mask[np.where(w>0,j,0)]*w).sum(1)/np.maximum(1e-6,w.sum(1))
        assert reduced.max()>.9 and reduced.min()<.1
        return reduced
    def internal_mouth(self,tri,p):
        # The child GLTF combines the head, tongue and both dental arches in
        # one primitive. Identify the inner shells by connectivity, including
        # duplicated vertices on UV seams. Keep their original jaw weights.
        _,weld=np.unique(p.round(5),axis=0,return_inverse=True)
        weld=weld.ravel()
        skin=p[:,2]>1.015
        while True:
            count=skin.sum()
            skin[tri[skin[tri].any(1)]]=True
            skin|=np.isin(weld,weld[skin])
            if count==skin.sum():break
        assert (~skin).any() and np.all(np.abs(p[~skin,2]-.981)<.025)
        return ~skin
    def read(self,k):
        g=self.g
        pr,=g['meshes'][k]['primitives']
        ids,ix=np.unique(self.attr(pr['indices']).ravel(),return_inverse=True)
        p,n,uv=[self.attr(pr['attributes'][a])[ids].astype(float) for a in ['POSITION','NORMAL','TEXCOORD_0']]
        m=g['materials'][pr['material']]['pbrMetallicRoughness']
        tex=g['textures'][m['baseColorTexture']['index']]['source']
        im=g['images'][tex]
        img=self.relative(im['uri']) if 'uri' in im else self.view(im['bufferView'])
        assert img[:4]==b'\x89PNG'
        return p[:,[0,2,1]]*[-self.unit,self.unit,self.unit],n[:,[0,2,1]]*[-1,1,1],uv,ix.reshape(-1,3),img

def face(p,n,tri,part,profile,kind,rig):
    _,land,s,_,_=profile
    eye,level,depth,lip=np.array(land)*.001
    # One similarity map for eyes, teeth, skin, hair and accessories.
    eye_z=1.541 if kind<4 else level*s+child.EXTEND
    eye_y=.103
    xyz=(p-[0,depth,level])*s+[0,eye_y,eye_z]
    shape=[eye*s,eye_y,eye_z,eye_z+(lip-level)*s]
    x,y,z=xyz.T
    if kind==4 and part==0:
        # The fringe can obscure both eyes. Sweep the inner tips outward.
        fringe=ease((y-.067)/.054)*ease((1.618-z)/.066)*ease((z-1.48)/.04)*ease((.086-abs(x))/.053)
        z+=.020*fringe
        x+=np.sign(x)*.012*fringe
    # Tuck only the non-facial shoulder patch inside the collars.
    seam=ease((1.407-z)/.072) if part==1 and kind<4 else np.zeros_like(z)
    x*=1-.58*seam
    y+=seam*(.004-y)*.68
    z-=.009*seam
    w=np.zeros((len(x),len(rig)))
    neck=ease((1.475-z)/.08) if part!=0 else np.zeros_like(z)
    w[:,rig.index('head')]=1-neck
    w[:,rig.index('neck_01')]=neck*(1-seam)
    w[:,rig.index('spine_03')]=neck*seam
    if kind>=4:
        w[:]=0
        if part==1:child.neck_weights(z,w,rig)
        else:w[:,rig.index('head')]=1
    fields=np.zeros((len(x),4))
    if part in (1,2,0):
        # Smooth across connected neighbours only. The upper and lower lips
        # can overlap in space at rest but are different surface sheets.
        centre=shape[3]
        q=z-centre
        front=ease((y-.017)/.048)
        lower=(q<0).astype(float)
        uncertain=(abs(q)<.006)&(abs(x)<.031)&(y>.07)
        strong=(np.abs(n[:,2])>.43)&(abs(q)<.003)
        lower[strong]=(n[strong,2]>0)
        free=uncertain&~strong
        links=np.concatenate((tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]))
        a,b=np.vstack((links,links[:,::-1])).T
        degree=np.maximum(1,np.bincount(a,minlength=len(x)))
        for _ in range(16):
            mean=np.bincount(a,weights=lower[b],minlength=len(x))/degree
            lower[free]=mean[free]
        oral=ease((.038-abs(x))/.018)*ease((.032-abs(q))/.017)
        jaw=(lower*oral+ease((.027-q)/.055)*(1-oral))*front
        # At the commissures the two lip edges stay together during speech.
        hinge=ease((abs(x)-.010)/.017)*ease((.026-abs(q))/.018)
        jaw=jaw*(1-hinge)+.39*front*hinge
        if part==2:
            # Dentition and tongue are disconnected shells. Do not split
            # an individual tooth on the horizontal line between the lips.
            parent=np.arange(len(x))
            for _ in range(24):
                np.minimum.at(parent,a,parent[b])
                parent=parent[parent]
            mid=np.bincount(parent,weights=q)[parent]/np.bincount(parent)[parent]
            jaw=(mid<0).astype(float)
            fields[:,3]=0
        fields[:,0]=jaw
        fields[:,1]=oral*front
        fields[:,2]=ease((.018-abs(z-eye_z))/.012)*ease((.021-abs(abs(x)-eye*s))/.008)*front
        fields[:,3]=front if part!=2 else 0
    return xyz,n,fields,w,shape

def eye_rim(p,tri,shape):
    """Follow the opening between the lids, stopping at each canthus.
    Scan triangular cross sections, ignoring the back of the head. Tracking
    the previous gap avoids switching to the nose or a fold of skin.
    """
    # Work in millimetres in the front view of the neutral mesh.
    eye,depth,z0=np.array(shape[:3])*1000
    X,Y,Z=p.T*1000
    Y=Y-depth
    Z=Z-z0
    rims=[]
    for side in (-1,1):
        x=X*side-eye
        surface=Y[(abs(x)<5)&(abs(Z)<7)].max()
        faces=tri[(np.abs(x[tri]).min(axis=1)<.71*eye)&(Y[tri].max(axis=1)>0)&(np.abs(Z[tri]).min(axis=1)<18)]
        a=faces
        b=faces[:,[1,2,0]]
        def gap(t,ref):
            hit=(x[a]<t)!=(x[b]<t)
            h=a[hit]
            j=b[hit]
            w=(t-x[h])/(x[j]-x[h])
            y=Y[h]+w*(Y[j]-Y[h])
            z=Z[h]+w*(Z[j]-Z[h])
            # Reject inward-facing socket lining which can cover part of
            # the projected opening while actually behind the eyeball.
            front=y.reshape(-1,2).max(axis=1)>max(2.,.48*surface-abs(t)*.5)
            s=z.reshape(-1,2)[front]
            if not len(s):return
            bot=s.min(axis=1)
            top=s.max(axis=1)
            if ((bot<ref)&(top>ref)).any():return
            lo=top[top<=ref].max(initial=-25)
            hi=bot[bot>=ref].min(initial=25)
            if hi-lo>.1 and hi<13 and lo>-17:return (lo,hi)
        edges=[]
        for d in (-1,1):
            ref=-2
            for i in range(51):
                t=d*(i*.5+.01)
                g=gap(t,ref)
                if g is None:break
                lo,hi=g
                ref=(lo+hi)/2
                edges.append([t,lo,hi])
        if len(edges)<20:
            raise ValueError('Eye aperture could not be traced')
        rim=np.array(sorted(edges))
        # Interpolate to a fixed corner just outside the last open section.
        for i in (0,-1):
            mid=rim[i,1:].mean()
            edge=[rim[i,0]+(-1 if i==0 else 1),mid,mid]
            rim=np.vstack((edge,rim)) if i==0 else np.vstack((rim,edge))
        rims.append(rim)
    return rims

def eyelid_offsets(points,shape,rims,lash=False):
    """Quantized neutral-to-contact displacement and rim weights. Millimetres."""
    eye,depth,z0=np.array(shape[:3])*1000
    X,Y,Z=points.T*1000
    result=np.zeros((len(X),4))
    for side,rim in zip((-1,1),rims):
        x=X*side-eye
        z=Z-z0
        lo=np.interp(x,rim[:,0],rim[:,1])
        hi=np.interp(x,rim[:,0],rim[:,2])
        gap=hi-lo
        upper=z>(lo+hi)*.5
        dist=np.where(upper,z-hi,lo-z)
        # Full movement only near the margin. Leave the orbital tissue
        # and both corners stationary, including duplicated UV vertices.
        mask=ease((Y-depth+1)/5)*ease(1-np.maximum(0,dist-1.2)/np.where(upper,13.,10.))
        thick=ease(gap/1.6)
        travel=np.where(upper,-.80,.20)*gap
        # The margin is a curved strip. Include the turn around its edge,
        # particularly when the visible aperture is shallow.
        overlap=.38+.85*ease((10-gap)/5)
        dz=mask*(travel+np.where(upper,-overlap,.26)*thick)
        # Approximate a rotation over the globe. Preserve lid clearance,
        # roll the upper lashes down instead of flattening the entire card.
        radius=.44*eye
        dy=np.clip(-(2*z+dz)*dz/(2*radius),-.7,1.3)+mask*thick*np.where(upper,.84,.27)
        if lash:
            dz-=np.where(upper,.85,0)*mask*thick*ease((Y-depth-15)/6)
        result[:,0]+=dz/16
        result[:,1]+=dy/4
        result[:,2]+=mask*gap/16
        result[:,3]+=mask*thick*ease(1-np.abs(dist)/2.5)
    return np.rint(np.clip(result,-1,1)*127).astype('i1')

def expression_fields(xyz,fields,shape):
    """Bake eight scalar influence fields in final vertex order, one byte each.

    Directions are reconstructed in bind space. Never paint the oral shell
    or the back of the head. Each model shares its stream across instances.
    """
    x,y,z=xyz.T
    eye,depth,level,mouth=shape
    dx=(abs(x)-eye)/eye
    dz=(z-level)/eye
    front=fields[:,3]*ease((y-depth+.040)/.032)
    lip=(z-mouth)/(level-mouth)
    r=abs(x)/(.74*eye)
    def bell(u,v):
        return np.exp(-u*u-v*v)*front
    lid=ease((.65-abs(dx))/.24)*ease((.58-abs(dz+.05))/.25)*front
    lower=bell(dx/.49,(dz+.32)/.25)
    cheek=bell((dx-.13)/.72,(dz+.93)/.74)
    fold=bell((r-.87+.74*lip)/.24,(lip-.22)/.32)
    corner=bell((r-.98)/.57,lip/.31)
    seal=ease((1.12-r)/.46)*ease((.19-abs(lip))/.125)*front
    inner=bell((dx+.54)/.47,(dz-.66)/.46)
    brow=bell(dx/.78,(dz-.79)/.44)
    data=np.column_stack((lid,lower,cheek,fold,corner,seal,inner,brow))
    return pack(np.rint(data*255).astype('u1'))

def dress(p,n,kind,k,rig):
    # Transform the angled sleeves about the shoulder separately from
    # the central torso. Keep wide cuffs away from the hip on both sides.
    ref=[1.706,1.613,1.715,1.675,1.033,1.033][kind]
    scale=1.541/ref
    x,y,z=(p*scale).T
    side=np.sign(x)
    span=abs(x)
    sleeve=ease((span-.164)/.109)*ease((z-.654)/.20)
    if kind==0 and k==6:sleeve*=0
    dx,dz=span-.176,z-1.35
    angle=.50 if kind<4 else .54
    sn,cs=np.sin(angle),np.cos(angle)
    length=(dx-dz)*.707
    arm=.198+cs*dx+sn*dz
    h=1.344-sn*dx+cs*dz
    arm=.137+np.logaddexp(0,(arm-.137)*37)/37
    reach=ease((length-.235)/.26)
    # Body follows city bind. Keep cloth at the waist continuous across slots.
    u=side*((1-sleeve)*span+sleeve*arm)
    v=y+.014+sleeve*(.015+.064*reach)
    h=z+(h-z)*sleeve
    nx,ny,nz=n.T
    nx,nz=nx+sleeve*((cs-1)*nx+side*sn*nz),nz+sleeve*((cs-1)*nz-side*sn*nx)
    normal=np.column_stack((nx,ny,nz))
    w=np.zeros((len(x),len(rig)))
    def add(name,val):w[:,rig.index(name)]+=val
    low=ease((.91-h)/.17)
    body=(1-sleeve)*(1-low)
    chest=ease((h-.91)/.4)
    add('pelvis',body*(1-chest)**2)
    add('spine_01',body*2*chest*(1-chest))
    add('spine_03',body*chest**2)
    for sign,lr in [(-1,'_l'),(1,'_r')]:
        r=(side==sign)*sleeve
        bend=ease((1.145-h)/.174)
        add('upperarm'+lr,r*(1-bend));add('lowerarm'+lr,r*bend)
        leg=(1-sleeve)*low*ease((.048+sign*x)/.096)
        calf=ease((.574-h)/.22)
        add('thigh'+lr,leg*(1-calf));add('calf'+lr,leg*calf)
    return np.column_stack((u,v,h)),normal,np.zeros((len(x),4)),w,sleeve
def clip(rows,tri,dist):
    # Retain an exact seam in bind space, interpolating UVs and skin weights.
    mask=dist[tri]>=0
    full=tri[mask.all(1)]
    edge=tri[mask.any(1)&~mask.all(1)]
    extra=[];cut={};faces=[]
    for f in edge:
        poly=[]
        for a,b in zip(f,[f[1],f[2],f[0]]):
            if dist[a]>=0:poly.append(a)
            if (dist[a]<0)!=(dist[b]<0):
                key=tuple(sorted((a,b)))
                if key not in cut:
                    t=dist[a]/(dist[a]-dist[b])
                    cut[key]=len(rows)+len(extra)
                    extra.append(rows[a]+(rows[b]-rows[a])*t)
                poly.append(cut[key])
        for j in range(1,len(poly)-1):faces.append([poly[0],poly[j],poly[j+1]])
    if extra:
        rows=np.vstack((rows,extra));full=np.vstack((full,faces))
    return rows,full

def emit(rows,tri,part,**meta):
    ids,index=np.unique(tri.ravel(),return_inverse=True)
    v=rows[ids,:12].copy()
    w=rows[ids,12:]
    v[:,3:6]/=np.maximum(1e-7,np.linalg.norm(v[:,3:6],axis=1,keepdims=True))
    width=8 if ((w>0).sum(1)>4).any() else 4
    order=np.argsort(-w,axis=1)[:,:width]
    values=np.take_along_axis(w,order,axis=1)
    assert len(v)<65536 and np.isfinite(v).all() and values.sum(1).min()>.98
    values/=values.sum(1)[:,None]
    return dict(part=part,width=width,count=len(v),v=pack(v.astype('<f')),i=pack(index.astype('<H')),
                j=pack(order.astype('B')),w=pack(values.astype('<f')),**meta)

class Library:
    """Read the six fitted models only, comparing each dependency to the upload."""
    def __init__(self,root,archive):
        self.files={}
        self.archive=archive
        table=json.loads((root/'Metadata/角色表.json').read_bytes())
        assert table['version']=='1.1.0'
        records={r['id']:r for r in table['characters']}
        self.ids=['J2-a11_0014','J2-a11_0038','J2-a11_0042','J2-a11_0040','J1-a10_0828','J1-a10_0830']
        for id,profile in zip(self.ids,profiles):
            record=records[id]
            assert not record['person']
            slot=record['models'][0]
            old,=[p for p in archive.namelist() if p.endswith('/'+profile[0])]
            for item in slot['files']:
                relative=Path(item['path']).relative_to(slot['root'])
                assert '..' not in relative.parts
                key=old.rsplit('/',1)[0]+'/'+relative.as_posix()
                self.files[key]=(root/item['path'],item['sha256'])
    def namelist(self):
        return self.files.keys()
    def read(self,key):
        file,expected=self.files[key]
        data=file.read_bytes()
        assert digest(data)==expected
        original=self.archive.read(key)
        if key.endswith('.gltf'):
            a,b=json.loads(data),json.loads(original)
            for doc in (a,b):doc['asset'].pop('generator',None)
            assert a==b
        else:assert original==data
        return data

def build(path,rig,root=None):
    assert digest(path.read_bytes())=='e0b6c8c1108704356a7a0688742aa36444a94dab353d32777892955762c27754'
    arc=zipfile.ZipFile(path)
    for key,info in json.loads(arc.read('manifest.json'))['files'].items():
        assert digest(arc.read(key))==info['sha256']
    library=Library(root,arc) if root else None
    maps={};meshes=[];sources=[];normal_maps={};normal_slots={}
    for kind,prof in enumerate(profiles):
        file,land,scale,head,garments=prof
        src=Source(library or arc,file)
        record=dict(source=src.path,sha=digest(arc.read(src.path)),kind=kind,parts=[])
        if library:record.update(character=library.ids[kind],libraryHash=src.sha)
        eyelids=[]
        if kind>=4:record['bind']=child.profile(src)
        for k in list(head)+garments+([1] if kind>=4 else []):
            p,n,uv,tri,img=src.read(k)
            sha=digest(img)
            primitive=src.g['meshes'][k]['primitives'][0]
            normal=src.g['materials'][primitive['material']].get('normalTexture')
            if normal and library and head.get(k) not in (2,7,8):
                assert normal.get('texCoord',0)==0
                ref=src.g['images'][src.g['textures'][normal['index']]['source']]
                raw=src.relative(ref['uri']) if 'uri' in ref else src.view(ref['bufferView'])
                key=digest(raw)
                normal_maps.setdefault(key,'data:image/png;base64,'+encode(raw))
                normal_slots[f'{kind}/{k}']=list(normal_maps).index(key)
            if sha not in maps:maps[sha]='data:image/png;base64,'+encode(img)
            meta=dict(model=kind,sourceMesh=k,texId=list(maps).index(sha))
            entry=dict(mesh=k,tex=sha,points=len(p),faces=len(tri))
            if k in head:
                part=head[k]
                xyz,n,fields,w,shape=face(p,n,tri,part,prof,kind,rig)
                if part in (1,2) and kind in (0,4,5):
                    entry['jaw']='bone_0416' if kind==0 else 'bone_304'
                    fields[:,0]=src.jaw(k,entry['jaw'])
                    if kind>=4:
                        inside=src.internal_mouth(tri,p)
                        fields[inside,1:]=[0,-1,0]
                rows=np.column_stack((xyz,n,uv,fields,w))
                mesh=emit(rows,tri,part,shape=shape,**meta)
                if part in (1,8):
                    eyelids.append((mesh,xyz[np.unique(tri)],shape))
                if part==1:
                    rims=eye_rim(xyz,tri,shape)
                    ids=np.unique(tri)
                    mesh['muscles']=expression_fields(xyz[ids],fields[ids],shape)
                    record['face']=k
                    record['landmarks']=land
                    record['faceHash']=digest(gzip.decompress(base64.b64decode(mesh['v'])))
                    record['faceIndices']=digest(gzip.decompress(base64.b64decode(mesh['i'])))
                meshes.append(mesh)
            else:
                if kind==5 and k==5:
                    # The hair ribbon shares a material with the red kimono.
                    # It belongs on the head even after a wardrobe change.
                    ribbon=p[tri,2]>.99
                    assert not (ribbon.any(1)^ribbon.all(1)).any()
                    head_tri=tri[ribbon.all(1)]
                    xyz,norm,fields,w,shape=face(p,n,head_tri,6,prof,kind,rig)
                    meshes.append(emit(np.column_stack((xyz,norm,uv,fields,w)),head_tri,6,shape=shape,**meta))
                    tri=tri[~ribbon.any(1)]
                xyz,n,fields,w,arm=child.child_mesh(src,p,n,kind,k,rig) if kind>=4 else dress(p,n,kind,k,rig)
                rows=np.column_stack((xyz,n,uv,fields,w))
                if (kind,k) in [(4,5),(5,3),(5,4)]:
                    # Wide hanging sleeves cross the belt plane in bind pose.
                    # Keep them whole and completely out of the sash pass.
                    meshes.append(emit(rows,tri,13,slot=0,variant=1,**meta))
                    record['parts'].append(entry)
                    continue
                if kind>=4 and k==1:
                    meshes.append(emit(rows,tri,14,**meta))
                    record['parts'].append(entry)
                    continue
                if (kind,k) in [(4,4),(5,6)]:
                    # Feet are separate islands in the native lower garment.
                    # UV islands share positions even where their indices split.
                    _,weld=np.unique(np.round(p,5),axis=0,return_inverse=True)
                    weld=weld.ravel()
                    foot=p[:,2]<.02
                    while True:
                        old=foot.sum()
                        foot[tri[foot[tri].any(1)]]=True
                        foot|=np.isin(weld,weld[foot])
                        if foot.sum()==old:break
                    assert p[foot,2].max()<.12
                    rows[foot,12:]=0
                    for side,sign in [('_l',-1),('_r',1)]:
                        rows[foot&(p[:,0]*sign>0),12+rig.index('foot'+side)]=1
                    shoes=tri[foot[tri].all(1)]
                    meshes.append(emit(rows,shoes,15,**meta))
                    tri=tri[~foot[tri].any(1)]
                level=xyz[:,2]+arm*.65
                for slot,side in enumerate([1,-1]):
                    data,t=clip(rows,tri,side*(level-1.008))
                    if len(t):
                        # Extend the internal lip of the seam under the sash.
                        near=ease((.039-abs(data[:,2]-1.008))/.038)
                        data=data.copy()
                        data[:,2]-=side*.022*near
                        meshes.append(emit(data,t,13,slot=slot,variant=1,**meta))
                sash,t=clip(rows,tri,np.minimum(xyz[:,2]-.968,.211-abs(xyz[:,0])))
                sash,t=clip(sash,t,1.064-sash[:,2])
                if len(t):
                    sash=sash.copy()
                    sash[:,:2]*=1.035
                    meshes.append(emit(sash,t,13,slot=2,variant=1,**meta))
            record['parts'].append(entry)
        for m,points,shape in eyelids:
            m['lids']=pack(eyelid_offsets(points,shape,rims,m['part']==8))
        sources.append(record)
    return dict(meshes=meshes,maps=list(maps.values()),sources=sources,
                normals=list(normal_maps.values()),normalHashes=list(normal_maps),normalSlots=normal_slots)
if __name__=='__main__':
    json.dump(build(Path(sys.argv[1]),json.load(sys.stdin),Path(sys.argv[2]) if len(sys.argv)>2 else None),sys.stdout,separators=(',',':'))
