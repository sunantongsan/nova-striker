"""Blender background script. Pass an output directory after -- to bake the monument."""
import bpy, math, sys, json
from math import cos, sin, pi
from mathutils import Vector
from pathlib import Path
from bpy_extras.object_utils import world_to_camera_view

out = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
def group(name):
    g = bpy.data.collections.new(name)
    scene.collection.children.link(g)
    return g
plinth = group('Limestone plinth and meadow')
figure = group('Colonel | bronze sculpture')
regalia = group('Rank ornaments')
ruins = group('Damaged monument')
active = plinth
def finish(o, name, material):
    o.name = name
    for coll in list(o.users_collection): coll.objects.unlink(o)
    active.objects.link(o)
    if material: o.data.materials.append(material)
    return o
def srgb(code):
    vals = [int(code[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in vals)+(1,)
def material(name, light, metal=0, rough=.42, shade=None):
    m=bpy.data.materials.new(name); m.diffuse_color=srgb(light); m.use_nodes=True
    tree=m.node_tree; p=tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=m.diffuse_color
    p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
    if shade:
        noise=tree.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=9
        noise.inputs['Detail'].default_value=3
        ramp=tree.nodes.new('ShaderNodeValToRGB')
        for el,color,pos in zip(ramp.color_ramp.elements,[shade,light],[.26,.72]):
            el.color=srgb(color);el.position=pos
        tree.links.new(noise.outputs['Fac'],ramp.inputs[0]);tree.links.new(ramp.outputs[0],p.inputs['Base Color'])
    return m
bronze=material('Cast honey bronze','C68A4D',.55,.37,'AB7040')
coat=material('Uniform | warm umber bronze','A96539',.48,.42,'8E5434')
brim=material('Dark burnished bronze','68412F',.55,.37)
gilt=material('Antique gold','ECC16A',.59,.32,'D49A4E')
bill=material('Polished golden bill','F0AE47',.52,.34)
eye=material('Smoky bronze glass','382C26',.5,.22)
ivory=material('Light limestone','F1DDB3',.03,.55,'D7C59F')
joints=material('Ochre stone','CAAD83',.04,.61)
teal=material('Petrol teal enamel','266C69',.34,.38,'1B5554')
leaf=material('Meadow green','7DAE50'); darkleaf=material('Garden leaves','539152')
petal=material('Daisy ivory','FFF0CD'); earth=material('Warm earth','B59B70')
def mesh(name, vs, fs, m, smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
    o=bpy.data.objects.new(name,me);active.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=smooth
    return o
def ball(name,loc,scale,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36,ring_count=24,location=loc)
    o=finish(bpy.context.object,name,m);o.scale=scale
    for p in o.data.polygons:p.use_smooth=True
    return o
def box(name,loc,size,m,rounding):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=finish(bpy.context.object,name,m)
    for v in o.data.vertices:
        for i in range(3):v.co[i]*=size[i]
    b=o.modifiers.new('Carved corners','BEVEL');b.width=rounding;b.segments=4
    o.modifiers.new('Planar faces','WEIGHTED_NORMAL')
    return o
def line(name,points,r,m):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=3;cu.resolution_u=10
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
    for b,pt in zip(sp.bezier_points,points):
        b.co=pt;b.handle_left_type=b.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,cu);active.objects.link(o);cu.materials.append(m);return o
def loft(name,rings,m,axis='z',sub=1):
    # Each cross-section supplies its centre and two radii.
    vs=[];fs=[];n=48
    for x,y,z,a,b in rings:
        for j in range(n):
            t=2*pi*j/n;vs.append((x+a*cos(t),y+b*sin(t),z) if axis=='z' else (x+a*cos(t),y,z+b*sin(t)))
    for i in range(len(rings)-1):
        for j in range(n):
            a=i*n+j;b=i*n+(j+1)%n;fs.append((a,b,b+n,a+n))
    fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
    o=mesh(name,vs,fs,m)
    if sub:o.modifiers.new('Sculpt smoothing','SUBSURF').levels=sub
    return o
def feather(name,start,end,w,depth,m):
    a=Vector(start);b=Vector(end);v=b-a
    o=ball(name,(a+b)/2,(w,depth,v.length*.54),m)
    o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y')
    for vert in o.data.vertices:
        vert.co.x*=1-.26*vert.co.z;vert.co.y*=1-.18*vert.co.z
    return o
def tag(o,rank):
    o['first_rank']=rank
    return o

box('Meadow island',(0,0,.075),(2.68,2.48,.15),leaf,.13)
box('Broad stone step',(0,0,.235),(2.42,2.19,.24),ivory,.095)
box('Shadow reveal',(0,0,.378),(2.23,2.01,.07),joints,.032)
box('Pedestal drum',(0,0,.574),(2.10,1.89,.40),ivory,.075)
box('Coping slab',(0,0,.804),(2.30,2.04,.135),ivory,.055)
for y,side in [(-.957,-1),(.957,1)]:
    box('Plaque | brass frame',(0,y,.573),(1.24,.066,.347),gilt,.045)
    box('Plaque | patinated enamel',(0,y+side*.038,.573),(1.165,.041,.285),teal,.033)
    if side>0:continue
    for sx in [-1,1]:
        for i in range(3):
            feather('Winged insignia',(.04*sx,-1.032,.554),((.40-.067*i)*sx,-1.033,.685-.058*i),.036,.020,gilt)
    ball('Crest seal',(0,-1.034,.548),(.062,.022,.071),gilt)
def flower(x,y,r):
    for j in range(6):
        a=j*pi/3
        o=ball('Daisy petal',(x+.057*r*cos(a),y+.057*r*sin(a),.186),(.059*r,.030*r,.019),petal);o.rotation_euler.z=a
    ball('Daisy centre',(x,y,.204),(.031*r,.031*r,.024),gilt)
for x,y in [(-1.09,-1.08),(.99,-1.06),(-1.14,.99)]:
    flower(x,y,1);feather('Leaf',(x,y,.15),(x-.12,y+.06,.23),.047,.022,darkleaf)
active=figure
# A gently flared officer's coat sits over a plump duck body.
ball('Feathered belly',(0,0,1.54),(.76,.61,.62),bronze)
for x,turn in [(-.40,-.14),(.40,.14)]:
    ball('Ankle',(x,.00,1.13),(.22,.23,.25),bronze)
    pts=[(-.01,.21),(.165,.12),(.221,-.10),(.259,-.33),(.21,-.42),(.11,-.36),(.017,-.49),(-.045,-.49),(-.15,-.365),(-.23,-.40),(-.25,-.28),(-.17,.09)]
    vs=[];fs=[]
    for z,mul in [(.881,.88),(.905,1),(.978,.98),(1.036,.74)]:
        for px,py in pts:
            px*=mul;py*=mul;vs.append((x+px*cos(turn)-py*sin(turn),-.08+px*sin(turn)+py*cos(turn),z))
    n=len(pts)
    for i in range(3):
        for j in range(n):fs.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    fs.extend([tuple(reversed(range(n))),tuple(range(3*n,4*n))])
    foot=mesh('Sculpted webbed foot',vs,fs,bill);foot.modifiers.new('Rounded webbing','SUBSURF').levels=2
coat_rings=[(1.40,.66,.49),(1.43,.81,.60),(1.50,.84,.635),(1.69,.875,.65),(1.95,.85,.62),(2.19,.79,.57),(2.36,.64,.49),(2.44,.46,.39)]
loft('Double-breasted tunic',[(0,0,z,a,b) for z,a,b in coat_rings],coat)
loft('Bound jacket hem',[(0,0,z,a,b) for z,a,b in [(1.416,.76,.555),(1.438,.818,.613),(1.461,.832,.63),(1.477,.831,.626)]],gilt)
line('Buttoned placket',[(.033,-.625,1.46),(.033,-.656,1.72),(.033,-.621,1.96),(.033,-.557,2.18)],.015,brim)
for sg in [-1,1]:
    lapel=[(sg*.43,-.365,2.398),(sg*.526,-.449,2.23),(sg*.347,-.552,2.248),(sg*.365,-.569,2.142),(sg*.056,-.638,1.973),(sg*.148,-.578,2.213)]
    flap=mesh('Tailored lapel',lapel,[tuple(range(len(lapel)))],bronze,False)
    flap.modifiers.new('Cast cloth thickness','SOLIDIFY').thickness=.043
    raised=flap.modifiers.new('Rounded piping edge','BEVEL');raised.width=.025;raised.segments=3
    line('Lapel piping',lapel[:5],.014,gilt)
    for i in range(3):
        z=1.62+i*.169; y=-.640+.008*i
        ball('Raised brass button',(sg*.215,y-.012,z),(.052,.033,.054),gilt)
    o=box('Pocket flap',(sg*.50,-.504,1.71),(.234,.058,.087),bronze,.028)
    o.rotation_euler.z=sg*.5
ball('Tail feather',(0,.53,1.66),(.40,.36,.26),bronze).rotation_euler.x=.26
# The broad upper bill, lower bill and recessed smile are independent cast forms.
ball('Rounded head',(0,-.033,2.89),(.733,.625,.694),bronze)
for sg in [-1,1]:
    ball('Cheek',(sg*.431,-.390,2.69),(.211,.127,.146),bronze)
def beakshape(name,sections,m):
    return loft(name,[(0,y,z,x,r) for y,z,x,r in sections],m,'y',2)
beakshape('Lower bill',[(-.42,2.67,.18,.07),(-.61,2.61,.37,.09),(-.81,2.569,.389,.065),(-.98,2.595,.31,.045),(-1.074,2.619,.14,.025),(-1.10,2.625,.027,.01)],bill)
beakshape('Smile recess',[(-.46,2.70,.22,.06),(-.63,2.666,.369,.077),(-.83,2.650,.365,.068),(-1.01,2.666,.253,.045),(-1.085,2.68,.053,.023)],brim)
beakshape('Upper bill',[(-.41,2.81,.21,.11),(-.54,2.83,.332,.157),(-.68,2.81,.405,.129),(-.82,2.77,.437,.083),(-.97,2.744,.36,.049),(-1.09,2.734,.19,.031),(-1.13,2.733,.048,.016)],bill)
for sg in [-1,1]:
    ball('Nostril',(sg*.15,-.729,2.916),(.031,.047,.013),brim)
    o=ball('Golden eye socket',(sg*.31,-.565,3.03),(.139,.067,.165),gilt);o.rotation_euler.z=sg*.34
    o=ball('Polished eye',(sg*.313,-.613,3.041),(.102,.067,.13),eye);o.rotation_euler.z=sg*.30
    ball('Catchlight',(sg*.313-.031,-.666,3.09),(.029,.018,.031),ivory)
    line('Cast eyebrow',[(sg*.175,-.572,3.21),(sg*.31,-.547,3.252),(sg*.425,-.48,3.22)],.037,brim)
# The cap crown rises slightly at the front. A separate flat peak casts a real shadow.
loft('Officer cap crown',[(0,y,z,a,b) for z,y,a,b in [(3.275,0,.55,.52),(3.31,0,.655,.565),(3.44,.012,.67,.59),(3.53,.015,.739,.627),(3.65,-.013,.788,.645),(3.725,-.029,.736,.593),(3.76,-.041,.53,.435),(3.775,-.045,.12,.10)]],coat)
loft('Cap band',[(0,0,z,a,b) for z,a,b in [(3.314,.65,.56),(3.335,.683,.58),(3.423,.685,.591),(3.447,.671,.584)]],brim)
ball('Peaked visor',(0,-.39,3.347),(.644,.454,.065),brim).rotation_euler.x=.08
line('Visor piping',[(-.615,-.485,3.337),(-.47,-.688,3.318),(0,-.84,3.315),(.47,-.688,3.318),(.615,-.485,3.337)],.018,gilt)
line('Gold chin cord',[(-.64,-.19,3.41),(-.49,-.418,3.39),(0,-.603,3.378),(.49,-.418,3.39),(.64,-.19,3.41)],.024,gilt)
feather('Cap feather badge',(-.11,-.635,3.48),(.14,-.632,3.70),.069,.029,gilt)
for i in range(3):
    line('Badge engraving',[(-.06+.052*i,-.661,3.51+.046*i),(-.055+.053*i,-.664,3.56+.047*i)],.008,brim)
# Bent saluting wing: a projecting elbow, raised leading edge, and tapered feather tips at the visor.
feather('Near sleeve',(-.56,-.02,2.28),(-1.01,-.23,2.18),.25,.235,coat)
feather('Raised saluting wing',(-1.015,-.25,2.15),(-.907,-.392,2.83),.24,.172,bronze)
for i in range(3):
    feather('Saluting primary '+str(i+1),(-1.04+i*.071,-.338-i*.038,2.46+i*.007),(-.795+i*.078,-.41-i*.038,3.22+i*.056),.122-i*.012,.098,bronze)
line('Salute leading edge',[(-.967,-.394,2.44),(-.943,-.492,2.68),(-.803,-.50,2.92)],.018,gilt)
# Opposite wing curls over the cane knob.
feather('Far sleeve',(.52,0,2.29),(.94,-.208,1.961),.255,.236,coat)
feather('Cane wing',(.85,-.16,2.02),(.78,-.53,1.78),.225,.193,bronze)
line('Ceremonial cane',[(.84,-.555,.899),(.84,-.555,1.39),(.823,-.55,1.89)],.047,brim)
ball('Cane ferrule',(.84,-.555,.938),(.059,.059,.062),gilt)
ball('Cane grip',(.823,-.55,1.88),(.105,.100,.114),gilt)
for i in range(3):
    feather('Wing over knob',(.72+i*.077,-.49,1.997-i*.019),(.726+i*.081,-.60,1.846-i*.016),.062,.063,bronze)
for sg in [-1,1]:
    o=ball('Shoulder epaulette',(sg*.646,-.075,2.277),(.235,.200,.068),gilt);o.rotation_euler.y=sg*.22
# Slight turn toward the camera keeps the eyes and the silhouette of the salute clear.
turn=bpy.data.objects.new('Statue orientation',None);figure.objects.link(turn)
for o in list(figure.objects):
    if o!=turn:o.parent=turn
turn.rotation_euler.z=.07
for o in list(figure.objects):
    if o.name.startswith(('Officer cap crown','Cap band')):
        for v in o.data.vertices: v.co.z += .125 * (-v.co.y)
    if o.name.startswith('Cap feather badge'): o.location.z += .048
    if o.name.startswith('Badge engraving'): o.location.z += .048
for j in range(4):
    x=-.105+j*.064;z=3.53+j*.043
    f=feather('Badge barbs',(x,-.656,z),(x+.02,-.656,z+.080),.022,.009,gilt);f.parent=turn
active=regalia
for sg in [-1,1]:
    tag(box('Inset side panel',(sg*1.058,0,.575),(.046,.91,.262),teal,.031),3)
    tag(box('Plinth gilt rail',(0,sg*.992,.748),(1.98,.046,.041),gilt,.013),6)
    for j in range(3):
        tag(feather('Laurel leaf',(sg*(.63+.102*j),-1.001,.54+.038*j),(sg*(.70+.105*j),-1.008,.631+.047*j),.034,.019,gilt),8+j*2)
    for y in [-.84,.84]:
        tag(box('Corner brass shoe',(sg*1.00,y,.524),(.12,.13,.284),gilt,.028),10)
    tag(feather('Laurel flourish',(sg*.72,-1.004,.559),(sg*.995,-1.008,.684),.026,.024,gilt),15)
for i in range(1,6):
    tag(ball('Rank rivet '+str(i),((i-3)*.103,-1.064,.344),(.028,.017,.027),gilt),i*3)
active=ruins
box('Fallen memorial step',(0,0,.15),(2.41,2.16,.28),ivory,.11)
for i,(x,y,z,rot) in enumerate([(-.53,.21,.31,.17),(.49,.18,.37,-.22),(-.28,-.47,.28,-.32),(.6,-.44,.23,.27)]):
    o=box('Broken limestone',(x,y,z),(.91,.60,.26),joints if i==2 else ivory,.075);o.rotation_euler=(0,.08*(-1)**i,rot)
o=box('Fallen enamel plaque',(-.17,-.60,.44),(1.18,.07,.31),teal,.032);o.rotation_euler=(1.12,.04,-.25)
ruins.hide_render=True;ruins.hide_viewport=True

# All materials, curves and geometry remain editable in the saved Blender file.
world=bpy.data.worlds.new('Bright outdoor studio');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.80,.83,.90,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.52
def track(obj,point):obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,energy,size,color):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name
    o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color;track(o,(0,0,1.7))
area('Large warm key',(-3,-5,7.8),485,5,(1,.85,.67))
area('Cool fill',(4,-4,5),300,4,(.82,.91,1))
area('Golden rim',(1.8,4,6),510,3.8,(1,.81,.60))
bpy.ops.object.camera_add();camera=bpy.context.object;camera.name='Village isometric camera';camera.data.type='ORTHO';scene.camera=camera
scene.render.engine='CYCLES';scene.cycles.samples=60;scene.cycles.use_denoising=False;scene.cycles.max_bounces=3
scene.render.resolution_percentage=100;scene.render.film_transparent=True;scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='Standard'
def frame(direction,look,scale):
    camera.location=Vector(look)+Vector(direction);track(camera,look);camera.data.ortho_scale=scale
def render(path,size):
    scene.render.resolution_x=scene.render.resolution_y=size;scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
def rank(n):
    for o in regalia.objects:o.hide_render=o.hide_viewport=o['first_rank']>n
rank(15)
frame((-4.7,-8.4,3.45),(0,0,1.72),4.80)
scene.render.resolution_x=scene.render.resolution_y=768
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.shading.color_type='MATERIAL'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Nova-Duck-Colonel-Monument.blend'),compress=True)
render(out/'portrait.png',720)
frame((-7,-7,8.35),(0,0,1.40),4.85)
for n in range(1,16):
    rank(n);render(out/f'level-{n:02}.png',352)
p=world_to_camera_view(scene,camera,Vector((0,0,0)))
(out/'anchor.json').write_text(json.dumps(dict(ax=round(p.x*352,2),ay=round((1-p.y)*352,2),ppu=round(352/4.85*1.31,3),w=352,h=352)))
for coll in [plinth,figure,regalia]:coll.hide_render=True
ruins.hide_viewport=False;ruins.hide_render=False
render(out/'rubble.png',352)
