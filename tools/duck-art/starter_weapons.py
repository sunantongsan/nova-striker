"""Three starter weapons for assembled ducks: 90 melon seed gun, 91 flying chopsticks, 92 giant fork.
python3 starter_weapons.py bake  path/to/build_duck.py OUT    -> OUT/maker.blend for maker_poses.py + maker_bake.cpp (layers 40-42, packed as one maker_90.webp)
python3 starter_weapons.py icons path/to/build_duck.py OUT    -> OUT/kit_starter.webp, three 208x176 cells
"""
import sys,math,re
from pathlib import Path
mode,src,out=sys.argv[1:4];Path(out).mkdir(parents=True,exist_ok=True)
text=Path(__file__).with_name('bake_maker.py').read_text().split("if 'forge' in sys.argv:\n    exec(")[0]
new='''
def parcels(ball,block,drum,emblem,color):
    global layer
    from mathutils import Matrix
    seen=[len(parts)];x=.369
    def use(n):
        global layer
        layer=n;seen[0]=len(parts)
    def tag():
        for i in range(seen[0],len(parts)):parts[i]=(parts[i][0],'weapon')
    def ring(p,R,r,c,rot=(90,0,0)):
        bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=28,minor_segments=10,location=p)
        o=bpy.context.object;o.rotation_euler=[math.radians(i) for i in rot];finish(o,color(c),'weapon',0)
    def spike(p,r1,r2,d,c,rot):cone(p,r1,r2,d,color(c),'weapon',rot,0)
    # 40 melon seed gun: striped melon on a fat green barrel, red flesh and black seeds in the muzzle
    use(40);block((x,-.13,.45),(.1,.11,.2),'oak',.02);block((x,-.19,.53),(.17,.28,.13),'hide',.045)
    drum((x,-.42,.56),.105,.34,'melon');ring((x,-.3,.56),.105,.022,'rind');ring((x,-.43,.56),.105,.022,'rind')
    ring((x,-.6,.56),.135,.042,'melon');ring((x,-.625,.56),.115,.022,'cream');drum((x,-.6,.56),.112,.05,'red')
    for a in range(0,360,72):
        t=math.radians(a+18);ball((x+math.cos(t)*.066,-.632,.56+math.sin(t)*.066),(.016,.012,.024),'coal')
    ball((x,-.24,.76),(.175,.19,.165),'melon')
    for a in range(0,180,36):ring((x,-.24,.76),.168,.017,'rind',(90,0,a))
    drum((x,-.24,.935),.018,.06,'oak',(0,12,0));tag()
    # 41 flying chopsticks: a red lacquer crossbow with a pair ready to go
    use(41);block((x,-.13,.45),(.1,.11,.2),'red',.02);block((x,-.27,.53),(.15,.44,.11),'red',.04)
    block((x,-.27,.592),(.05,.42,.02),'gold',.008)
    for s in (-1,1):
        block((x+s*.13,-.43,.55),(.24,.075,.075),'gold',.03,(0,0,s*22));ball((x+s*.25,-.375,.55),(.05,.05,.05),'red')
        spike((x+s*.045,-.5,.64),.024,.040,.78,'sand',(-90,0,s*1.5))
        for y,c in ((-.17,'red'),(-.235,'gold'),(-.3,'red')):drum((x+s*.045,y,.64),.045,.05,c)
        ball((x+s*.045,-.125,.64),(.042,.03,.042),'red')
    tag()
    # 42 giant fork: far too big for a duck, so it is carried head up and stays in view from every side
    use(42);drum((x,-.26,.53),.052,.86,'oak');ball((x,.18,.53),(.08,.07,.08),'gold')
    for y in (-.1,-.42):ring((x,y,.53),.056,.02,'red')
    ring((x,-.66,.53),.075,.03,'gold');spike((x,-.74,.535),.06,.11,.16,'silver',(90,0,0))
    block((x,-.84,.54),(.60,.15,.085),'silver',.035)
    for i in range(4):
        xx=x-.2325+i*.155;block((xx,-1.03,.55),(.082,.32,.07),'silver',.026);spike((xx,-1.235,.55),.041,.008,.12,'silver',(90,0,0))
    bpy.context.view_layer.update()
    pivot=Matrix.Translation((x,-.19,.5))@Matrix.Rotation(math.radians(-50),4,'X')@Matrix.Rotation(math.radians(62),4,'Y')@Matrix.Scale(.86,4)@Matrix.Translation((-x,.19,-.5))
    for o,_ in parts[seen[0]:]:o.matrix_world=pivot@o.matrix_world
    tag()
'''
text=text.replace('def fortifications():',new+'\ndef fortifications():',1)
sys.argv=['x','--','sling',src,out]
g={'__name__':'starters'};exec(compile(text,'bake_maker.py','exec'),g)
code=g['source'].replace('# ---------- armature ----------','accessories()\n# ---------- armature ----------')
if mode=='icons':code=code.split('# ---------- armature ----------')[0]
exec(compile(code,src,'exec'),g)
import bpy
if mode=='bake':bpy.ops.wm.save_as_mainfile(filepath=out+'/maker.blend');sys.exit()
from mathutils import Vector
from PIL import Image
scn=bpy.context.scene;scn.render.engine='CYCLES';scn.cycles.samples=48;scn.cycles.use_denoising=True
scn.render.film_transparent=True;scn.render.resolution_x,scn.render.resolution_y=416,352;scn.view_settings.view_transform='Standard'
for m in bpy.data.materials:
    if m.name.startswith('part'):
        b=m.node_tree.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.3;b.inputs['Coat Weight'].default_value=.35
w=bpy.data.worlds.new('w');scn.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.86,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.65
def sun(rot,e,c):
    l=bpy.data.lights.new('s','SUN');l.energy=e;l.color=c;l.angle=.3;o=bpy.data.objects.new('s',l);o.rotation_euler=[math.radians(i) for i in rot];scn.collection.objects.link(o)
sun((42,-14,28),3.1,(1,.95,.86));sun((70,0,-120),1.2,(.75,.88,1))
cam=bpy.data.cameras.new('c');cam.type='ORTHO';eye=bpy.data.objects.new('c',cam);scn.collection.objects.link(eye);scn.camera=eye
sheet=Image.new('RGBA',(208*3,176))
for n in (40,41,42):
    pts=[]
    for o in bpy.data.objects:
        if o.type!='MESH':continue
        on=bool(o.data.materials) and o.data.materials[0].name.startswith('part%d_'%n);o.hide_render=not on
        if on:pts+=[o.matrix_world@v.co for v in o.data.vertices]
    eye.rotation_euler=[math.radians(i) for i in ((64,0,52) if n==40 else (48,0,48) if n==41 else (64,0,52))];bpy.context.view_layer.update();q=eye.rotation_euler.to_matrix()
    loc=[q.transposed()@p for p in pts];lo=[min(p[i] for p in loc) for i in range(3)];hi=[max(p[i] for p in loc) for i in range(3)]
    cam.ortho_scale=max(hi[0]-lo[0],(hi[1]-lo[1])*416/352)*1.08
    eye.location=q@Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,hi[2]+3))
    f=out+'/i%d.png'%n;scn.render.filepath=f;bpy.ops.render.render(write_still=True)
    sheet.paste(Image.open(f).convert('RGBA').resize((208,176),3),((n-40)*208,0))
sheet.save(out+'/kit_starter.webp',quality=90);sheet.save(out+'/kit_starter.png')
