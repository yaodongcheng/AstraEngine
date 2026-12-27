"""Motion diagnostics for tracked points, independent of an asset or a particular camera."""
import cv2
import numpy as np

def tracked_regions(images, tracks):
    """Each [frame, point, 2] track contains pixel coordinates of the same surface points.
    Callers are responsible for correspondence and visibility. No pass/fail thresholds.
    """
    if len(images)<2 or not tracks:
        raise ValueError('Need consecutive frames and named regions')
    h,w=images[0].shape
    if any(image.shape!=(h,w) or image.dtype!=np.uint8 for image in images):
        raise ValueError('Expected identically sized grayscale frames')
    result={}
    for name,points in tracks.items():
        xy=np.asarray(points,dtype=np.float32)
        if xy.ndim!=3 or xy.shape[0]!=len(images) or not xy.shape[1] or xy.shape[2]!=2:
            raise ValueError('Bad track '+name)
        keep=np.all((xy>=0)&(xy<[w-1,h-1]),axis=(0,2))
        if not keep.any():
            raise ValueError('No common visible points in '+name)
        # OpenCV requires both destination dimensions to be strictly below SHRT_MAX.
        def samples(im,path):
            grid=path[keep,None,:]
            return np.concatenate([cv2.remap(im,grid[i:i+32766],None,cv2.INTER_LINEAR).ravel()
                                   for i in range(0,len(grid),32766)])
        v=np.stack([samples(im,path)for im,path in zip(images,xy)]).astype(float)
        d=np.abs(np.diff(v,axis=0))
        result[name]=dict(coverage=float(keep.mean()),mean=float(v.mean()),
                          delta=float(d.mean()),p95=float(np.percentile(d,95)),
                          temporal_std=float(v.std(axis=0).mean()))
    return result
