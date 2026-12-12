"""blender -b -t 3 -P render_workshop_lab.py -- OUTPUT workshop|lab [LEVEL ...]"""
import math
import sys
import tempfile
from pathlib import Path
import bpy
from mathutils import Vector
from PIL import Image, ImageEnhance

sys.path.insert(0, str(Path(__file__).resolve().parent))
from duck_mesh import box, cylinder, light, oval, paint, pipe, ring

out, kind, *levels = sys.argv[sys.argv.index('--')+1:]
out=Path(out).resolve()
out.mkdir(parents=True,exist_ok=True)
pi=math.pi



def beam(name,a,b,width,depth,material):
    vec=Vector(b)-Vector(a)
    obj=box(name,(Vector(a)+Vector(b))/2,(width,depth,vec.length),material,.018)
    obj.rotation_euler=vec.to_track_quat('Z','Y').to_euler()
    return obj


def disc(name,p,r,depth,material,rot=(0,0,0)):
    return cylinder(name,p,r,depth,material,32,rot,.012)


def carpenter():
    x,y=-.38,-.65
    oval('Indigo work coat',(x,y,.58),(.225,.18,.24),blue)
    oval('Duck cheek',(x,y-.01,.87),(.222,.192,.208),yellow)
    oval('Orange bill',(x,y-.177,.836),(.14,.097,.049),orange)
    for dx in [-.089,.089]:
        oval('Eye',(x+dx,y-.17,.91),(.027,.022,.034),ink)
    ring('Indigo headband',(x,y,.961),.187,.029,blue)
    for sign in [-1,1]:
        oval('Wing',(x+sign*.18,y-.06,.64),(.093,.095,.135),yellow)


def workshop(level):
    tier,trim=divmod(level-1,3)
    box('Stone shoes',(0,0,.09),(1.89,1.83,.18),jade,.10)
    box('Timber platform',(0,0,.20),(1.82,1.76,.15),oak,.055)
    base=set(bpy.context.scene.objects)
    box('Back wall',(0,.61,.77),(1.51,.14,1.03),cream)
    box('Side wall',(.69,.02,.67),(.11,1.22,.79),cream)
    for x in (-.73,.73):
        for y in (-.63,.63):
            box('Joinery post',(x,y,.84),(.13,.13,1.18),wood)
            box('Brass post shoe',(x,y,.32),(.16,.16,.12),brass)
    for i in range(7):
        box('Apron board',(.765,-.52+i*.16,.49),(.08,.14,.38),oak,.012)
    box('Workshop lintel',(0,-.61,1.32),(1.67,.17,.16),wood)
    for i in range(3):
        x=-.43+i*.28
        box('Noren curtain',(x,-.715,1.16),(.26,.047,.30),jade if i!=1 else mint,.025)
    for i in range(3):
        disc('Sawn timber',(.49,.59-i*.26,.34),.102,.45,wood,(0,pi/2,0))
        disc('End grain',(.724,.59-i*.26,.34),.071,.012,oak,(0,pi/2,0))
    carpenter()
    box('Workbench',(.20,-.69,.71),(.72,.43,.105),oak,.04)
    for x in (-.08,.48):
        for y in (-.82,-.56):box('Bench leg',(x,y,.47),(.09,.09,.43),wood,.017)
    before_roof=set(bpy.context.scene.objects)
    peak=1.68+.022*tier
    for side in [-1,1]:
        angle=math.atan2(peak-1.29,.87)
        roof=box('Roof fascia',(side*.45,.04,(peak+1.29)/2),(1.05,1.75,.09),cream,.045)
        roof.rotation_euler.y=side*angle
        for row in range(3):
            t=(row+.52)/3
            for col in range(6):
                tile=box('Clay shingle',(side*.91*t,-.66+col*.281,peak-(peak-1.29)*t+.055),
                         (.39,.287,.09),(coral,orange,coral)[(row+col)%3],.045)
                tile.rotation_euler.y=side*angle
    beam('Ridgepole',(0,-.87,peak+.07),(0,.95,peak+.07),.14,.15,brass)
    roof_parts=set(bpy.context.scene.objects)-before_roof
    # A carved mallet sign hangs perpendicular to the front so it reads from the map camera.
    beam('Hanging bracket',(.69,-.57,1.34),(.94,-.70,1.56),.07,.07,wood)
    box('Maker sign',(.88,-.72,1.25),(.33,.09,.35),jade,.06)
    beam('Mallet relief',(.79,-.783,1.15),(.94,-.783,1.32),.044,.035,cream)
    beam('Mallet cap',(.87,-.784,1.37),(.99,-.784,1.27),.07,.062,brass)
    before=set(bpy.context.scene.objects)
    if trim==0:
        beam('Mallet handle',(.02,-.75,.78),(.34,-.67,.81),.055,.056,wood)
        beam('Mallet head',(.31,-.80,.82),(.38,-.56,.85),.115+.013*tier,.12,brass)
    elif trim==1:
        box('Hand plane',(.2,-.69,.81),(.39,.145,.09),wood,.03)
        beam('Plane iron',(.19,-.69,.84),(.25,-.69,.96),.11,.044,blue)
    else:
        beam('Hand saw blade',(.01,-.73,.81),(.38,-.68,.94),.10,.032,blue)
        ring('Saw grip',(.40,-.68,.95),.07,.027,orange,(pi/2,0,0))
    return base,roof_parts,set(bpy.context.scene.objects)-before


def lab(level):
    tier,trim=divmod(level-1,3)
    disc('Porcelain foundation',(0,0,.11),1.01,.20,blue)
    disc('Brass footing',(0,0,.22),.96,.07,brass)
    base=set(bpy.context.scene.objects)
    cylinder('Observatory wall',(0,.09,.66),.77,.81,cream,12,bevel=.04)
    cylinder('Mint skirt',(0,.09,.39),.80,.19,jade,12,bevel=.025)
    for j in range(8):
        a=j*pi/4
        x,y=.766*math.cos(a),.09+.766*math.sin(a)
        o=box('Arched porthole bezel',(x,y,.77),(.105,.35,.34),brass,.068);o.rotation_euler.z=a
        o=box('Blue window',(x*1.047,.09+(y-.09)*1.047,.78),(.08,.268,.241),blue,.054);o.rotation_euler.z=a
        o=box('Window glint',(x*1.084,.09+(y-.09)*1.084,.825),(.033,.155,.034),mint,.01);o.rotation_euler.z=a
    before_roof=set(bpy.context.scene.objects)
    domez=1.02+.019*tier
    oval('Enamel observatory dome',(0,.09,domez),(.84,.84,.52),jade)
    ring('Dome seal',(0,.09,domez+.015),.835,.045,brass)
    for j in range(6):
        a=j*pi/3
        points=[(.84*math.cos(t)*math.cos(a),.09+.84*math.cos(t)*math.sin(a),domez+.525*math.sin(t)) for t in [i*pi/20 for i in range(11)]]
        pipe('Dome rib',points,.016,mint)
    disc('Antenna socket',(0,.09,domez+.52),.135,.105,brass)
    oval('Beacon crystal',(0,.09,domez+.70),(.13,.13,.20),glass)
    antenna=ring('Orbital antenna',(0,.09,domez+.68),.236,.025,brass,(.88,.44,0))
    roof_parts=set(bpy.context.scene.objects)-before_roof
    # A rotating display and reagent bench show what the laboratory makes.
    disc('Projector pedestal',(.46,-.61,.39),.33,.27,blue)
    disc('Projector bezel',(.46,-.61,.55),.35,.07,brass)
    disc('Projector glass',(.46,-.61,.597),.29,.035,mint)
    for i in range(2):
        x=-.58+i*.22;y=-.58-i*.10
        oval('Reagent bulb',(x,y,.46),(.154,.145,.165),(lilac,glass)[i])
        disc('Bottle neck',(x,y,.64),.062,.18,(lilac,glass)[i])
        disc('Bottle stopper',(x,y,.75),.081,.065,oak)
    before=set(bpy.context.scene.objects); x,y=.46,-.61
    kit=(level-1)%7
    if kit==0:
        for sign in (-1,1):
            beam('Sling fork',(x,y,.66),(x+sign*.18,y,.99),.067,.068,oak)
        pipe('Elastic',[(x-.18,y,.99),(x,y-.095,.91),(x+.18,y,.99)],.019,coral)
    elif kit==1:
        beam('Lookout stand',(x,y,.63),(x,y,.83),.12,.12,wood)
        beam('Telescope',(x-.18,y,.81),(x+.19,y,.99),.13,.135,blue)
        oval('Lens',(x+.18,y,.99),(.073,.079,.081),glass)
    elif kit==2:
        oval('Carrot barrel',(x,y,.80),(.21,.12,.12),orange)
        for sign in (-1,1):beam('Carrot leaves',(x-.14,y,.83),(x-.24,y+sign*.09,1.04),.07,.07,jade)
    elif kit==3:
        box('Toaster',(x,y,.76),(.36,.24,.25),coral,.057)
        box('Toast slice',(x,y,.905),(.245,.065,.15),oak,.035)
    elif kit==4:
        oval('Whale',(x,y,.80),(.23,.138,.14),blue)
        oval('Tail',(x-.20,y,.91),(.08,.19,.05),glass)
        oval('Eye',(x+.10,y-.121,.84),(.029,.021,.029),ink)
    elif kit==5:
        oval('Pepper',(x,y,.80),(.21,.135,.14),coral)
        beam('Pepper stem',(x-.15,y,.84),(x-.20,y,.99),.06,.07,jade)
    else:
        disc('Burner',(x,y,.70),.13,.14,brass)
        oval('Torch flame',(x,y,.89),(.11,.10,.175),orange)
        oval('Flame tip',(x+.034,y,.99),(.063,.061,.12),yellow)
    return base,roof_parts,set(bpy.context.scene.objects)-before


def render(level, folder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global wood, oak, cream, brass, ink, jade, mint, blue, coral, orange, yellow, lilac, glass
    from duck_mesh import materials
    materials.clear()
    wood, oak, cream, brass, ink, jade, mint, blue, coral, orange, yellow, lilac, glass = map(paint,
        ('91553B','DEAF71','FFF0CE','F8BC54','273D58','278F86','A1EDDC','417EAC','E96850','FFA24B','FFDA62','A68ACB','72DDE0'))
    scene=bpy.context.scene
    scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.max_bounces=3
    scene.cycles.use_denoising=False
    scene.world=bpy.data.worlds.new('Studio');scene.world.color=(.4,.44,.50)
    scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.film_transparent=True
    scene.render.resolution_x=scene.render.resolution_y=320;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    target=Vector((0,0,.83))
    bpy.ops.object.camera_add(location=target+Vector((5,-5,8.01784)))
    camera=bpy.context.object;camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO';camera.data.ortho_scale=3.37;scene.camera=camera
    light('Honey softbox',(-3,-4,6),680,4,(1,.89,.77));light('Sky',(4,-2,4),350,3,(.78,.91,1))
    light('Rim',(-1,4,4),410,3,(1,.94,.79))
    fixed=set(scene.objects)
    base,roof,detail=(workshop if kind=='workshop' else lab)(level or 1)
    objects=set(scene.objects)-fixed
    stage,step=divmod(max(1,level)-1,3)
    suffix=str(stage+1)+('','_v2','_v3')[step] if level else 'rubble'
    def shot(visible):
        for obj in objects:obj.hide_render=obj not in visible
        scene.render.filepath=str(folder/'frame.png');bpy.ops.render.render(write_still=True)
        with Image.open(scene.render.filepath) as im:
            rgba=im.convert('RGBA')
        rgb=ImageEnhance.Color(rgba.convert('RGB')).enhance(1.27)
        rgb=ImageEnhance.Contrast(rgb).enhance(1.13);rgb.putalpha(rgba.getchannel('A'));return rgb
    if not level:
        for j in range(4):
            o=box('Fallen strut',((j-1.5)*.21,(-1)**j*.22,.26),(.82,.13,.11),wood if kind=='workshop' else jade)
            o.rotation_euler.z=.43*j;base.add(o)
        objects=set(scene.objects)-fixed
        visible=base
    else:visible=objects
    shot(visible).save(out/f'b_{kind}_{suffix}.webp',quality=92,method=4)
    if level:
        groups=(base,objects-base-roof,roof) if level==1 else (objects-detail,detail)
        sheet=Image.new('RGBA',(320*len(groups),320))
        for i,group in enumerate(groups):sheet.paste(shot(group),(320*i,0))
        sheet.save(out/f'assembly_{kind}_{level}.webp',quality=90,method=4)


with tempfile.TemporaryDirectory() as tmp:
    for level in map(int,levels or range(16)):
        render(level,Path(tmp))
