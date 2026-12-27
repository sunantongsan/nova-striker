"""blender -b -t 2 -P render_sky_and_chili.py -- OUTPUT watergun|chili [LEVEL ...].

Cells 0-15 turn clockwise on the map, 16 holds the fixed base, 17 the ruin,
and 18 the assembled portrait used by Construction and the unlock dialog.
Add --upgrades to bake the installed head and the incoming accessory at the home facing.
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from duck_mesh import cylinder, light, oval, paint, pipe, ring
from paint_village import palette

out, kind, *levels = sys.argv[sys.argv.index('--') + 1:]
upgrades = '--upgrades' in levels
if upgrades:
    levels.remove('--upgrades')
out = Path(out).resolve()
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
tau = math.tau
cell = 160
sea = '60CDD6 40B8DF 669FE1 35BAAC 469CD6 798BDE 279CC0 527AD5 8972CC 219E99 217BAF 575BB6 497FAD 6454AB 4354A2'.split()
spice = 'EF7550 E65543 D95269 ED7840 DA4936 C04561 EE6647 CD4348 B64672 EE733A CB404B AD3E68 DA5137 B1394B 9D3964'.split()
cream, ink, gold, tangerine = map(paint, ('FFF4D8','233952','FFCD67','FA9137'))
aqua, foam, lagoon = map(paint, ('35BFC6','A7FAEB','185878'))
leaf, lime, ember = map(paint, ('35944D','A8DC58','FFBD3F'))


def form(name, sections, mat):
    """Loft oval sections along X. Subdivision rounds the cheeks and tapered tips."""
    verts = []
    faces = []
    sides = 16
    for x,y,z,width,height in sections:
        for i in range(sides):
            a = tau*i/sides
            verts.append((x, y+width*math.cos(a), z+height*math.sin(a)))
    faces.append(tuple(reversed(range(sides))))
    for j in range(len(sections)-1):
        for i in range(sides):
            p=j*sides+i
            q=j*sides+(i+1)%sides
            faces.append((p,q,q+sides,p+sides))
    faces.append(tuple(range(len(verts)-sides,len(verts))))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(mat)
    for f in mesh.polygons: f.use_smooth=True
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    sub=obj.modifiers.new('Soft silhouette','SUBSURF')
    sub.levels=sub.render_levels=2
    return obj


def disk(name, p, axis, r, h, mat):
    ob = cylinder(name,p,r,h,mat,32,bevel=.012)
    ob.rotation_euler = Vector(axis).to_track_quat('Z','Y').to_euler()
    return ob


def foot(water,tier,step,body):
    rim = foam if water else gold
    cylinder('Underframe',(0,0,.12),.94 if water else .77,.20,lagoon if water else ink,8,bevel=.06)
    if water:
        cylinder('Enamel piping',(0,0,.215),.92,.10,rim,8)
    else:
        for i in range(4):
            a=(i+.5)*tau/4
            oval('Pot foot',(.68*math.cos(a),.68*math.sin(a),.145),(.22,.20,.144),gold)
    oval('Float chamber' if water else 'Iron cooker',(0,0,.34),(.85,.85,.30),body)
    ring('Raised rim',(0,0,.43),.79,.077,rim)
    if water:
        for j in range(4):
            a=tau*j/4
            for band in range(step+1):
                aa=a+(band-step*.5)*.155
                p=(.79*math.cos(aa),.79*math.sin(aa),.435)
                ob=oval('Life ring binding',p,(.105,.079,.087),tangerine)
                ob.rotation_euler.z=aa
        if tier>=2:
            for y in (-.73,.73):
                oval('Side float',(0,y,.37),(.46,.195,.16),cream)
    else:
        for side in (-1,1):
            pipe('Copper pot handle',[(x,side*y,z) for x,y,z in
                 [(-.26,.67,.43),(-.30,1.00,.55),(0,1.13,.63),(.30,1.00,.55),(.26,.67,.43)]],.057,gold)
        for j in range(8):
            a=j*tau/8
            pos=(.835*math.cos(a),.835*math.sin(a),.33)
            ob=oval('Firebox window',pos,(.070,.14,.094),ink)
            ob.rotation_euler.z=a
            ob=oval('Glowing coal',(.879*math.cos(a),.879*math.sin(a),.34),(.049,.085,.069),ember)
            ob.rotation_euler.z=a
    cylinder('Swivel seat',(0,0,.56),.61,.17,lagoon if water else ink)
    ring('Bearing',(0,0,.63),.53,.067,gold)


def face(z,water):
    for s in (-1,1):
        oval('Ivory eye',(.28,s*.371,z+.145),(.141,.078,.141),cream)
        oval('Pupil',(.31,s*.427,z+.159),(.079,.035,.095),ink)
        oval('Catchlight',(.334,s*.449,z+.193),(.029,.017,.032),cream)
        oval('Cheek',(.18,s*.397,z-.045),(.10,.041,.043),tangerine if water else gold)


def whale(tier,step,lv,body):
    z=1.04+.025*tier
    # A white underbelly below the turquoise back reads even at base zoom.
    oval('Cloud belly',(-.065,0,z-.106),(.65,.38,.29),cream)
    oval('Whale back',(-.06,0,z+.015),(.68,.425,.38),body)
    face(z,True)
    for s in (-1,1):
        fin=[(-.96-.04*step,s*(.55+.05*tier),z+.31,.021,.028),
             (-.82,s*.36,z+.26,.18,.11),(-.69,s*.15,z+.19,.16,.11),
             (-.58,0,z+.10,.124,.12)]
        form('Forked fluke',fin,body)
        form('Swimming fin',[(-.50-.035*step,s*(.58+.04*tier),z+.02,.018,.014),
             (-.29,s*.53,z-.032,.139,.077),(-.035,s*.406,z-.047,.138,.10),
             (.09,s*.35,z-.09,.065,.06)],foam)
    tip=Vector((.935+.049*tier+.025*step,0,z+.43+.065*tier+.035*step))
    start=Vector((.37,0,z+.047))
    axis=(tip-start).normalized()
    for frac,rad,depth,mat in [(0.21,.242,.23,body),(.41,.202,.19,gold),(.60,.167,.21,foam),
                               (.79,.145,.18,body),(.99,.156,.10,gold)]:
        disk('Telescoping spout',start.lerp(tip,frac),axis,rad,depth,mat)
    disk('Nozzle well',tip+axis*.055,axis,.109,.015,lagoon)
    disk('Water core',tip+axis*.064,axis,.065,.016,aqua)
    # The dorsal crest grows through three silhouettes within every color family.
    for i in range(1+step):
        x=-.17-i*.16
        ob=oval('Foam crest',(x,0,z+.36-i*.062),(.08,.073,.122+.047*step+.023*tier),foam)
        ob.rotation_euler.y=-.42
        ob['crest_index']=i
    if tier>=1:
        for s in (-1,1):
            oval('Pressure flask',(-.39,s*.29,z+.19),(.215,.123,.19),aqua)
            ring('Flask collar',(-.39,s*.29,z+.29),.104,.026,gold)
    if tier>=2:
        for s in (-1,1):
            ob=oval('Flight vane',(-.54,s*.20,z+.37),(.104,.08,.265+.029*tier),cream)
            ob.rotation_euler.y=-.58
    if tier>=3:
        ring('Crown band',(-.17,0,z+.39),.205,.044,gold)
        for j in range(5):
            a=j*tau/5
            oval('Crown pearl',(-.17+.18*math.cos(a),.18*math.sin(a),z+.49),(.054,.052,.091),gold)
    if tier==4:
        for s in (-1,1):
            form('Aurora wing',[(-.81,s*.62,z+.53,.014,.016),(-.62,s*.52,z+.35,.105,.125),
                 (-.42,s*.34,z+.23,.102,.14),(-.28,s*.29,z+.22,.046,.06)],gold)


def dragon(tier,step,lv,body):
    z=1.09+.02*tier
    # The curved pepper is the whole head, with a green calyx at the tail.
    form('Curled pepper',[(-.97,0,z+.56,.012,.014),(-.82,0,z+.36,.10,.13),
         (-.68,0,z+.05,.21,.23),(-.42,0,z-.04,.36,.30),
         (.03,0,z,.45,.40),(.32,0,z+.05,.43,.35),(.52,0,z+.10,.31,.23)],body)
    face(z,False)
    oval('Lower jaw',(.61,0,z+.024),(.35,.27,.135),gold)
    oval('Smiling mouth',(.66,0,z+.096),(.30,.26,.102),ink)
    oval('Pepper snout',(.65,0,z+.185),(.343,.29,.163),body)
    for s in (-1,1):
        oval('Nostril',(.876,s*.117,z+.265),(.065,.053,.034),ink)
        oval('Tiny fang',(.78,s*.215,z+.085),(.034,.033,.060),cream)
        for i in range(1+step):
            ob=oval('Leaf ruff',(-.25-i*.14,s*.33,z+.15+i*.031),(.095,.094,.19+.024*tier),lime if i%2==0 else leaf)
            ob.rotation_euler.y=-.77
            ob['ruff_index']=i
    # Puffy toque and colorful scarf keep the cook visible from behind.
    hat=z+.36
    cylinder('Toque band',(-.04,0,hat+.04),.194,.17,cream)
    ring('Hat ribbon',(-.04,0,hat+.008),.184,.026,leaf)
    for j in range(5):
        a=j*tau/5
        oval('Toque puff',(-.04+.126*math.cos(a),.126*math.sin(a),hat+.178),
             (.12,.12,.119+.025*step),cream)
    oval('Toque crown',(-.04,0,hat+.21),(.154,.15,.118+.035*step),cream)
    for i in range(2+tier):
        a=(i/(1+tier)-.5)*1.9
        form('Pepper calyx',[(-.96-.025*step,.25*math.sin(a),z+.61+.16*math.cos(a),.012,.012),
          (-.87,.20*math.sin(a),z+.51+.079*math.cos(a),.083,.066),
          (-.73,.08*math.sin(a),z+.36,.072,.081)],leaf if i%2 else lime)
    if tier>=1:
        for s in (-1,1):
            ob=oval('Ginger horn',(.15,s*.265,z+.355),(.073,.070,.14+.028*tier),gold)
            ob.rotation_euler.y=-.38
    if tier>=2:
        for s in (-1,1):
            form('Dragon wing',[(-.74,s*(.57+.05*tier),z+.50+.06*step,.014,.016),
                 (-.54,s*.55,z+.26,.12,.17),(-.34,s*.48,z+.14,.134,.19),
                 (-.17,s*.35,z+.05,.072,.09)],body)
            pipe('Golden wing edge',[(-.71,s*(.55+.05*tier),z+.49+.06*step),
                 (-.47,s*.54,z+.29),(-.20,s*.37,z+.14)],.032,gold)
    if tier>=3:
        for i in range(3):
            oval('Golden back scale',(-.37-i*.124,0,z+.28+i*.065),(.068,.069,.11),gold)
    if tier==4:
        for s in (-1,1):
            pipe('Curling whisker',[(.76,s*.21,z+.20),(.67,s*.42,z+.16),(.46,s*.49,z+.30),(.48,s*.47,z+.36)],.030,gold)


def ruin(water,body):
    cylinder('Cracked sill',(0,0,.10),.91,.15,ink,8)
    ob=ring('Fallen rim',(0,0,.20),.59,.085,body)
    ob.rotation_euler.y=.15
    for j in range(4):
        a=j*tau/4
        oval('Glazed fragments',(.56*math.cos(a),.53*math.sin(a),.19),(.22,.145,.094),body)
    if water:
        disk('Broken nozzle',(.16,-.18,.25),(1,-.6,.2),.15,.41,gold)
    else:
        oval('Lost toque',(.14,-.28,.25),(.21,.20,.12),cream)


scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=32
scene.cycles.use_denoising=False
scene.cycles.max_bounces=3
scene.world=bpy.data.worlds.new('Daylight')
scene.world.color=(.28,.32,.39)
scene.view_settings.view_transform='AgX'
scene.view_settings.exposure=-.55
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=cell
scene.render.resolution_percentage=150
scene.render.image_settings.file_format='PNG'
focus=Vector((0,0,1.12))
bpy.ops.object.camera_add(location=focus+Vector((5,-5,8.01784)))
cam=bpy.context.object
cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=3.30
scene.camera=cam
light('Daylight softbox',(-3,-5,7),850,4,(1,.94,.86))
light('Cool fill',(4,-1,4),300,3,(.84,.94,1))
light('Rim',(-1,4,5),540,3,(1,.90,.77))
permanent=set(scene.objects)


def render_frame(folder,index):
    path=Path(folder)/f'{index}.png'
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
    with Image.open(path) as im:
        frame=im.convert('RGBA').resize((cell,cell),Image.Resampling.LANCZOS)
    bounds=frame.getchannel('A').getbbox()
    assert bounds and min(bounds[:2])>0 and max(bounds[2:])<cell,(kind,index,bounds)
    return frame


def clear_model():
    for obj in list(scene.objects):
        if obj not in permanent:
            bpy.data.objects.remove(obj,do_unlink=True)
    bpy.ops.outliner.orphans_purge(do_recursive=True)


def upgrade_cells(folder, parts, water, tier, step):
    if step:
        key = 'crest_index' if water else 'ruff_index'
        incoming = {obj for obj in parts if obj.get(key) == step}
    else:
        names = ({1:('Pressure flask','Flask collar'), 2:('Flight vane',),
                  3:('Crown band','Crown pearl'), 4:('Aurora wing',)} if water else
                 {1:('Ginger horn',), 2:('Dragon wing','Golden wing edge'),
                  3:('Golden back scale',), 4:('Curling whisker',)})[tier]
        incoming = {obj for obj in parts if obj.name.split('.')[0] in names}
    if not incoming:
        raise ValueError('Missing modeled upgrade detail')
    for col, visible in enumerate((parts-incoming, incoming)):
        for obj in parts:
            obj.hide_render = obj not in visible
        yield render_frame(folder,col)


if upgrades:
    upgrade_sheet = Image.new('RGBA',(cell*2,cell*14))
for level in map(int,levels or range(2 if upgrades else 1,16)):
    tier,step=divmod(level-1,3)
    water=kind=='watergun'
    body=paint((sea if water else spice)[level-1])
    with tempfile.TemporaryDirectory() as folder:
        sheet=Image.new('RGBA',(cell*5,cell*4))
        if not upgrades:
            foot(water,tier,step,body)
            base=render_frame(folder,16)
            sheet.paste(base,(cell,3*cell))
            clear_model()
        (whale if water else dragon)(tier,step,level,body)
        parts=set(scene.objects)-permanent
        pivot=bpy.data.objects.new('Rotating head',None)
        scene.collection.objects.link(pivot)
        for part in parts: part.parent=pivot
        if upgrades:
            pivot.rotation_euler.z=-15*tau/16
            fixed, accessory = upgrade_cells(folder,parts,water,tier,step)
            def production_color(frame):
                colored = frame.convert('RGB').filter(palette(kind))
                colored.putalpha(frame.getchannel('A'))
                return colored
            # Preserve the shipped outlines and colors outside the footprint of the accessory.
            with Image.open(out/f'{kind}_crew_{level:02}.webp') as original:
                head = original.crop((0,3*cell,cell,4*cell)).convert('RGBA')
            fixed = Image.composite(production_color(fixed),head,accessory.getchannel('A'))
            upgrade_sheet.paste(fixed,(0,(level-2)*cell))
            upgrade_sheet.paste(production_color(accessory),(cell,(level-2)*cell))
            clear_model()
            continue
        for direction in range(16):
            pivot.rotation_euler.z=-direction*tau/16
            frame=render_frame(folder,direction)
            sheet.paste(frame,(direction%5*cell,direction//5*cell))
            if direction==15:
                sheet.paste(Image.alpha_composite(base,frame),(3*cell,3*cell))
        clear_model()
        ruin(water,body)
        sheet.paste(render_frame(folder,17),(2*cell,3*cell))
        clear_model()
        sheet.save(out/f'{kind}_crew_{level:02}.webp',quality=87,method=5)

if upgrades:
    upgrade_sheet.save(out/f'upgrade_{kind}.webp',quality=90,method=5)
