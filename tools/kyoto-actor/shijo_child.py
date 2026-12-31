"""Fit the two uploaded child skins to the city's bone order in bind space."""
import numpy as np

UNIT=1.46
FORWARD=.103-.057*UNIT
EXTEND=.042

def smooth(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)

def neck_weights(z,w,rig):
    # Blend both sides of the head seam using exactly the same field.
    top=smooth((z-1.38)/.056)
    base=smooth((1.366-z)/.061)
    w[:,rig.index('head')]=top
    w[:,rig.index('neck_01')]=1-top-base
    w[:,rig.index('spine_03')]=base

def arm_map(p):
    x,y,z=p.T
    side=np.sign(x)
    dx,dz=abs(x)-.083,z-.900
    t=(dx-dz)*.70710678
    # Rotate the source A-pose into the two directions of the shared bind.
    # The wrist and fingers keep the shorter source forearm as their origin.
    angle=.50+.277*smooth((t-.115)/.105)
    sn,cs=np.sin(angle),np.cos(angle)
    u=.098+cs*dx+sn*dz+(.50-angle)*(-.155)
    h=.900-sn*dx+cs*dz
    return np.column_stack((side*u,y+.018+.041*np.clip((t-.164)/.161,0,1),h))*UNIT,angle

def profile(src):
    # Rest centres measured directly from both source inverse bind palettes.
    joints={}
    for skin in src.g['skins']:
        inv=src.attr(skin['inverseBindMatrices']).reshape(-1,4,4)
        for j,mat in zip(skin['joints'],inv):
            tag=int(src.g['nodes'][j]['name'].split('_')[-1])
            joints[tag]=np.linalg.inv(mat.astype(float))[3,[0,2,1]]*[-.01,.01,.01]
    def body(i):
        return joints[i]*UNIT+[0,FORWARD,0]
    dest={'pelvis':body(2),'spine_01':body(9),'spine_02':body(10),
          'spine_03':(body(10)+body(11))*.5,'neck_01':body(11),
          'head':body(12)+[0,0,EXTEND]}
    for e,side in enumerate(('_l','_r')):
        for tag,i in [('clavicle',13),('thigh',3),('calf',5),('foot',7),('ball',23)]:
            dest[tag+side]=body(i+e)
        for tag,i in [('upperarm',15),('lowerarm',17),('hand',19)]:
            dest[tag+side]=arm_map(joints[i+e][None,:])[0][0]
        for chain,ids in [('thumb',[100,108,118]),('index',[102,110,120]),
                          ('middle',[104,112,122]),('ring',[114,124,128]),('pinky',[116,126,130])]:
            for order,i in enumerate(ids,1):
                dest[f'{chain}_0{order}{side}']=arm_map(joints[i+e][None,:])[0][0]
        for a,b in [('upperarm','lowerarm'),('lowerarm','hand'),('thigh','calf'),('calf','foot')]:
            dest[a+'_twist_01'+side]=(dest[a+side]+dest[b+side])*.5
    return {k:v.round(6).tolist() for k,v in dest.items()}

def fingers(src,rig,weights):
    # Preserve the authored finger influences before reducing helper bones.
    node,=[n for n in src.g['nodes'] if n.get('mesh')==1]
    skin=src.g['skins'][node['skin']]
    pr,=src.g['meshes'][1]['primitives']
    ids=np.unique(src.attr(pr['indices']))
    at=pr['attributes']
    palette=np.zeros((len(skin['joints']),len(rig)))
    for i,j in enumerate(skin['joints']):
        number=int(src.g['nodes'][j]['name'].split('_')[-1])
        parity=(number+int(number<100))%2
        side='_l' if parity==0 else '_r'
        key=number-parity
        name={15:'upperarm',17:'lowerarm',166:'lowerarm',168:'lowerarm',19:'hand',106:'hand'}.get(key)
        for chain,seq in [('thumb',[100,108,118]),('index',[102,110,120]),
                          ('middle',[104,112,122]),('ring',[114,124,128]),('pinky',[116,126,130])]:
            if key in seq:name=f'{chain}_0{seq.index(key)+1}'
        if name:palette[i,rig.index(name+side)]=1
    for attr in at:
        if attr.startswith('JOINTS_'):
            w=src.attr(at[attr.replace('JOINTS_','WEIGHTS_')])[ids]
            idx=src.attr(at[attr])[ids]
            weights+=np.einsum('ij,ijk->ik',w,palette[np.where(w>0,idx,0)])

def child_mesh(src,p,n,kind,k,rig):
    x,y,z=p.T
    skin=k==1
    jacket=(kind==4 and k==3) or (kind==5 and k==5)
    sleeve=(kind==4 and k==5) or (kind==5 and k in (3,4))
    xyz=p*UNIT+[0,FORWARD,0]
    normal=n.copy()
    w=np.zeros((len(p),len(rig)))
    arm=np.zeros(len(p))
    if skin or sleeve or jacket:
        # Keep both sides of the sewn shoulder join in the same frame.
        arm=smooth((abs(x)-.079)/.076)
        if jacket:arm*=smooth((z-.756)/.093)
        if skin:arm=(abs(x)>.18).astype(float)
        alt,angle=arm_map(p)
        if not skin:
            alt[:,0]=np.sign(x)*np.maximum(.143,abs(alt[:,0]))
        xyz+=(alt-xyz)*arm[:,None]
        sn,cs=np.sign(x)*np.sin(angle),np.cos(angle)
        normal[:,0]+=arm*((cs-1)*n[:,0]+sn*n[:,2])
        normal[:,2]+=arm*((cs-1)*n[:,2]-sn*n[:,0])
    if skin:
        # The original throat, forearms, fingers and shins are all on mesh 1.
        neck=z>.81
        # The neck patch includes the outer trapezius. Extend the throat
        # only, leaving the wide shoulder rim buried under either collar.
        rim=smooth((abs(x)-.029)/.026)*neck
        xyz[:,2]+=EXTEND*smooth((z-.912)/.036)*(1-rim)
        xyz[:,2]-=.034*rim
        xyz[:,0]*=1-.295*rim
        xyz[:,0]*=1+.155*smooth((.924-z)/.018)*neck
        xyz[:,1]-=.011*neck*smooth((.944-z)/.041)
        # Tuck the last shin ring inside the sock through ankle rotation.
        ankle=smooth((.172-z)/.075)
        xyz[:,2]-=ankle*.037
        xyz[:,0]+=(np.sign(x)*.078-xyz[:,0])*.28*ankle
        w0=np.zeros_like(w)
        neck_weights(xyz[:,2],w0,rig)
        w[neck]=w0[neck]
        f=np.zeros_like(w)
        fingers(src,rig,f)
        w[arm==1]=f[arm==1]
    else:
        # Clothing follows the chest. A raised collar must not rotate with the chin.
        chest=smooth((z-.655)/.205)
        torso=(1-arm)*smooth((z-.54)/.098)
        w[:,rig.index('pelvis')]=torso*(1-chest)**2
        w[:,rig.index('spine_01')]=torso*2*chest*(1-chest)
        w[:,rig.index('spine_03')]=torso*chest**2
    for sign,side in [(-1,'_l'),(1,'_r')]:
        if not skin:
            lower=smooth(((abs(x)-z+.817)*.707-.117)/.096)
            r=arm*(sign*x>0)
            w[:,rig.index('upperarm'+side)]=r*(1-lower)
            w[:,rig.index('lowerarm'+side)]=r*lower
        leg=(1-arm)*(1-smooth((z-.54)/.098))*smooth((.035+sign*x)/.07)
        bend=smooth((.419-z)/.143)
        w[:,rig.index('thigh'+side)]=leg*(1-bend)
        w[:,rig.index('calf'+side)]=leg*bend
        if skin:
            w[:,rig.index('calf'+side)]*=1-ankle
            w[:,rig.index('foot'+side)]=leg*ankle
    return xyz,normal,np.zeros((len(p),4)),w,arm
