import bpy,sys,numpy as np
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
variant,src,dest=args[0],Path(args[1]),Path(args[2])
dest.mkdir(parents=True,exist_ok=True)
source=src.read_text().split('# ---------- export GLB')[0]
# Remove only held original weapons; retain their bones for the original poses.
# Custom strips with weapon or pouch weight: sling band and bomber fuse.
source=source.replace('# ---------- armature ----------','''
discard={'weapon','pouch','egg','spray','zap'}
for o,b in parts[:]:
    if b in discard:
        parts.remove((o,b));bpy.data.objects.remove(o,do_unlink=True)
for o,wf in CUSTOM[:]:
    if set(wf(o.matrix_world @ o.data.vertices[0].co)) & discard:
        CUSTOM.remove((o,wf));bpy.data.objects.remove(o,do_unlink=True)
# ---------- armature ----------
''')
exec(compile(source,str(src),'exec'))
# Original rig local coordinates keep parts compatible with existing maker art.
# Apply unique root and scale transform to body and gear socket consistently.
arm.animation_data.action=bpy.data.actions['Idle']
scn.frame_set(1)
dg=bpy.context.evaluated_depsgraph_get()
def array(group,attr,width,dtype=np.float32):
    a=np.empty((len(group),width),dtype=dtype);group.foreach_get(attr,a.ravel());return a
import json,math
seq=[];anchors=[]
sockets=[('wing.L',(.369,-.135,.454)),('head',(0,-.074,1.018)),('body',(0,.02,.402)),('body',(0,.362,.488)),('root',(0,0,0))]
def socket_pos(name,xyz):
    b=arm.pose.bones[name];co=Vector(xyz)
    # original egret bones are elevated compared to the ordinary duck
    if name in ('head','body','wing.L'):co+=Vector(BOFF.get(name,(0,0,0)))
    return list(arm.matrix_world @ (b.matrix @ b.bone.matrix_local.inverted() @ co))

for action,count in [('Idle',4),('Walk',8),('Attack',4),('Death',5)]:
    a=bpy.data.actions[action];arm.animation_data.action=a
    start,end=a.frame_range
    times=[round(start+(end-start)*i/(count-(action=='Death'))) for i in range(count)]
    if action=='Attack':times=[round(max(start,min(end,f))) for f in (1,9,14,17)]
    for t in times:
        scn.frame_set(t)
        anchors.append([socket_pos(n,p) for n,p in sockets])
        ob=duck.evaluated_get(dg);mesh=ob.data
        pos=array(mesh.vertices,'co',3);nor=array(mesh.vertices,'normal',3)
        # arm world matrices account for inverted hanging bodies and original scale.
        matrix=np.array(ob.matrix_world);pos=pos@matrix[:3,:3].T+matrix[:3,3];nor=nor@matrix[:3,:3].T
        nor=nor/np.maximum(np.linalg.norm(nor,axis=1,keepdims=True),1e-8)
        if not seq:
            mesh.calc_loop_triangles()
            faces=array(mesh.loop_triangles,'vertices',3,np.int32);ids=array(mesh.loop_triangles,'material_index',1,np.int32)
            palette=[]
            for m in mesh.materials:
                c=list(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3])
                if variant=='bomber' and m.name.startswith(('Feather','Beak')):c=[v*.12+.02 for v in c]
                palette.append([0,*c])
            with open(dest/'topo','wb') as f:
                np.array([len(pos),len(faces),len(palette)],np.int32).tofile(f)
                np.hstack((faces,ids)).tofile(f);np.array(palette,np.float32).tofile(f)
        np.hstack((pos,nor)).astype(np.float32).tofile(dest/('pose%d'%len(seq)))
        seq.append(t)
(dest/'anchors.json').write_text(json.dumps(anchors));print('DONE',variant,len(seq),flush=True)
