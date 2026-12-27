"""python3 render_part_icons.py path/to/build_duck.py out.webp [new]   Shop pictures (cells of 208 x 176, five across): parts 20-38, or 40-69 with "new"."""
import sys,re,math,runpy,tempfile,os
from pathlib import Path
src,dest=sys.argv[1:3];NEW='new' in sys.argv[3:]
text=Path(__file__).with_name('bake_maker.py').read_text().split("if 'forge' in sys.argv:\n    exec(")[0]
sys.argv=['x','--','sling',src,'/tmp']
g={'__name__':'icons'};exec(compile(text,'bake_maker.py','exec'),g)
code=g['source'].replace('# ---------- armature ----------','accessories()\n# ---------- armature ----------').split('# ---------- armature ----------')[0]
exec(compile(code,src,'exec'),g)
import bpy
from mathutils import Vector
from PIL import Image
scn=bpy.context.scene;scn.render.engine='CYCLES';scn.cycles.samples=40;scn.cycles.use_denoising=True
scn.render.film_transparent=True;scn.render.resolution_x,scn.render.resolution_y=416,352;scn.view_settings.view_transform='Standard'
for m in bpy.data.materials:
    if m.name.startswith('part'):
        b=m.node_tree.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.3;b.inputs['Coat Weight'].default_value=.35
w=bpy.data.worlds.new('w');scn.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.86,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.65
def sun(rot,e,c):
    l=bpy.data.lights.new('s','SUN');l.energy=e;l.color=c;l.angle=.3;o=bpy.data.objects.new('s',l);o.rotation_euler=[math.radians(i) for i in rot];scn.collection.objects.link(o)
sun((42,-14,28),3.1,(1,.95,.86));sun((70,0,-120),1.2,(.75,.88,1))
cam=bpy.data.cameras.new('c');cam.type='ORTHO';eye=bpy.data.objects.new('c',cam);scn.collection.objects.link(eye);scn.camera=eye
LIST=[*range(40,49),*range(50,59),*range(60,70)] if NEW else list(range(20,39))
sheet=Image.new('RGBA',(208*5,176*(6 if NEW else 4)))
for n in LIST:
    pts=[]
    for o in bpy.data.objects:
        if o.type!='MESH':continue
        on=bool(o.data.materials) and o.data.materials[0].name.startswith('part%d_'%n);o.hide_render=not on
        if on:pts+=[o.matrix_world@v.co for v in o.data.vertices]
    turn={1:(64,0,52),3:(70,0,28),0:(72,0,28)}.get(1 if n<30 else 3 if n<36 else 0)
    if 36<=n<40 or 56<=n<59:turn=(72,0,152)
    elif 40<=n<49:turn=(64,0,52)
    elif n>=50:turn=(62,0,28)
    eye.rotation_euler=[math.radians(i) for i in turn];bpy.context.view_layer.update();q=eye.rotation_euler.to_matrix()
    loc=[q.transposed()@p for p in pts];lo=[min(p[i] for p in loc) for i in range(3)];hi=[max(p[i] for p in loc) for i in range(3)]
    cam.ortho_scale=max(hi[0]-lo[0],(hi[1]-lo[1])*416/352)*1.08
    eye.location=q@Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,hi[2]+3))
    f=tempfile.mktemp('.png');scn.render.filepath=f;bpy.ops.render.render(write_still=True)
    i=LIST.index(n);sheet.paste(Image.open(f).convert('RGBA').resize((208,176),3),(i%5*208,i//5*176));os.remove(f)
sheet.save(dest,quality=90)
