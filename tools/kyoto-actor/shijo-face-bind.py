"""Single local portrait. Keep the FBX facial features in their original proportions."""
import sys, json, runpy, base64
from pathlib import Path
import numpy as np

base=runpy.run_path(str(Path(__file__).with_name('shijo-import.py')))
rig=json.load(sys.stdin)
data=np.load(sys.argv[1])
folder=Path(sys.argv[2])
def bitmap(name):
    buf=(folder/name).read_bytes()
    return 'data:image/'+('png' if name.endswith('.png') else 'jpeg')+';base64,'+base64.b64encode(buf).decode()

def collar(rows,tri):
    # Trace the actual lower boundary across UV splits. Extend its normals
    # and skin colour into the town collar, before generating neck weights.
    p,weld=np.unique(np.round(rows[:,:3]*1e5),axis=0,return_inverse=True)
    weld=weld.ravel()
    edges=np.concatenate([tri[:,[j,(j+1)%3]] for j in range(3)])
    _,inv,count=np.unique(np.sort(weld[edges]),axis=0,return_inverse=True,return_counts=True)
    rim=edges[(count[inv.ravel()]==1)&(rows[edges,2].max(1)<1.5)]
    assert len(rim)>25 and set(weld[rim[:,0]])==set(weld[rim[:,1]])
    ids,ix=np.unique(rim,return_inverse=True)
    rings=[rows]
    faces=[tri]
    last=rim
    shell=rows[ids]
    direction=shell[:,:2]-[0,.015]
    direction/=np.linalg.norm(direction,axis=1)[:,None]
    for t in np.linspace(.1,1,10):
        ring=shell.copy()
        dest=direction*[.041+.016*t*t,.042+.014*t*t]+[0,.008]
        ring[:,:2]+=t*(dest-shell[:,:2])
        ring[:,6:]=shell[:,6:]*(1-.77*t)+np.array([.5,.649])*.77*t
        ring[:,2]+=t*(1.324-shell[:,2])
        ring[:,3:6]+=min(t*3,1)*(np.column_stack((direction,t*t*np.ones(len(ids))*.19))-shell[:,3:6])
        new=ix.reshape(-1,2)+sum(map(len,rings))
        a,b=last.T
        c,d=new.T
        faces.extend([np.column_stack((b,a,c)),np.column_stack((b,c,d))])
        last=new
        rings.append(ring)
    return np.vstack(rings),np.vstack(faces)

meshes=[]
maps=[]
for key,part,image in [('head',1,'Tifa_Head_2D.jpg'),('Eyeballs',7,'Original Eye_C.png'),
                       ('Mouth',2,'Common_Mouth_Player_C.png'),('Eyebrow',0,'Eyebrow.png'),
                       ('eyelashes.2',8,'Tifa_Eyelashes_D.png')]:
    rows,tri=data[key],data[key+'T']
    if part==1:rows,tri=collar(rows,tri)
    # Eye centres, incisor seam in mm. Depth includes the offset to the city hairline.
    profile=('',(31,1573,106,1512),1.045,{},[])
    xyz,n,fields,w,shape=base['face'](rows[:,:3],rows[:,3:6],tri,part,profile,1,rig)
    shape[1]-=.012*profile[2]
    if part==1:
        # Undo the stock shoulder tuck only on this inserted neck. The
        # wider lower rings must extend under both layers of the collar.
        lower=slice(len(data['head']),None)
        flare=base['ease']((1.438-xyz[lower,2])/.113)
        xyz[lower,0]=rows[lower,0]*(profile[2]+.14*flare)
        xyz[lower,1]=rows[lower,1]*(profile[2]-.13*flare)-.008
    m=base['emit'](np.column_stack((xyz,n,rows[:,6:],fields,w)),tri,part,model=54,shape=shape,
                   donor='local-study',texId=len(maps),sourceMesh=key)
    ids=np.unique(tri)
    if part==1:
        m['detail']=0
        m['muscles']=base['expression_fields'](xyz[ids],fields[ids],shape)
        for offset in sorted(np.arange(-8,10,.5)*.001,key=abs):
            try:
                rims=base['eye_rim'](xyz,tri,[*shape[:2],shape[2]+offset,shape[3]])
                for rim in rims:rim[:,1:]+=offset*1000
                break
            except ValueError:pass
        else:raise ValueError('Unable to trace eyelids')
    if part in (1,8):
        lids=base['eyelid_offsets'](xyz[ids],shape,rims,part==8)
        if part==1:
            # The model's eyebrows sit close to the crease. Anchor the
            # skin above the lid so a blink cannot pull down the brows.
            weight=base['ease']((1.554-xyz[ids,2])/.006)
            lids=np.rint(lids*weight[:,None]).astype('i1')
        m['lids']=base['pack'](lids)
    maps.append(bitmap(image))
    meshes.append(m)
print(json.dumps(dict(meshes=meshes,maps=maps,normals=[bitmap('Tifa_Head_normal_map.png')])))
