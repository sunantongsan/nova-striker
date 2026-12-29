import sys,os
from pathlib import Path
import numpy as np
args=sys.argv[sys.argv.index('--')+1:]
src=Path(args[0]);dest=Path(args[1]);sys.path.insert(0,str(src.parent))
sys.argv=[str(src),str(dest)]
body=src.read_text().split('def shoot():')[0]
body=body.replace("attach(crackers,grip);","").replace(";attach(crackers,dropn)","")
body=body.replace('stage()\nspin','spin').replace('stage()\nTOP','TOP')
# Use exact original procedural mesh, not the older pre-redesign balloon.
globals()['__file__']=str(src)
exec(compile(body,str(src),'exec'))
dest.mkdir(exist_ok=True,parents=True)
meshes=[o for o in bpy.context.scene.objects if o.type in ('MESH','CURVE')]
def arr(group,attr,width,dtype=np.float32):
    a=np.empty((len(group),width),dtype=dtype);group.foreach_get(attr,a.ravel());return a
def col(m):
    name=m.name.split('.')[0]
    if len(name)==6:
        try:
            h=[int(name[i:i+2],16)/255 for i in (0,2,4)]
            return [((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in h]
        except ValueError: pass
    return list(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3])
import json
anchors=[]
for i in range(21):
    pose(i);bpy.context.view_layer.update();anchors.append([list(o.matrix_world.translation) for o in (grip,neck,duck,tail,root)]);dg=bpy.context.evaluated_depsgraph_get()
    vs=[];fs=[];colors=[];total=0
    for ob in meshes:
        eo=ob.evaluated_get(dg);me=eo.to_mesh();matrix=np.array(eo.matrix_world)
        p=arr(me.vertices,'co',3)@matrix[:3,:3].T+matrix[:3,3]
        n=arr(me.vertices,'normal',3)@np.linalg.pinv(matrix[:3,:3]);n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-8)
        vs.append(np.hstack((p,n)))
        if i==0:
            me.calc_loop_triangles();tri=arr(me.loop_triangles,'vertices',3,np.int32)+total;ids=arr(me.loop_triangles,'material_index',1,np.int32)+len(colors)
            fs.append(np.hstack((tri,ids)));colors += [[0,*col(m)] for m in me.materials]
        total+=len(p);eo.to_mesh_clear()
    if i==0:
        tri=np.vstack(fs)
        with open(dest/'topo','wb') as f:
            np.array([total,len(tri),len(colors)],np.int32).tofile(f);tri.tofile(f);np.array(colors,np.float32).tofile(f)
        vertices=total
    assert total==vertices
    np.vstack(vs).astype(np.float32).tofile(dest/('pose%d'%i))
    print('bag',i,total,flush=True)

(dest/'anchors.json').write_text(json.dumps(anchors))
