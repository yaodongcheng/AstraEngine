"""Compile non-historical heads and independent wardrobe pieces from general-1.1.0."""
import json, sys, struct, runpy
from pathlib import Path
import numpy as np
base = runpy.run_path(str(Path(__file__).with_name('shijo-import.py')))
Source, face, emit, digest, encode, ease = (base[k] for k in ('Source','face','emit','digest','encode','ease'))

# Head, eyes, teeth, lashes and hair in the older GLBs. Keep each hairline
# with its fitted scalp. The soldier contributes only an unnamed civilian face.
older = {
 'J2-a11_0012': ((34,1707,77,1629), {3:1,4:7,5:0,0:6}),
 'J2-a01_0969': ((35,1709,84,1632), {7:1,8:7,21:6,22:0,23:0}),
 'J2-a11_0044': ((36,1717,116,1636), {4:1,5:2,7:0,12:7,14:8}),
 'J2-a11_0046': ((34,1720,100,1642), {0:1,1:2,3:6,7:7,9:0,10:8}),
 'J2-a11_0034': ((33,1706,96,1626), {8:1,9:2,10:7,11:0,12:8})}
# Mesh group, UI name and compatible body. Separate headgear, not face ids.
styles = {
 'npc301_00':('月代髻','外褂','长袴','草履'),
 'npc300_00':('束发','劳作褂','绑腿短袴','草鞋'),
 'npc304_60':('旅笠','旅衣','行脚裤',None),
 'npc311_00':('乌帽',None,None,'足袋靴'),
 'npc151_00':('高髻',None,None,None),
 'npc155_00':('低髻',None,None,None),
 'npc153_00':('武家髻','羽织','束腰袴',None),
 'npc301_10':('布头巾','交领衫','长裙','编绳鞋'),
 'npc300_12':(None,'劳作衫','围布裤',None),
 'npc156_00':(None,None,'围裙','木屐'),
 'npc132_00':(None,'围巾小袖',None,None),
 'npc154_00':('束巾',None,None,None),
 'npc179_00':('发带',None,None,None),
 'npc150_00':('童髻',None,None,'童草履'),
 'npc196_00':('发绳',None,None,None),
 'npc211_00':('双髻',None,None,None),
 'npc214_00':('童发',None,None,None)}
groups = {'Hair_Hat':0,'Cloth_Top':1,'Cloth_Bot':2,'Legging':2,'Shoe':3}

class Model(Source):
    def __init__(self,root,record):
        self.id=record['id']
        self.path=record['models'][0]['entries'][0]
        data=(root/self.path).read_bytes()
        self.sha=digest(data)
        assert self.sha==next(e['sha256'] for e in record['models'][0]['files'] if e['path']==self.path)
        assert data[:4]==b'glTF'
        end=20+struct.unpack_from('<I',data,12)[0]
        self.g=json.loads(data[20:end])
        self.buf=data[end+8:]
        self.prims={}
        for i,m in enumerate(self.g['meshes']):
            for j,pr in enumerate(m['primitives']):
                mat=self.g['materials'][pr['material']]
                self.prims[i,j]=(m.get('name','').split('__')[-1].removeprefix('NPC_'+self.id+'_').split('.')[0],mat.get('name',''),pr,mat)
        self.group='M'
        if self.id.startswith('npc'):
            # npc301_11 uses the raw mesh stem instead of the slot label.
            self.prims={k:('Head' if tag=='NPC301_11_ch210_01_00' else tag,m,pr,mat)
                        for k,(tag,m,pr,mat) in self.prims.items()}
            name,=[m for tag,m,_,_ in self.prims.values() if tag=='Head' and 'skin' in m]
            self.group={'ch200':'M','ch210':'F','ch220':'C'}[name[:5]]
    def readpart(self,key):
        tag,name,pr,mat=self.prims[key]
        ids,ix=np.unique(self.attr(pr['indices']).ravel(),return_inverse=True)
        p,n,uv=(self.attr(pr['attributes'][a])[ids].astype(float) for a in ('POSITION','NORMAL','TEXCOORD_0'))
        return p[:,[0,2,1]]*[-1,1,1],n[:,[0,2,1]]*[-1,1,1],uv,ix.reshape(-1,3)
    def image(self,t):
        tex=self.g['textures'][t['index']]
        return self.g['images'][tex['source'] if 'source' in tex else tex['extensions']['EXT_texture_webp']['source']]
    def texture(self,t):
        im=self.image(t)
        return im['mimeType'],self.view(im['bufferView'])

def identity(model):
    if model.id in older:
        land,mapping=older[model.id]
        return land,.925,{(i,0):p for i,p in mapping.items()}
    parts={}
    for key,(tag,name,_,_) in model.prims.items():
        if tag!='Head':continue
        for token,part in [('skin',1),('teeth',2),('eyeball',7),('eyelash',8),('eyebrow',0),('beard',0),('hige',0)]:
            if token in name.lower():parts[key]=part;break
    if 7 not in parts.values():return None
    eyes=model.readpart(next(k for k,v in parts.items() if v==7))[0]
    eyes[:,0]=abs(eyes[:,0])
    x,y,z=(eyes.min(0)+eyes.max(0))*500
    lip,scale={'M':(1500,.993),'F':(1362,1.045),'C':(1078,1.26)}[model.group]
    return (x,z,y,lip),scale,parts

def item(model,key,slot,rig):
    tag,name,_,_=model.prims[key]
    p,n,uv,tri=model.readpart(key)
    group=model.group
    x,y,z=p.T
    sign=np.sign(x)
    w=np.zeros((len(x),len(rig)))
    def add(bone,v):w[:,rig.index(bone)]+=v
    part=14 if name.startswith('human_body') else 13
    if slot==0:
        # Fit around the crown rather than the ends of wide hats. Loose
        # lengths behind the neck follow the torso when the head turns.
        scale,eye,depth={'M':(.993,1.577,.080),'F':(1.045,1.428,.058),'C':(1.26,1.143,.052)}[group]
        p=(p-[0,depth,eye])*scale+[0,.103,1.541]
        h=ease((p[:,2]-1.32)/.13)
        add('head',h);add('spine_03',1-h)
        part=0 if 'hair' in name.lower() else 6
    elif slot==3:
        foot,centre,scale,ground={'M':(.103,.211,1.,.024),'F':(.103,.209,1.025,.041),'C':(.076,.119,1.28,.015)}[group]
        x[:]=sign*foot+(x-sign*centre)*scale
        z[:]=(z+ground)*scale
        y[:]=y*scale+.006
        part=15 if part!=14 else part
        for s,lr in [(-1,'_l'),(1,'_r')]:add('foot'+lr,sign==s)
    else:
        # The GLBs stand with the feet apart. Remove the outward rest angle
        # before assigning joints. Keep the hem continuous across the centre.
        female=group=='F'
        factor=1.08 if female else .982
        p*=factor
        z[:]+=ease((.54-z)/.4)*(.036 if female else .019)
        y[:]+=.016
        if slot==2:
            x[:]-=np.clip(x/.11,-1,1)*(.12 if female else .107)*ease((.91-z)/.83)
            arm=np.zeros_like(z)
        else:
            span=abs(x)
            arm=ease((span-.145)/.107)*ease((z-.63)/.28)
            if 'happi' in name.lower() or 'coat' in name.lower():arm*=ease((z-.85)/.35)
            angle=arm*(.64 if female else .675)
            cs,sn=np.cos(angle),np.sin(angle)
            dx=span-.172
            dz=z-1.332
            u=.172+cs*dx+sn*dz
            x[:]=sign*np.where(arm>0,np.maximum(.15+arm*.048,u),span)
            z[:]=1.332-sn*dx+cs*dz
            y[:]+=arm*(.02+.055*ease((span-.32)/.24))
            nx,nz=n[:,0].copy(),n[:,2].copy()
            n[:,0]=cs*nx+sign*sn*nz
            n[:,2]=cs*nz-sign*sn*nx
        low=ease((.91-z)/.17)*(1-arm)
        body=1-arm-low
        chest=ease((z-.91)/.4)
        add('pelvis',body*(1-chest)**2);add('spine_01',body*2*chest*(1-chest));add('spine_03',body*chest**2)
        for s,lr in [(-1,'_l'),(1,'_r')]:
            sleeve=(sign==s)*arm
            elbow=ease((1.145-z)/.174)
            add('upperarm'+lr,sleeve*(1-elbow));add('lowerarm'+lr,sleeve*elbow)
            leg=low*ease((.043+s*x)/.086)
            knee=ease((.574-z)/.22)
            add('thigh'+lr,leg*(1-knee));add('calf'+lr,leg*knee)
    fields=np.zeros((len(p),4))
    if slot==2:fields[:,3]=-1
    return emit(np.column_stack((p,n,uv,fields,w)),tri,part)

def build(root,rig):
    records=json.loads((root/'Metadata/角色表.json').read_bytes())['characters']
    pool=[r for r in records if r['identityGroup']!='历史人物' and not r['person']]
    meshes=[];faces=[];pieces=[];maps={};normals={};seen={};sources={};skips={}
    def texture(model,t,bank):
        mime,data=model.texture(t)
        h=digest(data)
        if h not in bank:bank[h]='data:'+mime+';base64,'+encode(data)
        return list(bank).index(h)
    def attach(m,key):
        mat=model.prims[key][3]
        pbr=mat['pbrMetallicRoughness']
        ref=pbr['baseColorTexture']
        if model.id.startswith('npc'):
            # Some static GLBs interchange packed NRRO and ALBD in the PBR
            # indices. Restrict lookup to this material, never a nearby slot.
            if 'ALB' not in model.image(ref)['name']:
                ref=pbr['metallicRoughnessTexture']
            assert 'ALB' in model.image(ref)['name']
        m.update(sourceMesh=list(key),donor=model.id,albedo=ref['index'],texId=texture(model,ref,maps))
        if 'normalTexture' in mat and m['part'] in (1,6,13,15):
            m['detail']=texture(model,mat['normalTexture'],normals)
        meshes.append(m)
    for record in pool:
        code=record['id']
        if code not in older and code!='J2-a01_1429' and not (record.get('sourceGroup')=='街区路人' and record['identityGroup']=='普通路人'):continue
        model=Model(root,record)
        sources[code]=dict(path=model.path,sha256=model.sha,group=model.group)
        if code=='J2-a01_1429':
            # Soldier's short-brim helmet and hair liner only, never the
            # face, face covering, crest or weapons. Not in automatic dress.
            for k,part in [(24,6),(25,0)]:
                p,n,uv,tri=model.readpart((k,0))
                p=(p-[0,.085,1.708])*.958+[0,.103,1.541]
                w=np.zeros((len(p),len(rig)));w[:,rig.index('head')]=1
                attach(emit(np.column_stack((p,n,uv,np.zeros((len(p),4)),w)),tri,part,wear=[0,code],model=0),(k,0))
            pieces.append(dict(slot=0,code=code,label='短檐盔',group='M',manual=True))
            continue
        for slot,label in enumerate(styles.get(code,())):
            if label is None:continue
            first=len(meshes)
            for key,(tag,name,_,_) in model.prims.items():
                if groups.get(tag)!=slot or name.startswith('human_hand') or 'wakizashi' in name:continue
                if code=='npc179_00' and slot==0 and ('tenugui' in name or 'cloth' in name):continue
                m=item(model,key,slot,rig)
                m.update(wear=[slot,code],model={'M':0,'F':1,'C':4}[model.group])
                attach(m,key)
            assert len(meshes)>first,(code,slot)
            pieces.append(dict(slot=slot,code=code,label=label,group=model.group))
        profile=identity(model)
        if not profile:
            skips[code]='no eyeballs';continue
        land,scale,parts=profile
        skin,=[key for key,v in parts.items() if v==1]
        p=model.readpart(skin)[0]
        fingerprint=digest(np.round(p*100000).astype('<i').tobytes())
        if fingerprint in seen:
            skips[code]=seen[fingerprint];continue
        seen[fingerprint]=code
        modelId=6+len(faces)
        first=len(meshes)
        for key,part in sorted(parts.items(),key=lambda pair:pair[1]!=1):
            p,n,uv,tri=model.readpart(key)
            if part==1 and code not in older:
                uv*=.5 # upper left (neutral) quadrant of the 2 × 2 face atlas
            if code in ('J2-a11_0012','J2-a01_0969') and part==1:
                p[:,2]-=ease((1.626-p[:,2])/.071)*.079
            xyz,n,fields,w,shape=face(p,n,tri,part,('',land,scale,{},[]),0,rig)
            m=emit(np.column_stack((xyz,n,uv,fields,w)),tri,part,model=modelId,shape=shape)
            if part==1:
                m['muscles']=base['expression_fields'](xyz,fields,shape)
                rims=None
                for offset in sorted(np.arange(-8,10,.5)*.001,key=abs):
                    try:
                        rims=base['eye_rim'](xyz,tri,[*shape[:2],shape[2]+offset,shape[3]])
                        for rim in rims:rim[:,1:]+=offset*1000
                        break
                    except ValueError:pass
                traced=rims is not None
                if not traced:
                    # Narrow lids can be closed in the neutral export, so no
                    # continuous aperture can be traced. Fit a tapered seam
                    # centred on the eyeball instead of freezing the blink.
                    u=np.linspace(-1,1,33)
                    gap=(1-u*u)*(3.5 if model.group=='F' else 4.)
                    centre=-2.+u*1.4
                    rim=np.column_stack((u*shape[0]*455,centre-gap*.46,centre+gap*.54))
                    rims=[rim,rim]
            if part in (1,8) and rims is not None:
                m['lids']=base['pack'](base['eyelid_offsets'](xyz,shape,rims,part==8))
            if code in older and part in (0,6):m['wear']=[0,code]
            attach(m,key)
        faces.append(dict(code=code,model=modelId,group=model.group,hash=fingerprint,
                          aperture=traced,fitted=code in older))
    assert len(faces)==48,(len(faces),skips)
    return dict(faces=faces,pieces=pieces,meshes=meshes,maps=list(maps.values()),normals=list(normals.values()),
                sources=sources,skips=skips,candidates=[r['id'] for r in pool])

if __name__=='__main__':
    json.dump(build(Path(sys.argv[1]),json.load(sys.stdin)),sys.stdout,separators=(',',':'))
