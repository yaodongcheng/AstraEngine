"""Build 8-D material codebooks. Inputs stay in the read-only project.
Only the generated local study receives indices and dictionary bytes."""
import cv2,numpy as np,sys,json,hashlib
from pathlib import Path
src=Path(__file__).resolve().parents[3]/'AstraProjects/Taikou3d/labs/front/sources'
out=Path(sys.argv[1])
cert={}
for name in ['brown_mud_03','forest_ground_04']:
    files=[src/(name+'_'+k+'_1k.jpg') for k in ('diff','nor_gl','arm','disp')]
    for f in files:cert[str(f)]=hashlib.sha256(f.read_bytes()).hexdigest()
    color,norm,arm,h=[cv2.imread(str(f))[:,:,::-1] for f in files]
    samples=np.dstack([color,arm[:,:,0],norm[:,:,:2],h[:,:,0],arm[:,:,1]])
    assert samples.shape==(1024,1024,8)
    # Median-cut in a weighted space. Learn from the whole field.
    weights=np.array([.8,.8,.8,.55,.93,.93,1.3,.65],np.float32)
    train=samples.reshape(-1,8)[::13].astype(np.float32)
    def split(a,d):
        if d==0:return [a.mean(axis=0)]
        axis=(a.var(axis=0)*weights**2).argmax()
        k=len(a)//2
        q=np.argpartition(a[:,axis],k)
        return split(a[q[:k]],d-1)+split(a[q[k:]],d-1)
    palette=np.rint(split(train,8)).astype(np.uint8)
    # Four representative areas at native texel spacing.
    side=124
    def stats(x):return np.r_[x.mean(axis=(0,1)),x.std(axis=(0,1))]
    centre=stats(samples)
    chunks=[]
    for u,v in [(0,0),(512,0),(0,512),(512,512)]:
        candidates=[samples[i:i+side,j:j+side] for i in range(u,u+408,68) for j in range(v,v+408,68)]
        chunks.append(min(candidates,key=lambda x:np.linalg.norm(stats(x)-centre)))
    block=np.stack(chunks).reshape(-1,8).astype(np.float32)
    _,indices=cv2.batchDistance(block*weights,palette*weights,cv2.CV_32F,normType=cv2.NORM_L2SQR,K=1)
    codes=indices.astype(np.uint8).ravel()
    # Restore the distribution lost when quantizing to centroids. Compensate
    # for the variance lost in overlapping windows, without extra code bits.
    # Undo the global tilt before normal flips in the decoder.
    decoded=palette[codes].astype(np.float32)
    target=centre[:8].copy()
    target[4:6]=127.5
    gain=np.clip(1.066*centre[8:]/np.maximum(decoded.std(axis=0),1),1,1.92)
    palette=np.clip(np.rint((palette-decoded.mean(axis=0))*gain+target),0,255).astype(np.uint8)
    print('source / palette sigma',centre[8:].round(2),palette[codes].std(axis=0).round(2))
    with (out/(name+'.bin')).open('xb') as f:f.write(palette.tobytes()+codes.tobytes())
    print(name,len(codes),np.mean(abs(block-palette[codes]),axis=0))
with (out/'inputs.json').open('x') as f:json.dump(cert,f,indent=2)
