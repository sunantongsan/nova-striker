"""Bake the four inward-facing weld cycles and four walking directions: blender -b -P this_file -- OUTPUT_DIR."""
import json
import math
import sys
from pathlib import Path

from PIL import Image

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
from duck_mesh import box, cylinder, light, oval, paint, pipe

out = Path(sys.argv[sys.argv.index('--') + 1])
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.world = bpy.data.worlds.new('Daylight')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.72, .80, .95, 1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value = .48
scene.render.engine = 'CYCLES'
scene.cycles.samples = 52
scene.cycles.use_denoising = False
scene.render.film_transparent = True
cell = 144
scene.render.resolution_x = scene.render.resolution_y = cell
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'

yellow, orange, navy, jade, mint, leather, brass, rose, glass, shine, steel = [
    paint(c, metal) for c, metal in [('FFD02B',0),('FF8A21',0),('264F84',0),
    ('158D8B',.22),('A5F3CF',.12),('A65937',0),('FFCB57',.4),('E65A42',0),
    ('155377',.4),('6DE8FF',.28),('94B6C3',.5)]]

def joint(name, pos, parent=None):
    ob = bpy.data.objects.new(name, None)
    scene.collection.objects.link(ob)
    ob.parent = parent
    ob.location = pos
    return ob

def attach(ob, parent):
    ob.parent = parent
    return ob

body = joint('Weight over forward boot', (-.24, 0, .42))
head = joint('Visor nod', (.07, -.02, .94), body)
arm = joint('Torch sweep', (.04, -.32, .48), body)
feet = []
for side in (-1, 1):
    x = -.23 + .13 * -side
    foot = joint('Stepping foot', (x, side*.26, 0))
    feet.append((side, foot, x))
    attach(oval('Webbed work boot', (0, 0, .19), (.39,.23,.17), orange),foot)
    attach(oval('Trouser cuff', (-.07, -.03*side, .40), (.22,.20,.24), navy),foot)
attach(oval('Indigo work jacket', (0,0,.46), (.53,.46,.61), navy),body)
attach(oval('Leather apron', (.27,-.17,.42), (.36,.38,.46), leather),body)
attach(oval('Utility belt', (0,0,.20), (.53,.48,.13), leather),body)
attach(box('Brass buckle', (.23,-.43,.22), (.22,.09,.15), brass),body)
attach(box('Red tool satchel', (-.38,-.25,.25), (.29,.30,.31), rose,.07),body)
attach(oval('Tail feather', (-.50,.07,.46), (.32,.21,.16), yellow),body)
attach(oval('Golden duck', (0,0,.13), (.54,.49,.52), yellow),head)
attach(oval('Duck bill', (.43,-.28,.07), (.43,.33,.14), orange),head)
# Face the shield diagonally: enough cheek and bill remain visible in silhouette.
shield = joint('Enamel flip shield', (.27,-.36,.33), head)
shield.rotation_euler.z = math.radians(45)
shield.rotation_euler.x = -.58
attach(oval('Domed hard hat', (-.02,.04,.49), (.52,.49,.28), jade),head)
attach(oval('Cream crown stripe', (-.02,.035,.50), (.14,.50,.28), mint),head)
attach(oval('Hat brim', (.02,-.015,.40), (.60,.57,.085), mint),head)
attach(box('Welding mask rim', (0,-.10,0), (.84,.19,.43), brass,.095),shield)
attach(box('Blue glass', (0,-.203,.015), (.72,.085,.30), glass,.06),shield)
attach(box('Sky reflection', (-.10,-.252,.083), (.34,.018,.038), shine,.012),shield)
attach(oval('Shield hinge', (-.48,-.18,.36), (.086,.085,.090), brass),head)
attach(oval('Far wing', (.34,.15,.49), (.27,.25,.27), yellow),body)
attach(oval('Rolled sleeve', (.035,0,0), (.26,.20,.25), jade),arm)
wing = attach(oval('Working wing', (.25,-.035,-.035), (.34,.17,.16), yellow),arm)
wing.rotation_euler.y = -.14
attach(oval('Gauntlet', (.49,0,-.02), (.20,.17,.15), leather),arm)
attach(box('Insulated grip', (.60,.01,-.01), (.34,.15,.16), navy,.05),arm)
attach(box('Torch ferrule', (.81,.01,-.005), (.17,.12,.13), brass,.035),arm)
attach(box('Contact tip', (.965,.01,-.009), (.24,.066,.074), steel,.025),arm)
tip = joint('Arc origin', (1.085,.01,-.009),arm)
pipe('Coiled power lead', [(-.65,-.03,.42),(-.80,-.4,.14),(-.54,-.68,.095),(.03,-.64,.13),(.31,-.40,.79)],.035,navy)

root = joint('Ground pivot', (0,0,0))
for part in list(scene.objects):
    if part != root and part.parent is None:
        part.parent = root
        part.location.x += .23
target = Vector((0,0,1.0))
bpy.ops.object.camera_add(location=target+Vector((3,-8,9.6)))
camera = bpy.context.object
camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO'
camera.data.ortho_scale=2.78
scene.camera=camera
light('Warm softbox',(-3,-5,7),650,5,(1,.9,.76))
light('Cool bounce',(4,-2,5),420,4,(.76,.9,1))
light('Rim',(0,4,6),620,3,(1,.88,.65))
def projected(point):
    uv = world_to_camera_view(scene, camera, point)
    return [round(uv.x * cell), round((1 - uv.y) * cell)]

sheet = Image.new('RGBA', (cell*8, cell*8))
tips = []
for direction in range(8):
    walking = direction % 2 == 1
    root.rotation_euler.z = math.atan2(3,8) - direction*math.pi/4
    row = []
    for i in range(8):
        t = i*math.tau/8
        body.location.z = .42 + (.085*abs(math.sin(t)) if walking else 0)
        body.rotation_euler.y = .06 if walking else .16+.10*math.cos(t)
        head.rotation_euler.y = .04*math.sin(t) if walking else .08+.16*math.cos(t-.25)
        arm.rotation_euler.y = -.58+.1*math.cos(t) if walking else .02+.15*math.sin(t)
        arm.rotation_euler.z = .12*math.cos(t)
        for side, foot, x in feet:
            stride = side*math.sin(t) if walking else 0
            foot.location.x = x + .23 + .26*stride
            foot.location.z = .19*max(0, stride)
        bpy.context.view_layer.update()
        row.append(projected(tip.matrix_world.translation))
        scene.render.filepath = str(out/'pose.png')
        bpy.ops.render.render(write_still=True)
        with Image.open(scene.render.filepath) as image:
            sheet.paste(image.convert('RGBA'), (cell*i, cell*direction))
    if not walking:
        tips.append(row)
sheet.save(out/'welder_route.webp', quality=92, method=6)
(out/'anchors.json').write_text(json.dumps({'feet': projected(root.location), 'tips': tips}))
