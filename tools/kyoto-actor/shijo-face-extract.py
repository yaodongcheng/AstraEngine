"""Blender background export. Only the five named facial surfaces leave Blender."""
import bpy,sys
from pathlib import Path
root=Path(sys.argv[-2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(root/'Tifa.fbx'),use_anim=False,use_image_search=False)

import numpy as np
out={}
for key in ['head','Eyeballs','Mouth','Eyebrow','eyelashes.2']:
 o=bpy.data.objects[key]
 me=o.data
 me.calc_loop_triangles()
 mat=o.matrix_world
 normal=mat.to_3x3().inverted().transposed()
 co=np.array([mat@v.co for v in me.vertices])*[-1,-1,1]
 v=np.array([l.vertex_index for l in me.loops])
 uv=np.array([q.uv[:] for q in me.uv_layers.active.data])
 uv[:,1]=1-uv[:,1]
 n=np.array([(normal@q.vector).normalized() for q in me.corner_normals])*[-1,-1,1]
 _,ids,inv=np.unique(np.round(np.column_stack((v,uv,n)),6),axis=0,return_index=True,return_inverse=True)
 tri=inv.ravel()[np.array([t.loops[:] for t in me.loop_triangles])]
 out[key]=np.column_stack((co[v[ids]],n[ids],uv[ids]))
 out[key+'T']=tri
 print("RESULT",key,len(ids),me.uv_layers.active.name,uv.min(0),uv.max(0))
np.savez_compressed(Path(sys.argv[-1]),**out)
