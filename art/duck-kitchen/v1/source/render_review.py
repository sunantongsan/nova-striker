import bpy,math,pathlib,sys
from mathutils import Vector, Matrix
P=pathlib.Path(sys.argv[sys.argv.index('--')+1])
import json
M=json.loads((P/'manifest.json').read_text())['assets']
S=bpy.context.scene
for lc in bpy.context.view_layer.layer_collection.children:lc.hide_viewport=False
def emission(name,rgba):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;n.clear();o=n.new('ShaderNodeOutputMaterial');e=n.new('ShaderNodeEmission');e.inputs[0].default_value=rgba;e.inputs[1].default_value=1;m.node_tree.links.new(e.outputs[0],o.inputs[0]);return m
txt=emission('Text',(0.018,.067,.095,1));back=emission('Paper',(.91,.96,.975,1))
camdata=bpy.data.cameras.new('Review Camera');cam=bpy.data.objects.new('Review Camera',camdata);S.collection.objects.link(cam);S.camera=cam;camdata.type='ORTHO'
q=(-Vector((4,-6,8))).to_track_quat('-Z','Y');cam.rotation_euler=q.to_euler();u=q@Vector((1,0,0));v=q@Vector((0,1,0));n=q@Vector((0,0,1));cam.location=n*35;camdata.ortho_scale=16.2
bpy.ops.mesh.primitive_plane_add(size=100,location=-n*8,rotation=q.to_euler());bpy.context.object.data.materials.append(back)
def label(body,x,y,size=.16):
    d=bpy.data.curves.new('Label','FONT');d.body=body;d.align_x='CENTER';d.size=size;d.materials.append(txt)
    o=bpy.data.objects.new('Label',d);S.collection.objects.link(o);o.location=u*x+v*y+n*6;o.rotation_euler=q.to_euler()
def centerroot(root,mesh,x,y,scale):
    root.scale=(scale,)*3;root.location=(0,0,0);bpy.context.view_layer.update()
    coords=[mesh.matrix_world@Vector(p) for p in mesh.bound_box];xs=[p.dot(u) for p in coords];ys=[p.dot(v) for p in coords]
    root.location=u*(x-(min(xs)+max(xs))/2)+v*(y-(min(ys)+max(ys))/2);bpy.context.view_layer.update()
label('DUCK CLANS  |  KITCHEN WORKSHOP',0,7.25,.33);label('32 modular props  /  3 scale references  /  art prototype',0,6.88,.19)
for i,a in enumerate(M):
    c=bpy.data.collections[a['id']];root=next(o for o in c.objects if o.type=='EMPTY' and o.parent is None);mesh=next(o for o in c.objects if o.type=='MESH')
    if i<32:
        r,col=divmod(i,6);x=(col-2.5)*2.08;y=5.94-r*1.75
        centerroot(root,mesh,x,y,1.0/max(a['dimensions_grid']));label(f"{i+1:02}  {a['label']}",x,y-.76,.145)
    else:
        x={32:-3.7,33:0,34:3.7}[i];y=-5.45;centerroot(root,mesh,x,y,.62);label(a['label'],x,-7.02,.17)
label('Scale references match the game grid. Catalog props are enlarged for readability.',0,-7.48,.16)
w=bpy.data.worlds.new('Review world');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.7,.8,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.65;S.world=w
def area(name,loc,e,size,color,target=(0,0,0)):
    d=bpy.data.lights.new(name,'AREA');d.energy=e;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);S.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(1,-8,13),1450,10,(1,.94,.84));area('Fill',(9,3,8),950,10,(.75,.88,1));area('Rim',(-7,3,10),950,9,(1,.96,.9))
S.render.engine='CYCLES';S.cycles.samples=48;S.cycles.use_denoising=False;S.cycles.max_bounces=4;S.render.threads_mode='FIXED';S.render.threads=8;S.view_settings.view_transform='Standard';S.view_settings.exposure=-.15
S.render.resolution_x=1600;S.render.resolution_y=1920;S.render.resolution_percentage=100;S.render.image_settings.file_format='PNG';S.render.filepath=str(P/'Duck-Clans-Kitchen-Preview.png');bpy.ops.render.render(write_still=True)
