import bpy,pathlib,sys,math
from mathutils import Vector,Euler
P=pathlib.Path(sys.argv[sys.argv.index('--')+1]);S=bpy.context.scene
for lc in bpy.context.view_layer.layer_collection.children:
    lc.hide_viewport=lc.name not in {'ref_duck','ref_turret_base','ref_hq','stockpot','frying_pan','kettle'};lc.collection.hide_render=lc.hide_viewport
def root(id):return next(o for o in bpy.data.collections[id].objects if o.type=='EMPTY' and o.parent is None)
def socket(r,name):return next(o for o in r.children if o.name==name or o.name.startswith(name+'.'))
def dup(r,coll):
    o=r.copy();coll.objects.link(o)
    for child in r.children:
        c=child.copy();coll.objects.link(c);c.parent=o
    return o
def mount(r,anchor,world,scale,rot):
    r.scale=(scale,)*3;r.rotation_euler=rot
    a=socket(r,anchor).location
    r.location=Vector(world)-r.rotation_euler.to_matrix()@(a*scale)
def mat(name,rgb):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs[0].default_value=(*rgb,1);return m
d=root('ref_duck');d.location=(-2.65,0,0)
armed=dup(d,bpy.data.collections['ref_duck']);armed.location=(-1.27,0,0)
bpy.context.view_layer.update()
# The pot is inverted. This explicit size preset makes the open rim clear the eyes;
# the parts themselves retain native grid dimensions in the library.
pot=root('stockpot');mount(pot,'mount_origin',(-1.27,-.065,1.12),1.55,(math.pi,0,0))
hand=next(o for o in armed.children if o.name.startswith('mount_hand_right'));bpy.context.view_layer.update()
mount(root('frying_pan'),'mount_origin',hand.matrix_world.translation,1,(1.05,0,-1.8))
t=root('ref_turret_base');t.location=(.8,0,0);bpy.context.view_layer.update()
mount(root('kettle'),'mount_origin',socket(t,'mount_tower').matrix_world.translation,1.50,(0,0,0))
h=root('ref_hq');h.location=(3.65,0,0)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.012));bpy.context.object.data.materials.append(mat('Pastel grass',(.42,.63,.25)))
# Tile markings are just scale indicators, not a game map change.
line=mat('Grid marks',(.27,.46,.16))
for x in range(-4,6):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,0,-.002));o=bpy.context.object;o.scale=(.014,4.7,.006);o.data.materials.append(line)
for y in range(-2,3):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(.5,y,-.002));o=bpy.context.object;o.scale=(9.4,.014,.006);o.data.materials.append(line)
w=bpy.data.worlds.new('Sky');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.72,.85,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7;S.world=w
for name,p,energy,size,c in [('Key',(0,-6,10),1250,8,(1,.93,.82)),('Fill',(8,3,9),1000,9,(.75,.88,1))]:
    l=bpy.data.lights.new(name,'AREA');l.energy=energy;l.size=size;l.color=c;o=bpy.data.objects.new(name,l);S.collection.objects.link(o);o.location=p;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
c=bpy.data.cameras.new('Scale fit camera');o=bpy.data.objects.new('Scale fit camera',c);S.collection.objects.link(o);target=Vector((.55,0,.65));o.location=target+Vector((2,-7,8));o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler();c.type='ORTHO';c.ortho_scale=10.4;S.camera=o
S.render.engine='CYCLES';S.cycles.samples=48;S.cycles.use_denoising=False;S.cycles.max_bounces=4;S.render.threads_mode='FIXED';S.render.threads=8;S.view_settings.view_transform='Standard'
S.render.resolution_x=1500;S.render.resolution_y=780;S.render.resolution_percentage=100;S.render.image_settings.file_format='PNG';S.render.filepath=str(P/'Duck-Clans-Scale-Test.png');bpy.ops.render.render(write_still=True)
