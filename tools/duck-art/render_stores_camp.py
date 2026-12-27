"""Blender -b -P render_stores_camp.py -- OUTPUT BUILDING [LEVEL ...]. Level zero is rubble."""
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from duck_mesh import box, cylinder, leaf, light, oval, paint, pipe, ring

out, kind, *levels = sys.argv[sys.argv.index('--') + 1:]
out = Path(out)
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
pi = math.pi
gold = paint('E5A641', .46)
copper = paint('A35432', .33)
wood = paint('734831')
board = paint('C3844B')
honey_boards = [paint('797BB6'), paint('8989C4')]
honey_sill = paint('525F86')
honey_pallet = paint('595785')
ivory = paint('FFF1CD')
teal = paint('177C72')
mint = paint('74C9AA')
ochre = paint('E9A439')
coral = paint('DB624A')
navy = paint('334D62')
violet = paint('8B498E')
berry = paint('A93E80')
leaf_green = paint('47894A')
slate = paint('69848B')
pearl = paint('DEF5DF')
palette = {'honeyjar':('F2A21D','FFCD4B'), 'veggiejar':('65AF52','A8DD72'), 'syrupjar':('A14388','E981B3')}


def surface(name, vertices, faces, mat, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for f in mesh.polygons:
        f.use_smooth = smooth
    return obj


def spun(name, profile, mat, sides=48, flutes=0):
    verts = []
    for z, radius in profile:
        for i in range(sides):
            a = 2*pi*i/sides
            r = radius*(1+.035*math.cos(12*a)*flutes)
            verts.append((r*math.cos(a),r*math.sin(a),z))
    faces = [tuple(reversed(range(sides)))]
    for j in range(len(profile)-1):
        for i in range(sides):
            p = j*sides+i
            q = j*sides+(i+1)%sides
            faces.append((p,q,q+sides,p+sides))
    faces.append(tuple(range(len(verts)-sides,len(verts))))
    return surface(name,verts,faces,mat,True)


def badge(k):
    # Medallions face the camera at the belly of the vessel.
    c = Vector((.45,-.45,.96))
    front = Vector((.7071,-.7071,0))
    right = Vector((.7071,.7071,0))
    def point(x, y, depth=0):
        return c + x*right + Vector((0,0,y)) + depth*front
    rot = (pi/2,0,pi/4)
    cylinder('Enamel seal',point(0,0),.245,.10,gold,36,rot)
    cylinder('Recessed face',point(0,0,.061),.208,.033,{'honeyjar':copper,'veggiejar':teal,'syrupjar':violet}[k],36,rot)
    if k=='honeyjar':
        for x,y in [(-.069,-.035),(.068,-.035),(0,.08)]:
            cylinder('Honeycomb',point(x,y,.088),.071,.022,ochre,6,rot,.005)
    elif k=='veggiejar':
        for x,tilt in [(-.055,-.45),(.055,.45)]:
            o=oval('Two leaves',point(x,.015,.09),(.045,.035,.11),mint)
            o.rotation_mode='QUATERNION';o.rotation_quaternion=(right*tilt+Vector((0,0,1))).to_track_quat('Z','Y')
    else:
        for x,y in [(-.060,.055),(.060,.055),(0,-.05)]:
            oval('Berry cluster',point(x,y,.09),(.061,.059,.062),paint('F2ADC7'))


def crystal():
    # Upper, empty part of the reservoir transmits the liquid surface below it.
    mat=bpy.data.materials.get('Clear blown glass')
    if mat:return mat
    mat=bpy.data.materials.new('Clear blown glass')
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    coat=nodes.get('Principled BSDF')
    coat.inputs['Base Color'].default_value=(.72,.93,.93,1)
    coat.inputs['Roughness'].default_value=.12
    coat.inputs['Metallic'].default_value=.22
    mix=nodes.new('ShaderNodeMixShader')
    mix.inputs[0].default_value=.14
    links=mat.node_tree.links
    links.new(nodes.new('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[1])
    links.new(coat.outputs[0],mix.inputs[2])
    links.new(mix.outputs[0],nodes.get('Material Output').inputs[0])
    return mat


def storage(k,lv):
    tier,trim=divmod(lv-1,3)
    base,light_col=palette[k]
    liquid=paint(base,.12); highlight=paint(light_col,.15)
    box('Stone sill',(0,0,.09),(1.74,1.69,.18),honey_sill if k=='honeyjar' else slate,.12)
    box('Painted pallet',(0,0,.20),(1.66,1.61,.16),{'honeyjar':honey_pallet,'veggiejar':teal,'syrupjar':violet}[k],.08)
    for i in range(5):
        box('Deck board',((i-2)*.30,0,.293),(.29,1.50,.085),honey_boards[i%2] if k=='honeyjar' else board,.025)
    if k=='honeyjar':
        profile=[(.32,.42),(.39,.59),(.60,.67),(.96,.72),(1.17,.68),(1.33,.55),(1.39,.43)]
        rz,rr=1.39,.45
    elif k=='veggiejar':
        profile=[(.32,.47),(.39,.57),(.61,.66),(1.05,.65),(1.23,.52),(1.37,.33),(1.45,.31)]
        rz,rr=1.45,.34
    else:
        profile=[(.32,.39),(.39,.53),(.53,.67),(.80,.73),(1.04,.65),(1.24,.45),(1.38,.28),(1.57,.25)]
        rz,rr=1.57,.27
    liquid.node_tree.nodes.get('Principled BSDF').inputs['Coat Weight'].default_value=.42
    liquid.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.21
    flutes=1 if k=='veggiejar' else 0
    shoulder=profile[-3]
    spun('Coloured liquid',profile[:-2],liquid,72,flutes)
    spun('Blown glass shoulder',profile[-3:],crystal(),72,flutes)
    ring('Liquid meniscus',(0,0,shoulder[0]),shoulder[1]-.012,.018,highlight)
    ring('Lower reinforcing band',(0,0,.44),.60 if k!='syrupjar' else .56,.038,gold)
    ring('Neck band',(0,0,rz-.038),rr,.036,ivory)
    # Curved highlights follow the shoulders so the glass reads at game zoom.
    for a,width in [(-1.52,.029),(-1.64,.012)]:
        pts=[(r*math.cos(a),r*math.sin(a),z) for z,r in profile[2:-1]]
        if len(pts)>1: pipe('Glazed highlight',pts,width,paint('FFE9A3') if k=='honeyjar' else pearl)
    spun('Stepped cap',[(rz,.94*rr),(rz+.035,rr*1.10),(rz+.088,rr*1.10),(rz+.112,rr*.89)],gold)
    cylinder('Lid inset',(0,0,rz+.115),rr*.9,.05,{'honeyjar':copper,'veggiejar':teal,'syrupjar':violet}[k])
    if k=='honeyjar':
        for i,rad in enumerate((.24,.27,.24,.17)):
            oval('Honey dipper finial',(0,0,rz+.15+i*.062),(rad,rad,.063),ochre)
    elif k=='veggiejar':
        for i in range(6):
            leaf((0,0,rz+.11),i*pi/3,.32 if i%2 else .40,.31,.12,leaf_green if i%2 else mint)
    else:
        for i in range(3):
            a=i*2*pi/3
            oval('Plum stopper',(.115*math.cos(a),.115*math.sin(a),rz+.21),(.14,.14,.15),berry)
        leaf((0,.03,rz+.27),-.45,.18,.22,.085,mint)
    badge(k)
    if tier>=2:
        ring('Copper belly brace',(0,0,.61),profile[2][1]+.008,.028,copper)
    if tier>=4:
        ring('Gilded belly trim',(0,0,.65),profile[2][1]+.017,.015,gold)
    if k=='syrupjar':
        pipe('Decanter handle',[(.10,.22,1.48),(.38,.48,1.53),(.52,.51,1.32),(.46,.43,1.04)],.065,gold)
    if k=='honeyjar':
        for side in (-1,1):
            ring('Jar handle',(side*.59,0,1.17),.14,.035,copper,(pi/2,0,0))
    if tier>=1:
        for x in [-.65,.65]:
            cylinder('Corner rivet',(x,-.64,.35),.05,.035,gold,12)
    if tier>=2:
        pipe('Delivery tap',[(.55,.05,.68),(.76,.08,.67),(.79,.08,.56)],.059,copper)
        box('Tap handle',(.67,.07,.75),(.07,.22,.05),gold)
    if tier>=3:
        for x in [-.69,.69]:
            for y in [-.59,.59]: box('Brass corner foot',(x,y,.25),(.15,.17,.18),gold,.035)
    if tier>=4:
        for i in range(8):
            a=i*pi/4
            oval('Lid studs',(rr*.93*math.cos(a),rr*.93*math.sin(a),rz+.109),(.046,.046,.04),ivory)
    if trim:
        ring('Lid braid',(0,0,rz+.103),rr*.93,.018,mint if trim==1 else ivory)
    if trim==2:
        ring('Lower enamel pinstripe',(0,0,.47),profile[1][1]+.035,.021,highlight)


def flag(x,y,z,tone):
    pipe('Flagstaff',[(x,y,.27),(x,y,z+.10)],.039,wood)
    oval('Finial',(x,y,z+.12),(.07,.07,.07),gold)
    surface('Windblown pennant',[(x,y,z),(x+.28,y+.035,z+.028),(x+.55,y-.03,z-.09),
            (x+.24,y+.04,z-.17),(x,y,z-.22)],[(0,1,3,4),(1,2,3)],tone)


def duck(x,y,z):
    oval('Resting duck',(x,y,z+.105),(.23,.28,.16),ivory)
    oval('Folded wing',(x+.15,y+.02,z+.14),(.10,.16,.09),paint('F4D294'))
    oval('Duck head',(x+.03,y-.14,z+.29),(.165,.147,.164),ivory)
    oval('Duck bill',(x+.09,y-.265,z+.26),(.10,.094,.046),ochre)
    oval('Duck eye',(x+.145,y-.218,z+.319),(.024,.019,.025),navy)


def tent(lv):
    tier,trim=divmod(lv-1,3)
    box('Camp foundation',(0,0,.095),(2.76,2.56,.19),slate,.15)
    for i in range(8):
        box('Deck plank',((i-3.5)*.326,0,.213),(.316,2.43,.12),board,.032)
    # An open A-frame with soft canvas sag, contrasting ridge binding and stitched eaves.
    cx=-.19; front=-.59; back=1.01; peak=1.79+tier*.045
    cover=[teal,paint('228E84'),paint('318F82')]
    for side in (-1,1):
        cross=[(0,peak),(.27,peak-.32),(.57,peak-.75),(.93,.54)]
        for j in range(5):
            y1=front+(back-front)*j/5; y2=y1+(back-front)/5
            verts=[(cx+side*dx,y,z) for y in (y1,y2) for dx,z in cross]
            surface('Weatherproof canvas',verts,[(i,i+1,i+5,i+4) for i in range(3)],cover[j%3])
        for y in (front,back):
            pipe('Bound canvas edge',[(cx+side*dx,y,z) for dx,z in cross],.046,ivory)
        for j in range(5):
            y=front+.16+j*.32
            oval('Scalloped valance',(cx+side*.91,y,.53),(.055,.175,.125),ivory if j%2 else ochre)
        # Rolled-back entrance flaps leave the bedding visible between them.
        surface('Tied-back door',[(cx,front-.01,peak-.09),(cx+side*.88,front-.015,.55),
                (cx+side*.56,front-.05,.34),(cx+side*.50,front-.09,.84)],[(0,1,3),(1,2,3)],ochre)
        oval('Tie knot',(cx+side*.51,front-.09,.80),(.08,.06,.07),coral)
    # Canvas badges lie flush against the visible roof slope.
    normal=Vector((.80,0,.60)).normalized()
    upslope=Vector((-.60,0,.80)).normalized()
    center=Vector((cx+.50,.22,peak-.62))+.025*normal
    def patch(name, origin, scale, material):
        ob=oval(name,origin,scale,material)
        ob.rotation_mode='QUATERNION'
        ob.rotation_quaternion=normal.to_track_quat('Z','Y')
    patch('Ochre patrol patch',center,(.31,.30,.036),ochre)
    patch('Teal badge inset',center+.04*normal,(.264,.252,.028),teal)
    duckmark=center+.076*normal
    patch('Duck emblem body',duckmark-.044*upslope,(.165,.096,.025),ivory)
    patch('Duck emblem head',duckmark+.055*upslope+Vector((0,-.066,0)),(.090,.091,.024),ivory)
    patch('Embroidered bill',duckmark+.038*upslope+Vector((0,-.161,0)),(.065,.034,.026),ochre)
    for y in (front+.32, back-.32):
        pipe('Canvas seam',[(cx+.06,y,peak-.065),(cx+.40,y,peak-.504),(cx+.88,y,.61)],.012,mint)
    pipe('Ridge binding',[(cx,front-.07,peak),(cx,.18,peak-.025),(cx,back+.05,peak)],.065,gold)
    surface('Rear tent wall',[(cx-.90,back,.34),(cx+.90,back,.34),(cx,back,peak)],[(0,1,2)],navy)
    box('Bed roll',(cx,-.06,.36),(.92,1,.15),coral,.07)
    duck(cx+.20,-.81,.27)
    flag(.98,.62,1.64+tier*.035,coral)
    # A small stone-ringed cooking fire occupies the open corner of the porch.
    for i in range(7):
        a=i*2*pi/7
        oval('Hearth stone',(-.83+.22*math.cos(a),-.92+.19*math.sin(a),.32),(.084,.069,.060),slate)
    for x,y,z,s in [(-.84,-.92,.43,.15),(-.75,-.91,.40,.09),(-.92,-.97,.40,.085)]:
        o=oval('Campfire flame',(x,y,z),(s*.55,s*.52,s),coral if s>.1 else ochre)
        o.rotation_euler.y=.23
    oval('Golden flame',(-.80,-1.00,.418),(.064,.052,.108),ochre)
    for j in range(trim+1):
        cylinder('Rolled blanket',(.93,-.58+j*.26,.42),.128,.49,mint if j%2 else coral,28,(0,pi/2,0))
        ring('Blanket binding',(.96,-.58+j*.26,.42),.127,.014,ivory,(0,pi/2,0))
    if tier>=1:
        cylinder('Stump stool',(-.98,.72,.39),.17,.21,wood)
        cylinder('Stool top',(-.98,.72,.505),.18,.05,ochre)
    if tier>=2:
        box('Kit chest',(.94,.11,.41),(.42,.50,.28),teal)
        for y in [-.03,.25]:box('Chest strap',(.94,y,.56),(.43,.068,.035),gold)
    if tier>=3:
        pipe('Lantern crook',[(.88,-.94,.28),(.88,-.94,1.14),(.66,-.94,1.13)],.028,wood)
        oval('Lantern globe',(.66,-.94,.98),(.09,.09,.12),ochre)
        cylinder('Lantern cap',(.66,-.94,1.08),.112,.045,navy)
    if tier>=4:duck(-.67,-.94,.27)


def ruins(k):
    camp=k=='camp'; width=2.62 if camp else 1.64
    box('Ruined foundation',(0,0,.068),(width,width*.92,.13),honey_sill if k=='honeyjar' else slate,.10)
    broken_boards=honey_boards if k=='honeyjar' else (wood,board)
    for i,(x,y,a) in enumerate([(-.27,.20,.34),(.12,.25,-.55),(.19,-.24,.48)]):
        o=box('Broken decking',(x*width/1.5,y,.17+i*.022),(width*.61,.17,.11),broken_boards[i%2],.028)
        o.rotation_euler.z=a
    if camp:
        for i in range(3):
            o=box('Fallen canvas',(-.45+i*.10,-.12+i*.15,.26),(.68,.26,.08),teal if i%2 else mint)
            o.rotation_euler.z=-.42
        pole=cylinder('Snapped ridge pole',(.31,-.13,.25),.055,1.10,wood,20,(0,pi/2,-.38))
    else:
        mat=paint(palette[k][0])
        oval('Spilled contents',(.15,-.18,.19),(.51,.29,.055),mat)
        ring('Discarded lid',(-.28,.21,.25),.21,.045,gold,(.13,.22,0))
        for i in range(4):
            a=i*1.52
            o=box('Curved jar fragment',(.34*math.cos(a),.34*math.sin(a),.26),(.21,.12,.11),mat)
            o.rotation_euler=(.16,.18,a)


scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=72
scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=2
scene.world=bpy.data.worlds.new('Daylight');scene.world.color=(.43,.46,.50)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=384 if kind=='camp' else 288
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.quality=92
focus=Vector((0,0,.86))
bpy.ops.object.camera_add(location=focus+Vector((5,-5,8.01784)))
cam=bpy.context.object;cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=4.8 if kind=='camp' else 3.6;scene.camera=cam
light('Warm window',(-3,-5,7),680,4,(1,.91,.78))
light('Sky fill',(4,-1,4),265,3,(.80,.91,1))
light('Rim light',(-1,4,5),420,3,(1,.90,.73))
permanent=set(scene.objects)
for lv in map(int,levels or range(16)):
    if not lv:ruins(kind)
    elif kind=='camp':tent(lv)
    else:storage(kind,lv)
    suffix=str((lv-1)//3+1)+('', '_v2','_v3')[(lv-1)%3] if lv else 'rubble'
    scene.render.filepath=str(out/f'b_{kind}_{suffix}.webp')
    bpy.ops.render.render(write_still=True)
    for obj in list(scene.objects):
        if obj not in permanent:bpy.data.objects.remove(obj,do_unlink=True)
    bpy.ops.outliner.orphans_purge(do_recursive=True)
