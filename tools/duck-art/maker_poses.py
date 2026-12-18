"""blender -b maker.blend -P maker_poses.py -- output_dir"""
import bpy,numpy as np,sys,re
from pathlib import Path
out=Path(sys.argv[-1])
arm=bpy.data.objects['DuckRig']
duck=bpy.data.objects['Duck']
scn=bpy.context.scene
dg=bpy.context.evaluated_depsgraph_get()
def array(group,attr,width,dtype=np.float32):
    a=np.empty((len(group),width),dtype=dtype)
    group.foreach_get(attr,a.ravel())
    return a
seq=[]
for action,count in [('Idle',4),('Walk',8),('Attack',4),('Death',5)]:
    a=bpy.data.actions[action]
    arm.animation_data.action=a
    start,end=a.frame_range
    times=[round(start+(end-start)*i/(count-(action=='Death'))) for i in range(count)]
    if action=='Attack':times=[1,9,14,17]
    for t in times:
        scn.frame_set(t)
        ob=duck.evaluated_get(dg)
        mesh=ob.data
        pos=array(mesh.vertices,'co',3)
        nor=array(mesh.vertices,'normal',3)
        if not seq:
            mesh.calc_loop_triangles()
            faces=array(mesh.loop_triangles,'vertices',3,np.int32)
            ids=array(mesh.loop_triangles,'material_index',1,np.int32)
            palette=[]
            for m in mesh.materials:
                found=re.match(r'part(\d+)_',m.name)
                c=m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]
                palette.append([int(found[1]) if found else 0,*c])
            with open(out/'topo','wb') as f:
                np.array([len(pos),len(faces),len(palette)],np.int32).tofile(f)
                np.hstack((faces,ids)).tofile(f)
                np.array(palette,np.float32).tofile(f)
        seq.append(t)
        np.hstack((pos,nor)).tofile(out/('pose%d'% (len(seq)-1)))
        print(action,t,pos.min(0).round(2),pos.max(0).round(2))
