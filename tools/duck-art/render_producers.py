"""Render Duck War's two 2x2 producers. Blender -b -P render_producers.py -- OUTPUT [LEVEL ...].
Pass --motion-sheet instead of levels to render the shared moving parts atlas.
Level 0 is the rubble sprite. The orthographic frame matches Duck War's 48.59° camera.
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
out = Path(args[0]).resolve()
out.mkdir(parents=True, exist_ok=True)
motion_sheet = args[1:] == ['--motion-sheet']
levels = [] if motion_sheet else ([int(v) for v in args[1:]] or list(range(16)))
pi = math.pi
materials = {}


def paint(rgb, metal=0):
    key = (rgb, metal)
    if key not in materials:
        mat = bpy.data.materials.new(rgb)
        mat.use_fake_user = True
        mat.use_nodes = True
        bs = mat.node_tree.nodes.get("Principled BSDF")
        srgb = [int(rgb[i:i+2], 16) / 255 for i in (0, 2, 4)]
        bs.inputs["Base Color"].default_value = [((v+.055)/1.055)**2.4 if v > .04045 else v/12.92 for v in srgb] + [1]
        bs.inputs["Metallic"].default_value = metal
        bs.inputs["Roughness"].default_value = .34 if metal else .43
        materials[key] = mat
    return materials[key]


def finish(name, mat, smooth=True, bevel=0):
    o = bpy.context.object
    o.name = name
    o.data.materials.append(mat)
    for f in o.data.polygons:
        f.use_smooth = smooth
    if bevel:
        mod = o.modifiers.new("Soft cast edges", "BEVEL")
        mod.width, mod.segments = bevel, 3
        normal = o.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
        normal.keep_sharp = True
    return o


def box(name, p, size, mat, bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p)
    o = bpy.context.object
    o.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(name, mat, False, bevel)


def oval(name, p, radii, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=14, location=p)
    o = finish(name, mat)
    o.scale = radii
    return o


def cylinder(name, p, r, h, mat, sides=36, rot=(0, 0, 0), bevel=.018):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=r, depth=h, location=p, rotation=rot)
    return finish(name, mat, sides > 8, bevel)


def ring(name, p, radius, tube, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=36, minor_segments=10, location=p, rotation=rot,
                                      major_radius=radius, minor_radius=tube)
    return finish(name, mat)


def pipe(name, points, radius, mat):
    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions, data.resolution_u = '3D', 8
    data.bevel_depth, data.bevel_resolution = radius, 3
    spline = data.splines.new('BEZIER')
    spline.bezier_points.add(len(points)-1)
    for pt, pos in zip(spline.bezier_points, points):
        pt.co = pos
        pt.handle_left_type = pt.handle_right_type = 'AUTO'
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)


def leaf(p, angle, length, spread, width, mat):
    # Two curved faces meet at a raised midrib and taper to a pointed, bent tip.
    verts = []
    for t,w in [(0,.12),(.30,.72),(.58,1),(.82,.62),(1,.018)]:
        x = spread*t*t + .09*t
        z = length*(1.45*t-.52*t*t)
        for side in (-1,0,1):
            y = side*w*width
            verts.append((p[0]+x*math.cos(angle)-y*math.sin(angle),p[1]+x*math.sin(angle)+y*math.cos(angle),
                          p[2]+z+(.052*w if side == 0 else 0)))
    faces=[(i,i+1,i+4,i+3) for n in range(4) for i in (3*n,3*n+1)]
    mesh=bpy.data.meshes.new('Leaf blade')
    mesh.from_pydata(verts, [], faces)
    obj=bpy.data.objects.new('Raised leaf',mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    solid=obj.modifiers.new('Leaf edge','SOLIDIFY')
    solid.thickness=.018


def timber_base(accent):
    box('Chamfered stone footing',(0,0,.105),(1.92,1.84,.20),stone,.095)
    box('Painted plinth',(0,0,.21),(1.84,1.76,.14),accent,.065)
    for i in range(6):
        box('Timber deck',((i-2.5)*.293,0,.30),(.289,1.70,.095),planks[i%2],.026)


def jar(x,y,z,r,liquid):
    cylinder('Receiving barrel',(x,y,z+.14),r,.28,cream)
    for dz in (.045,.255):
        ring('Barrel hoop',(x,y,z+dz),r,.022,bronze)
    cylinder('Filled surface',(x,y,z+.285),r*.91,.018,liquid)


def bee(x,y,z,scale,wing_angle=.63):
    # Bold stripes and paired wings read even at the map's normal zoom.
    oval('Bee body',(x,y,z),(.19*scale,.13*scale,.12*scale),gold)
    for dx in (-.055,.055):
        oval('Bee stripe',(x+dx*scale,y,z),(.04*scale,.132*scale,.12*scale),cocoa)
    oval('Bee head',(x+.15*scale,y,z+.01*scale),(.095*scale,)*3,cocoa)
    for side in (-1,1):
        w=oval('Pearl wing',(x-.035*scale,y+side*.092*scale,z+.13*scale),(.075*scale,.13*scale,.042*scale),pearl)
        w.rotation_euler.x=side*wing_angle


def flower(x,y):
    for i in range(5):
        a=i*2*pi/5
        oval('Daisy',(x+.052*math.cos(a),y+.052*math.sin(a),.365),(.062,.047,.036),cream)
    oval('Pollen',(x,y,.4),(.04,.04,.036),gold)


def honey(lv):
    tier=(lv-1)//3; trim=(lv-1)%3
    timber_base(base_accents[trim])
    x,y=-.15,.12
    # A traditional coiled skep, enlarged at each tier, with irregular wax drips.
    for i,(r,h) in enumerate(((.54,.29),(.61,.30),(.60,.28),(.54,.25),(.44,.23),(.31,.20),(.155,.13))):
        zz=.48+i*(.144+tier*.007)
        oval('Golden hive coil',(x,y,zz),(r,r*.92,h),honey_mats[i%3])
    for i in range(5):
        dx=-.34+i*.16
        oval('Beeswax drip',(x+dx,y-.48, .86 + .09*abs(i-2)),(.068,.061,.16-(i%2)*.054),wax)
    # Front-facing honeycomb inset with bevelled wax rims.
    for dx,dz in ((0,0),(-.155,.09),(.155,.09),(0,.18)):
        loc=(x+dx,y-.535,.85+dz)
        cylinder('Honeycomb frame',loc,.105,.105,wax,6,(pi/2,0,0))
        cylinder('Honeycomb well',(loc[0],loc[1]-.058,loc[2]),.074,.016,amber,6,(pi/2,0,0),.006)
    pipe('Curved honey tap',[(.29,-.08,.73),(.53,-.13,.77),(.68,-.29,.75),(.68,-.40,.66)],.065,bronze)
    ring('Tap flange',(.68,-.40,.665),.073,.019,gold)
    oval('Honey drop',(.68,-.40,.628),(.041,.041,.066),wax)
    jar(.68,-.40,.365,.178,liquid_gold)
    bee(x+.05,y,1.59+.047*tier,.95+.12*(tier>=2))
    flower(-.65,-.56)
    if trim >= 1: flower(-.46,-.68)
    if trim >= 2: flower(.26,-.66)
    if tier >= 1:
        jar(-.57,-.49,.35,.17,liquid_gold)
    if trim:
        ring('Hive binding',(x,y,.67),.565,.028,bronze if trim==1 else gold)
    if trim == 2:
        bee(.36,-.11,1.02,.74)
    if tier >= 2:
        for xx in (.36,.63): box('Frame upright',(xx,.56,.70),(.07,.09,.72),timber)
        for zz in (.57,.80,1.02): box('Bee frame',(.50,.56,zz),(.48,.14,.12),gold)
    if tier >= 3: bee(.45,.51,1.32,.72)
    if tier >= 4:
        ring('Crown collar',(x,y,1.53),.235,.038,bronze)
        for i in range(5):
            a=i*2*pi/5
            oval('Amber crown point',(x+.23*math.cos(a),y+.23*math.sin(a),1.60),(.05,.05,.095),gold)


def carrot(x,y,z,scale=1,tilt=0):
    # Lathed, rounded carrot root with a broad shoulder and a tapered tip.
    prof=[(.028,0),(.10,.10),(.21,.33),(.32,.59),(.35,.77),(.29,.86),(.13,.90),(.008,.906)]
    verts=[]; faces=[]; seg=32
    for r,h in prof:
        for i in range(seg):
            a=2*pi*i/seg
            verts.append((x+scale*(r*math.cos(a)+tilt*h),y+scale*r*math.sin(a),z+scale*h))
    for j in range(len(prof)-1):
        for i in range(seg):
            n=(i+1)%seg
            faces.append((j*seg+i,j*seg+n,(j+1)*seg+n,(j+1)*seg+i))
    mesh=bpy.data.meshes.new('Turned carrot')
    mesh.from_pydata(verts,[],faces)
    obj=bpy.data.objects.new('Carrot hopper',mesh);bpy.context.collection.objects.link(obj);mesh.materials.append(orange)
    for poly in mesh.polygons: poly.use_smooth=True
    for i in range(5):
        a=i*2*pi/5+.37
        leaf((x+scale*.9*tilt,y,z+.885*scale),a,(.36+.08*(i%2))*scale,(.32+.06*(i%2))*scale,.109*scale,greens[i%3])
    if scale>.8:
        for h,r,side in ((.60,.32,1),(.73,.34,-1),(.80,.33,1)):
            pts=[]
            for a in (-.38,-.08,.20):
                b=a+(0 if side==1 else -.95)
                pts.append((x+scale*(math.sin(b)*r+tilt*h),y-scale*math.cos(b)*r,z+scale*(h+.036*math.sin(a))))
            pipe('Root groove',pts,.012,carrot_dark)


def press(lv):
    tier=(lv-1)//3; trim=(lv-1)%3
    timber_base(green_base)
    box('Enamel press body',(-.11,.10,.68),(.98,.94,.65),press_accents[trim],.13)
    box('Cream enamel lip',(-.11,.10,.99),(1.04,1.01,.11),cream,.055)
    cylinder('Hopper collar',(-.16,.12,1.07),.43,.14,bronze)
    ring('Hopper rim',(-.16,.12,1.16),.40,.045,gold)
    carrot(-.19,.12,.94,1+.032*tier,-.14)
    # Visible flywheel on the right and a working juice spout at the front.
    wheel=(.414,.13,.71)
    ring('Iron flywheel',wheel,.245,.043,red,(0,pi/2,0))
    for i in range(4):
        a=i*pi/4
        beam=box('Wheel spoke',wheel,(.059,.46,.047),gold,.018)
        beam.rotation_euler.x=a
    cylinder('Axle cap',(.465,.13,.71),.074,.13,bronze,24,(0,pi/2,0))
    pipe('Juice spout',[(-.11,-.34,.79),(-.11,-.51,.81),(-.04,-.59,.76),(-.04,-.59,.69)],.057,bronze)
    jar(-.04,-.59,.36,.167,juice)
    for i in range(3+trim):
        xx=.45+(i%2)*.14; yy=-.48+(i//2)*.105
        carrot(xx,yy,.39,.28,.26)
    for side in (-1,1): box('Produce crate rim',(.52, -.40+side*.19,.44),(.50,.048,.17),timber)
    if tier>=1:
        cylinder('Drive motor',(.50,.48,.75),.22,.66,green_base)
        cylinder('Motor cap',(.50,.48,1.09),.23,.085,red)
    if tier>=2:
        pipe('Copper riser',[(-.55,.41,.89),(-.57,.44,1.3),(-.42,.39,1.4)],.055,bronze)
        cylinder('Pressure gauge',(.21,-.42,.92),.13,.07,bronze,32,(pi/2,0,0))
        cylinder('Gauge face',(.21,-.463,.92),.098,.014,cream,32,(pi/2,0,0))
        pipe('Gauge needle',[(.21,-.482,.92),(.264,-.482,.97)],.013,red)
    if tier>=3: jar(-.65,-.44,.36,.20,juice)
    if tier>=4:
        box('Rear juice tank',(-.62,-.28,.97),(.41,.38,.66),juice,.095)
        for zz in (.71,1.15): box('Tank strap',(-.62,-.28,zz),(.44,.41,.058),gold,.018)


def rubble(kind):
    timber_base(teal if kind=='honey' else green_base)
    for x,y,a in ((-.42,.22,.35),(.17,.33,-.47),(.28,-.26,.28)):
        b=box('Fallen timber',(x,y,.39),(.68,.16,.10),timber)
        b.rotation_euler.z=a
    if kind=='honey':
        for x,y,r in ((-.29,.21,.31),(.07,-.20,.21)):
            oval('Broken wax coil',(x,y,.44),(r,r*.77,.13),gold)
        jar(.46,.27,.35,.15,liquid_gold)
    else:
        box('Dented press casing',(-.31,.19,.46),(.59,.46,.23),teal,.08)
        ring('Broken flywheel',(.29,-.32,.43),.21,.043,red,(.28,.12,0))
        carrot(.26,.38,.36,.32,.56)


def light(name,pos,energy,size,color):
    bpy.ops.object.light_add(type='AREA',location=pos)
    obj=bpy.context.object;obj.name=name;obj.data.energy=energy;obj.data.shape='DISK';obj.data.size=size;obj.data.color=color
    obj.rotation_euler=(Vector((0,0,.55))-obj.location).to_track_quat('-Z','Y').to_euler()


bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=56;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=4
scene.world=bpy.data.worlds.new('Daylight');scene.world.color=(.47,.47,.47)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=288;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.quality=92
focus=Vector((0,0,.76))
bpy.ops.object.camera_add(location=focus+Vector((5,-5,8.01784)))
cam=bpy.context.object;cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=3.60;scene.camera=cam
light('Warm key',(-3,-4,7),590,4,(1,.92,.80))
light('Cool fill',(4,-1,4),280,4,(.83,.92,1))
light('Rim',(-1,4,5),470,3,(1,.88,.65))
stone,teal,green_base,cream,timber,orange,carrot_dark,red,cocoa,pearl,juice = map(paint,
    ['9A805D','117B77','45793F','FFF0C6','9A542B','FF671D','BE431A','CA4333','423428','E8FCFF','78C446'])
planks=list(map(paint,['D69A53','E6B471']))
greens=list(map(paint,['3A993A','78BD35','277E47']))
honey_mats=list(map(paint,['E69B20','FABB39','F5A82C']))
gold=paint('FFC343',.15);bronze=paint('AD692C',.40);wax=paint('FFDC64');amber=paint('AC5D18');liquid_gold=paint('F5A112',.14)
base_accents=list(map(paint,['287674','47995C','297E9B']))
press_accents=list(map(paint,['117B77','338A54','08788C']))
permanent=set(scene.objects)
for kind,builder in [('honey',honey),('carrot',press)]:
    for lv in levels:
        if lv: builder(lv)
        else: rubble(kind)
        key = 'honeypump' if kind == 'honey' else 'veggieblender'
        stage = str((lv-1)//3+1) + ('', '_v2', '_v3')[(lv-1)%3] if lv else 'rubble'
        scene.render.filepath=str(out/f'b_{key}_{stage}.webp')
        bpy.ops.render.render(write_still=True)
        for obj in list(scene.objects):
            if obj not in permanent: bpy.data.objects.remove(obj,do_unlink=True)
        bpy.ops.outliner.orphans_purge(do_recursive=True)


if motion_sheet:
    from tempfile import TemporaryDirectory
    from PIL import Image

    # Both rows share this orthographic scale and a central anchor. Top: flywheel,
    # bottom: worker bee. The opaque wheel face covers the stationary spokes.
    frames, cell = 12, 80
    atlas = Image.new('RGBA', (frames*cell, 2*cell))
    cam.location -= focus
    cam.data.ortho_scale = .80
    scene.render.resolution_x = scene.render.resolution_y = cell
    scene.render.image_settings.file_format = 'PNG'
    with TemporaryDirectory() as tmp:
        for row in range(2):
            for i in range(frames):
                phase = 2*pi*i/frames
                if row == 0:
                    cylinder('Enamel flywheel face',(0,0,0),.257,.055,teal,36,(0,pi/2,0))
                    ring('Red flywheel rim',(.033,0,0),.245,.041,red,(0,pi/2,0))
                    for j in range(3):
                        angle = phase + j*pi/3
                        spoke = box('Brass spoke',(.047,0,0),(.04,.46,.037),gold,.013)
                        spoke.rotation_euler.x = angle
                    cylinder('Axle',(.062,0,0),.063,.035,bronze,24,(0,pi/2,0))
                    cylinder('Crank knob',(.071,.19*math.cos(phase),.19*math.sin(phase)),.043,.065,cream,20,(0,pi/2,0))
                else:
                    bee(-.01,0,-.025,1.18,.74 + .71*math.sin(phase))
                scene.render.filepath = str(Path(tmp)/'frame.png')
                bpy.ops.render.render(write_still=True)
                with Image.open(scene.render.filepath) as tile:
                    atlas.paste(tile.convert('RGBA'),(cell*i,cell*row))
                for obj in list(scene.objects):
                    if obj not in permanent:
                        bpy.data.objects.remove(obj,do_unlink=True)
                bpy.ops.outliner.orphans_purge(do_recursive=True)
    atlas.save(out/'producer-motion.webp',quality=94,method=6)
