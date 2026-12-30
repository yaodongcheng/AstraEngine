"""Blender --background --factory-startup --disable-autoexec. Metadata only."""
import bpy
import json, sys
from pathlib import Path
from collections import Counter


def describe(source):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if source.suffix.lower() == ".blend":
        with bpy.data.libraries.load(str(source), link=False) as (src, dest):
            dest.objects = src.objects
    elif source.suffix.lower() == ".fbx":
        bpy.ops.wm.fbx_import(filepath=str(source), use_anim=False)
    else:
        raise ValueError(source.suffix)
    meshes = []
    for m in bpy.data.meshes:
        faces = Counter()
        for p in m.polygons:
            mat = m.materials[p.material_index] if p.material_index < len(m.materials) else None
            faces[mat.name if mat else "-"] += len(p.vertices)-2
        keys = m.shape_keys
        meshes.append(dict(name=m.name, vertices=len(m.vertices), triangles=sum(faces.values()),
                           parts=dict(faces), shapes=len(keys.key_blocks)-1 if keys else 0))
    return dict(source=source.name, bytes=source.stat().st_size, meshes=meshes,
                bones=[len(r.bones) for r in bpy.data.armatures],
                maps={m.name:[n.image.name for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image]
                      for m in bpy.data.materials if m.node_tree},
                images={i.name:list(i.size) for i in bpy.data.images})


target, *inputs = sys.argv[sys.argv.index('--')+1:]
rows = [describe(Path(v)) for v in inputs]
with open(target, 'x', encoding='utf8') as out:
    json.dump(rows, out, ensure_ascii=False, indent=2)
