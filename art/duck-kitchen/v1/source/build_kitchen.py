"""Duck Clans modular kitchen kit, original Blender source.
Usage: blender -b -t 8 -P build_kitchen.py -- OUTPUT_DIR
Z up, front -Y. Grid unit 1. Standard duck height 0.95; turret foundation 2x2.
GLBs export Y-up as standard glTF; embedded named mount nodes follow that transform.
"""
import bpy, math, json, sys, os, pathlib
from mathutils import Vector, Matrix
from math import sin,cos,pi,tau
OUT=pathlib.Path(sys.argv[sys.argv.index('--')+1]).resolve(); OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def mat(name,h,metal=0,rough=.42):
    m=bpy.data.materials.new(name);m.use_nodes=True
    rgb=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    rgb=[((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in rgb]
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    m.diffuse_color=(*rgb,1);return m
STEEL=mat('Brushed steel','C0D2DE',.48,.42); EDGE=mat('Polished steel','DBEBF1',.43,.34); DARK=mat('Charcoal enamel','364653',.2,.42)
RED=mat('Tomato enamel','E95F52',.05,.39); TEAL=mat('Mint enamel','40BBAE',.05,.36); BLUE=mat('Blue enamel','4E9DD9',.03,.38); YELLOW=mat('Butter yellow','FFD465',.05,.39); CREAM=mat('Ivory ceramic','FFF4DF',.03,.3); PINK=mat('Coral pink','F19AA0'); WOOD=mat('Honey wood','CD985E',0,.55); WOOD_D=mat('Warm wood','A46F44',0,.62); GREEN=mat('Pistachio','93C76B',0,.45); GOLD=mat('Warm brass','EBAE51',.45,.32); GLASS=mat('Frosted aqua plastic','A5DFE7',.15,.27); INK=mat('Deep blue','253646',0,.5); ORANGE=mat('Beak orange','F39C32',0,.38); DUCK=mat('Duck yellow','FFD344',0,.49); WHITE=mat('Eye cream','FFF9EF',0,.32); STONE=mat('Warm stone','ABB2B5',0,.7); STONE2=mat('Slate plinth','81939C',0,.65); GRASS=mat('Meadow','9FCC65',0,.7)
COL=None
def move(o):
    for c in list(o.users_collection): c.objects.unlink(o)
    COL.objects.link(o);return o
def finish(o,name,m,smooth=False,bevel=0):
    o.name=name;move(o);o.data.materials.append(m)
    if o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=smooth
        if bevel:
            b=o.modifiers.new('Rounded rim','BEVEL');b.width=bevel;b.segments=2;b.limit_method='ANGLE'
            w=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');w.keep_sharp=True
    return o
def box(name,p,size,m,b=.02,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot);o=bpy.context.object;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,name,m,False,min(b,min(size)*.35))
def sphere(name,p,scale,m,rot=(0,0,0),seg=12,rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=p,rotation=rot);o=bpy.context.object;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,name,m,True)
def cyl(name,p,r,h,m,rot=(0,0,0),seg=24,b=.01):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg,radius=r,depth=h,location=p,rotation=rot);return finish(bpy.context.object,name,m,True,min(b,h*.25,r*.25))
def rod(name,a,b,r,m,seg=24,bevel=.008):
    a,b=Vector(a),Vector(b);o=cyl(name,(a+b)/2,r,(b-a).length,m,b=bevel,seg=seg);o.rotation_mode='QUATERNION';o.rotation_quaternion=(b-a).to_track_quat('Z','Y');return o
def mesh(name,v,f,m,smooth=False):
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.validate();me.update();o=bpy.data.objects.new(name,me);COL.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=smooth
    return o
def lathe(name,profile,m,p=(0,0,0),seg=28):
    # Closed solid radial profile, including inner wall and floor for hollow vessels.
    v=[(max(r,.0001)*cos(tau*i/seg),max(r,.0001)*sin(tau*i/seg),z) for r,z in profile for i in range(seg)]
    f=[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for j in range(len(profile)-1) for i in range(seg)]
    f += [tuple(reversed(range(seg))),tuple(range((len(profile)-1)*seg,len(profile)*seg))]
    o=mesh(name,v,f,m,True);o.location=p;return o
def tube(name,pts,r,m,cyclic=False):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=4;cu.bevel_depth=r;cu.bevel_resolution=1;cu.use_fill_caps=True
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for q,p in zip(sp.bezier_points,pts):q.co=p;q.handle_left_type=q.handle_right_type='AUTO'
    sp.use_cyclic_u=cyclic
    o=bpy.data.objects.new(name,cu);COL.objects.link(o);cu.materials.append(m);return o
def ring(name,loc,R,r,m,rot=(0,0,0),seg=24,k=8):
    bpy.ops.mesh.primitive_torus_add(major_segments=seg,minor_segments=k,location=loc,rotation=rot,major_radius=R,minor_radius=r);return finish(bpy.context.object,name,m,True)
def handle(p=(0,-.29,.09),length=.40,m=WOOD):
    box('Rounded handle',p,(.105,length,.085),m,.032);cyl('Collar',(p[0],p[1]+length/2-.015,p[2]),.055,.07,STEEL,(pi/2,0,0),16)
def sidehandle(name,x,z,m=RED,y=0):
    sg=1 if x>0 else -1;tube(name,[(x,y-.13,z),(x+sg*.14,y-.12,z),(x+sg*.14,y+.12,z),(x,y+.13,z)],.037,m)
def cupbody(r,h,m,th=.031,base=.78):
    return lathe('Hollow ceramic body',[(0,.018),(r*base,.018),(r*base,.045),(r,h-.028),(r,h),(r-th,h),(r-th,h-.04),(r*base-th,.06),(0,.06)],m)
def spoon(m=STEEL,wood=False):
    # bowl lies in XY with scooped inner face
    o=lathe('Scoop',[(0,.025),(.105,.025),(.154,.06),(.165,.105),(.155,.115),(.140,.09),(.09,.05),(0,.048)],m,p=(0,.20,0),seg=24);o.scale.y=1.38
    handle((0,-.185,.067),.46,WOOD if wood else TEAL)
def fork():
    handle((0,-.20,.075),.48,RED);box('Fork neck',(0,.105,.08),(.11,.18,.045),STEEL,.014)
    box('Fork shoulder',(0,.207,.08),(.23,.09,.05),STEEL,.024)
    for i in range(4): box('Rounded tine',(-.085+i*.057,.32,.08),(.041,.19,.045),EDGE,.015)
def spatula(slotted=False):
    handle((0,-.23,.08),.48,TEAL if slotted else RED);rod('Steel shank',(0,-.02,.08),(0,.16,.065),.041,STEEL)
    if not slotted: box('Broad rounded turner',(0,.24,.065),(.30,.31,.057),STEEL,.04)
    else:
        for x in (-.13,-.045,.045,.13):box('Turner slat',(x,.24,.065),(.047,.30,.055),STEEL,.014)
        for y in (.10,.38):box('Rounded rim',(0,y,.065),(.30,.055,.055),EDGE,.016)
def ladle():
    handle((0,-.25,.09),.50,RED);rod('Neck',(0,-.035,.10),(0,.15,.13),.035,STEEL)
    lathe('Deep ladle scoop',[(0,.015),(.075,.025),(.14,.065),(.16,.115),(.165,.155),(.15,.155),(.139,.10),(.068,.04),(0,.04)],STEEL,p=(0,.23,0),seg=28)
def whisk():
    handle((0,-.25,.07),.42,TEAL)
    for a in (0,pi/3,2*pi/3):
        k=.13*cos(a);z=.13*sin(a);tube('Wire loop',[(0,-.035,.09),(k,.15,.12+z),(k,.31,.12+z),(0,.39,.12),(-k,.31,.12-z),(-k,.15,.12-z),(0,-.035,.09)],.014,EDGE)
def tongs():
    ring('Hinge',(0,-.29,.07),.055,.014,EDGE)
    for k in (-1,1):
        tube('Tong arm',[(0,-.25,.07),(k*.11,-.06,.07),(k*.145,.17,.07),(k*.10,.36,.07)],.035,STEEL)
        sphere('Silicone tip',(k*.10,.36,.07),(.085,.14,.045),RED)
def rolling():
    cyl('Rolling barrel',(0,0,.13),.14,.49,WOOD,(pi/2,0,0),24,.02)
    for k in (-1,1):
        rod('Axle',(0,k*.23,.13),(0,k*.40,.13),.045,WOOD_D);cyl('Rounded handle',(0,k*.36,.13),.066,.18,RED,(pi/2,0,0),20,.02)
def board():
    box('Wood board',(0,0,.055),(.50,.70,.11),WOOD,.035)
    for x in (-.15,-.05,.05,.15):box('Subtle wood strip',(x,0,.113),(.008,.56,.004),WOOD_D,.001)
    ring('Hanging loop',(0,.28,.119),.045,.009,WOOD_D)
def pan():
    lathe('Hollow pan',[(0,.025),(.245,.025),(.27,.052),(.30,.105),(.298,.135),(.28,.135),(.265,.065),(0,.065)],DARK,p=(0,.10,0))
    ring('Steel lip',(0,.10,.128),.288,.014,EDGE);rod('Stem',(0,-.17,.11),(0,-.28,.11),.045,STEEL);handle((0,-.39,.11),.28,RED)
def stockpot():
    cupbody(.28,.29,STEEL,base=.94);ring('Rolled rim',(0,0,.29),.28,.014,EDGE)
    for k in (-1,1):sidehandle('Side handle',k*.275,.21,RED)
def lid():
    lathe('Domed lid',[(0,.035),(.26,.035),(.28,.051),(.27,.07),(.20,.115),(.08,.14),(0,.144)],STEEL)
    ring('Lid rim',(0,0,.048),.274,.015,EDGE);sphere('Knob',(0,0,.184),(.081,.055,.045),TEAL)
def bowl():
    cupbody(.29,.24,CREAM,base=.45);ring('Color rim',(0,0,.24),.29,.015,TEAL);ring('Foot',(0,0,.025),.13,.02,TEAL)
def colander():
    cupbody(.30,.26,TEAL,base=.54);ring('Rim',(0,0,.26),.30,.017,EDGE)
    for k in (-1,1):sidehandle('Grip',k*.30,.23,STEEL)
    # dark shallow inset disks are stylized drainage detail, not hidden heavy boolean holes.
    for j,z in enumerate((.095,.155,.215)):
        rr=.162+(.30-.162)*((z-.045)/(.26-.045))
        for i in range(12):
            a=tau*(i+j*.5)/12;cyl('Drain inset',(rr*cos(a),rr*sin(a),z),.023,.006,INK,(0,pi/2,a),12,0)
    ring('Foot',(0,0,.028),.15,.018,TEAL)
def mug():
    cupbody(.205,.40,RED,base=.91);ring('Cream lip',(0,0,.40),.198,.015,CREAM);tube('Mug handle',[(.195,0,.32),(.34,0,.32),(.35,0,.12),(.19,0,.105)],.045,RED)
def plate():
    lathe('Ceramic plate',[(0,.02),(.145,.02),(.22,.045),(.31,.10),(.33,.13),(.315,.142),(.28,.125),(.19,.07),(0,.07)],CREAM)
    ring('Decorative rim',(0,0,.131),.304,.012,BLUE);ring('Foot',(0,0,.023),.13,.014,CREAM)
def kettle():
    lathe('Kettle body',[(0,.025),(.23,.025),(.275,.075),(.29,.19),(.255,.34),(.17,.41),(.10,.42),(0,.42)],TEAL)
    ring('Lid seam',(0,0,.414),.14,.014,STEEL);sphere('Lid knob',(0,0,.457),(.055,.055,.04),DARK)
    tube('Carry handle',[(-.21,0,.31),(-.27,0,.51),(0,0,.59),(.27,0,.51),(.21,0,.31)],.047,DARK)
    tube('Spout',[(0,-.23,.20),(0,-.36,.24),(0,-.43,.42)],.071,STEEL);ring('Spout lip',(0,-.43,.42),.07,.012,EDGE,(.35,0,0))
def thermos():
    cyl('Vacuum flask',(0,0,.29),.165,.52,BLUE,b=.03);cyl('Lid',(0,0,.575),.17,.13,TEAL,b=.016);ring('Chrome collar',(0,0,.505),.16,.013,EDGE);ring('Rubber base',(0,0,.047),.153,.016,DARK)
def bottle():
    lathe('Squeeze bottle',[(0,.018),(.15,.018),(.18,.07),(.18,.30),(.15,.40),(.08,.49),(.065,.54),(0,.54)],YELLOW);cyl('Cap',(0,0,.56),.09,.085,RED,b=.009)
    lathe('Rounded nozzle',[(.066,.60),(.065,.64),(.041,.71),(.025,.72),(0,.72)],RED)
    box('Front label',(0,-.179,.26),(.195,.012,.19),CREAM,.006)
def measuring():
    cupbody(.23,.36,GLASS,base=.73);tube('Jug grip',[(.22,0,.32),(.35,0,.30),(.35,0,.13),(.19,0,.11)],.032,TEAL)
    # lip with a small spout
    box('Pour lip',(0,-.245,.343),(.15,.16,.035),GLASS,.012,(-.15,0,0))
    for j in range(5):box('Volume mark',(0,-(.18+j*.008),.10+j*.047),(.065 if j%2 else .10,.009,.009),BLUE,.002)
def sieve():
    # Banded shallow mesh basket and a solid simplified mesh pattern
    lathe('Steel sieve wall',[(0,.035),(.18,.035),(.23,.09),(.24,.15),(.22,.15),(.20,.085),(.16,.055),(0,.055)],STEEL,p=(0,.12,0))
    ring('Sieve rim',(0,.12,.15),.237,.014,EDGE)
    for j in range(-3,4):
        p=j*.045;reach=(.17**2-p*p)**.5
        rod('Mesh wire',(p,.12-reach,.06),(p,.12+reach,.06),.005,INK,8,0)
        rod('Mesh wire',(-reach,.12+p,.06),(reach,.12+p,.06),.005,INK,8,0)
    handle((0,-.25,.12),.31,BLUE)
def grater():
    # tapered metal housing with raised inset detail
    v=[(-.20,-.16,.025),(.20,-.16,.025),(.20,.16,.025),(-.20,.16,.025),(-.13,-.11,.47),(.13,-.11,.47),(.13,.11,.47),(-.13,.11,.47)]
    mesh('Tapered grater body',v,[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],STEEL)
    box('Rubber base',(0,0,.035),(.43,.35,.07),TEAL,.02);tube('Grater handle',[(-.10,0,.47),(-.10,0,.57),(.10,0,.57),(.10,0,.47)],.036,RED)
    for j in range(5):
        z=.12+j*.067;y=-.16+(z-.025)/.445*.05-.007
        for i in range(3):sphere('Perforation detail',((i-1)*(.10-j*.007),y,z),(.026,.009,.020),DARK,seg=10,rings=5)
def mortar():
    cupbody(.27,.26,STONE,base=.62);ring('Heavy lip',(0,0,.26),.268,.025,STONE2)
    rod('Pestle shaft',(-.06,-.02,.15),(.15,.11,.46),.066,STONE2);sphere('Pestle round tip',(-.06,-.02,.15),(.084,.084,.076),STONE2);sphere('Grip end',(.15,.11,.46),(.081,.081,.081),STONE2)
def sponge():
    box('Soft yellow sponge',(0,0,.075),(.39,.61,.15),YELLOW,.04);box('Scrub layer',(0,0,.163),(.39,.61,.045),GREEN,.014)
    for i in range(3):
        for j in range(4):cyl('Sponge texture',((i-1)*.1,(j-1.5)*.12,.188),.018,.004,TEAL,seg=10,b=0)
def towel():
    box('Folded towel',(0,0,.058),(.44,.62,.115),PINK,.045)
    for x in (-.17,-.13,.13,.17):box('Woven stripe',(x,0,.117),(.024,.55,.009),CREAM,.004)
    for k in range(7):box('Fringe',((k-3)*.053,-.325,.050),(.024,.08,.025),CREAM,.009)
def container():
    box('Lunch box',(0,0,.13),(.52,.42,.26),GLASS,.055)
    box('Lid',(0,0,.28),(.56,.46,.07),TEAL,.027)
    for x in (-.26,.26):box('Locking clip',(x,0,.23),(.06,.14,.13),BLUE,.016)
def funnel():
    lathe('Hollow funnel',[(0,.02),(.053,.02),(.065,.20),(.27,.40),(.28,.43),(.255,.43),(.235,.40),(.042,.22),(.031,.025),(0,.025)],RED);ring('Funnel rim',(0,0,.43),.265,.015,RED);ring('Hanging eye',(.27,0,.415),.055,.013,RED)
def ice_tray():
    box('Ice tray',(0,0,.075),(.37,.66,.15),BLUE,.025)
    for x in (-.092,.092):
        for j in range(4):box('Recessed ice pocket',(x,(j-1.5)*.145,.151),(.134,.105,.016),DARK,.008);box('Ice cube',(x,(j-1.5)*.145,.171),(.105,.079,.055),GLASS,.015)
def chopsticks():
    for i in (-1,1):
        a=(i*.07,-.42,.063);b=(i*.035,.42,.063);rod('Wood chopstick',a,b,.026,WOOD);rod('Colored grip',a,(i*.062,-.22,.063),.031,RED)
def brush():
    handle((0,-.24,.075),.43,WOOD);box('Silicone brush head',(0,.10,.075),(.22,.16,.08),RED,.022)
    for i in range(7):box('Silicone bristle',((i-3)*.03,.24,.075),(.024,.20,.06),PINK,.009)
def tray():
    # Oven tray with rim and side handles
    box('Tray bottom',(0,0,.035),(.56,.44,.07),STEEL,.025)
    for x in (-.28,.28):box('Side rolled lip',(x,0,.095),(.045,.44,.11),EDGE,.016)
    for y in (-.22,.22):box('End rolled lip',(0,y,.095),(.59,.04,.11),EDGE,.016)
    for k in (-1,1):sidehandle('Grip',k*.29,.09,RED)
def timer():
    cyl('Kitchen timer',(0,0,.17),.21,.32,RED,b=.025)
    cyl('Dial',(0,0,.344),.182,.033,CREAM,b=.007)
    for i in range(12):
        a=tau*i/12;box('Dial marker',(.145*cos(a),.145*sin(a),.365),(.035,.009,.006),INK,.002,(0,0,a))
    box('Pointer',(0,.045,.382),(.021,.12,.018),BLUE,.006)
# reference soldier: neutral toy-style proportions, no equipment baked in.
def duck():
    sphere('Body',(0,.045,.34),(.29,.31,.29),DUCK,seg=20,rings=10);sphere('Tail',(0,.30,.42),(.15,.21,.105),DUCK,rot=(.35,0,0))
    sphere('Head',(0,-.055,.705),(.30,.272,.245),DUCK,seg=20,rings=10)
    sphere('Chest',(0,-.175,.35),(.20,.14,.19),YELLOW)
    for k in (-1,1):
        sphere('Wing',(k*.275,-.005,.39),(.09,.18,.13),DUCK,rot=(0,k*.18,0))
        sphere('Webbed foot',(k*.14,-.115,.07),(.119,.17,.07),ORANGE)
        sphere('Eye',(k*.118,-.276,.755),(.076,.051,.095),WHITE)
        sphere('Pupil',(k*.118-.015,-.318,.75),(.04,.024,.055),INK)
        sphere('Eye sparkle',(k*.118-.026,-.338,.775),(.014,.009,.016),WHITE,seg=12,rings=8)
    sphere('Upper beak',(0,-.358,.627),(.162,.134,.066),ORANGE)
    sphere('Lower beak',(0,-.343,.576),(.137,.113,.038),ORANGE)
    for k in (-1,1):sphere('Nostril',(k*.055,-.431,.665),(.012,.012,.008),WOOD_D,seg=12,rings=8)
def turret():
    box('Foundation',(0,0,.095),(1.92,1.92,.19),STONE,.09);box('Top floor',(0,0,.225),(1.75,1.75,.12),CREAM,.055)
    for x in (-.73,.73):
        for y in (-.73,.73):box('Corner plate',(x,y,.305),(.23,.23,.045),GOLD,.025)
    cyl('Pivot seat',(0,0,.34),.64,.16,STONE2,b=.03);ring('Bearing',(0,0,.425),.59,.055,GOLD);cyl('Rotating mount',(0,0,.45),.48,.12,TEAL,b=.025)
def hq():
    # Prototype 3-cell building. Existing approved HQ sprites are unaffected.
    box('HQ grass base',(0,0,.07),(2.94,2.94,.14),GRASS,.08)
    box('Stone step',(0,0,.18),(2.48,2.25,.20),STONE,.06)
    box('Ivory cottage',(0,.12,.81),(2.04,1.75,1.14),CREAM,.09)
    box('Door',(0,-.79,.55),(.57,.09,.77),WOOD,.05)
    box('Door jamb',(0,-.805,.97),(.71,.12,.19),WOOD_D,.03)
    sphere('Door knob',(.18,-.865,.54),(.045,.025,.045),GOLD)
    for x in (-.64,.64):
        box('Blue window frame',(x,-.77,1.0),(.43,.13,.44),WOOD,.025)
        box('Window glass',(x,-.85,1.0),(.31,.025,.32),GLASS,.012)
        box('Window divider',(x,-.87,1.0),(.035,.025,.33),CREAM,.008)
        box('Window divider',(x,-.87,1.0),(.33,.025,.035),CREAM,.008)
    v=[(-1.22,-1.02,1.34),(1.22,-1.02,1.34),(0,-1.02,2.02),(-1.22,1.10,1.34),(1.22,1.10,1.34),(0,1.10,2.02)]
    o=mesh('Red gable roof',v,[(0,1,2),(3,5,4),(0,3,4,1),(0,2,5,3),(1,4,5,2)],RED)
    for k in (-1,1):
        for j in range(5):
            x=k*(.16+j*.23);z=2.02-(abs(x)/1.22)*.68+.025
            box('Rounded roof ribs',(x,.04,z),(.09,2.13,.07),RED,.025,(0,k*.51,0))
    box('Chimney',(.66,.49,1.89),(.3,.35,.67),WOOD_D,.028);box('Chimney cap',(.66,.49,2.24),(.42,.45,.13),STONE,.028)
    # circular duck emblem, readable at game scale
    cyl('Round crest',(0,-1.035,1.56),.22,.05,GOLD,(pi/2,0,0),24)
    sphere('Duck emblem',(0,-1.067,1.55),(.118,.042,.078),YELLOW);sphere('Emblem head',(.067,-1.065,1.63),(.071,.041,.061),YELLOW)
    sphere('Emblem beak',(.129,-1.072,1.615),(.046,.027,.023),ORANGE)
# id, name, builder, max dimension in grid units, allowed attachment slots, raw socket anchor, draft purpose.
P=[
('fork','Fork',fork,.82,['hand','tower'],(0,-.20,.075),'melee reach'),
('spoon','Wooden spoon',lambda:spoon(WOOD,True),.77,['hand','tower'],(0,-.185,.067),'scoop / knockback'),
('ladle','Ladle',ladle,.88,['hand','tower'],(0,-.25,.09),'water scoop'),
('spatula','Spatula',lambda:spatula(False),.85,['hand','tower'],(0,-.23,.08),'deflect'),
('slotted_turner','Slotted turner',lambda:spatula(True),.85,['hand','tower'],(0,-.23,.08),'wide hit'),
('whisk','Whisk',whisk,.78,['hand','tower'],(0,-.25,.07),'spin effect'),
('tongs','Tongs',tongs,.72,['hand','tower'],(0,-.25,.07),'grab fantasy effect'),
('rolling_pin','Rolling pin',rolling,.83,['hand','tower'],(0,-.36,.13),'roll / impact'),
('cutting_board','Cutting board',board,.65,['back','hand','tower'],(0,0,.055),'shield'),
('frying_pan','Frying pan',pan,.88,['hand','tower'],(0,-.39,.11),'shield / impact'),
('stockpot','Stockpot',stockpot,.68,['head','tower','water'],(0,0,.018),'helmet / float'),
('pot_lid','Pot lid',lid,.59,['hand','back','tower'],(0,0,.184),'shield'),
('mixing_bowl','Mixing bowl',bowl,.64,['head','water','tower'],(0,0,.02),'hull / armor'),
('colander','Colander',colander,.73,['head','tower','water'],(0,0,.02),'filter / armor'),
('mug','Mug',mug,.56,['hand','tower','water'],(.31,0,.21),'water storage'),
('plate','Plate',plate,.66,['hand','back','tower'],(0,0,.02),'shield'),
('kettle','Kettle',kettle,.77,['back','tower','water'],(0,0,.02),'water support'),
('thermos','Thermos',thermos,.61,['back','tower','water'],(0,0,.04),'storage'),
('squeeze_bottle','Squeeze bottle',bottle,.69,['hand','back','tower'],(0,0,.25),'squirt support'),
('measuring_jug','Measuring jug',measuring,.65,['hand','tower','water'],(.32,0,.21),'water delivery'),
('sieve','Sieve',sieve,.70,['hand','tower'],(0,-.25,.12),'filter shield'),
('grater','Grater',grater,.64,['back','tower'],(0,0,.16),'armor fantasy'),
('mortar_pestle','Mortar & pestle',mortar,.62,['tower','back'],(0,0,.02),'crafting support'),
('sponge','Sponge',sponge,.50,['back','water','hand'],(0,0,.08),'absorb water'),
('dish_towel','Dish towel',towel,.61,['back','air','hand'],(0,0,.06),'glider fabric'),
('food_container','Food container',container,.54,['back','water','tower'],(0,0,.10),'cargo / float'),
('funnel','Funnel',funnel,.55,['head','tower'],(0,0,.02),'direct water'),
('ice_tray','Ice tray',ice_tray,.62,['back','tower'],(0,0,.075),'slow fantasy effect'),
('chopsticks','Chopsticks',chopsticks,.84,['hand','tower'],(0,-.25,.06),'paired reach'),
('pastry_brush','Pastry brush',brush,.70,['hand','tower'],(0,-.24,.075),'coating / support'),
# extra utility props included in the first pack
('oven_tray','Oven tray',tray,.67,['back','hand','tower'],(0,0,.035),'shield / platform'),
('kitchen_timer','Kitchen timer',timer,.42,['back','tower'],(0,0,.035),'timing support'),
('ref_duck','Standard duck',duck,.95,['reference'],(0,0,0),'reference'),
('ref_turret_base','2x2 turret base',turret,1.92,['reference'],(0,0,0),'reference'),
('ref_hq','3x3 HQ prototype',hq,2.94,['reference'],(0,0,0),'reference')
]
def empty(name,p,parent=None):
    o=bpy.data.objects.new(name,None);COL.objects.link(o);o.empty_display_size=.035;o.location=p
    if parent: o.parent=parent
    return o
def norm_meshes(root,dim,reference):
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    objects=list(COL.objects)
    evaluated=[]
    for o in objects:
        eo=o.evaluated_get(dg)
        me=bpy.data.meshes.new_from_object(eo,preserve_all_data_layers=True,depsgraph=dg)
        me.transform(o.matrix_world);evaluated.append(me)
    # combine all material slots into a single glTF mesh; each material is one primitive.
    verts=[];faces=[];mats=[];mi=[];smooth=[]
    for me in evaluated:
        off=len(verts);verts.extend(tuple(v.co) for v in me.vertices)
        remap=[]
        for m in me.materials:
            if m not in mats:mats.append(m)
            remap.append(mats.index(m))
        for p in me.polygons:
            faces.append(tuple(i+off for i in p.vertices));mi.append(remap[p.material_index] if remap else 0);smooth.append(p.use_smooth)
    lo=Vector([min(v[i] for v in verts) for i in range(3)]);hi=Vector([max(v[i] for v in verts) for i in range(3)])
    d=hi-lo;scale=dim/(d.z if reference=='ref_duck' else max(d))
    center=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))
    vs=[tuple((Vector(v)-center)*scale) for v in verts]
    for o in objects:bpy.data.objects.remove(o,do_unlink=True)
    for me in evaluated:bpy.data.meshes.remove(me)
    me=bpy.data.meshes.new(root+' geometry');me.from_pydata(vs,[],faces);me.validate();me.update()
    for m in mats:me.materials.append(m)
    for p,m,s in zip(me.polygons,mi,smooth):p.material_index=m;p.use_smooth=s
    o=bpy.data.objects.new(root,me);COL.objects.link(o);me.calc_loop_triangles()
    return o,center,scale,d*scale,len(me.loop_triangles)
manifest=[]
for id,name,fn,dim,slots,anchor,role in P:
    COL=bpy.data.collections.new(id);S.collection.children.link(COL)
    fn();o,center,scale,d,tri=norm_meshes(id,dim,id)
    root=empty(id+'_root',(0,0,0));o.parent=root
    if id=='ref_duck':
        for k,p in {'mount_hand_left':(-.295,-.08,.40),'mount_hand_right':(.295,-.08,.40),'mount_head':(0,-.055,.94),'mount_back':(0,.30,.43),'mount_belly':(0,-.3,.35),'mount_feet':(0,-.1,.03)}.items():empty(k,(Vector(p)-center)*scale,root)
    elif id=='ref_turret_base':
        empty('mount_tower',(Vector((0,0,.51))-center)*scale,root)
        empty('mount_base',(0,0,0),root)
    else:empty('mount_origin',(Vector(anchor)-center)*scale,root)
    bpy.ops.object.select_all(action='DESELECT')
    for x in COL.objects:x.select_set(True)
    bpy.context.view_layer.objects.active=o
    filename=id+'.glb'
    bpy.ops.export_scene.gltf(filepath=str(OUT/filename),export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT',export_texcoords=False,export_normals=True,export_cameras=False,export_lights=False)
    manifest.append({'id':id,'label':name,'file':filename,'slots':slots,'role_draft':role,'dimensions_grid':list(map(lambda a:round(a,4),d)), 'triangles':tri,'material_count':len(o.data.materials),'bytes':(OUT/filename).stat().st_size,'mount_nodes':[x.name for x in COL.objects if x.type=='EMPTY' and x!=root]})
    print('KIT:',id,tri,(OUT/filename).stat().st_size,flush=True)
# Blender source collection library at real scale, all reusable as single assets.
for c in list(S.collection.children):
    for o in c.objects:
        if o.type=='EMPTY' and o.parent is None:o.location=(0,0,0)
for lc in bpy.context.view_layer.layer_collection.children:
    lc.collection.asset_mark();lc.hide_viewport=(lc.name!='ref_duck')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'duck-kitchen-source.blend'),compress=True)
for lc in bpy.context.view_layer.layer_collection.children:lc.hide_viewport=False
(OUT/'manifest.json').write_text(json.dumps({'schema':1,'grid_unit':1,'duck_height':.95,'turret_footprint_tiles':[2,2],'hq_footprint_tiles':[3,3],'coordinates':'GLB Y-up; Blender Z-up and front -Y','status':'art-only staging; slot and role suggestions are not gameplay or balance decisions','assets':manifest},ensure_ascii=False,indent=2))
# Gallery at equal display scale ONLY for the prop rows. Reference row retains common physical scale.
# Show all assets clearly, with independent catalog labels separated from the actual mesh files.
bg=mat('Gallery background','EAF5F6',0,.7)
txt=mat('Gallery labels','29485A'); b=txt.node_tree.nodes.get('Principled BSDF'); b.inputs['Emission Color'].default_value=b.inputs['Base Color'].default_value; b.inputs['Emission Strength'].default_value=.6
w=bpy.data.worlds.new('Gallery World');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.76,.84,.91,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7;S.world=w
camdata=bpy.data.cameras.new('Gallery');cam=bpy.data.objects.new('Gallery',camdata);S.collection.objects.link(cam);S.camera=cam;camdata.type='ORTHO'
direction=Vector((4,-6,8));q=(-direction).to_track_quat('-Z','Y');cam.rotation_euler=q.to_euler()
u=q@Vector((1,0,0));v=q@Vector((0,1,0));normal=q@Vector((0,0,1));cam.location=normal*32
camdata.ortho_scale=16.2
def label(body,x,y,size=.16,material=txt):
    d=bpy.data.curves.new('Label','FONT');d.body=body;d.align_x='CENTER';d.size=size;d.materials.append(material)
    o=bpy.data.objects.new('Label',d);S.collection.objects.link(o);o.location=u*x+v*y+normal*.4;o.rotation_euler=q.to_euler()
label('DUCK CLANS  |  KITCHEN WORKSHOP',0,7.02,.36)
label('32 modular props  /  3 scale references  /  art prototype',0,6.62,.20)
for idx,(id,name,*_) in enumerate(P):
    c=bpy.data.collections[id];root=next(o for o in c.objects if o.type=='EMPTY' and o.parent is None)
    if idx<32:
        row,col=divmod(idx,6);x=(col-2.5)*2.05;y=5.75-row*1.79
        d=Vector(manifest[idx]['dimensions_grid']);scale=1.35/max(d)
        root.scale=(scale,)*3;root.location=u*x+v*y
        label(f'{idx+1:02}  {name}',x,y-.72,.145)
    else:
        x={32:-3.6,33:0,34:3.6}[idx];y=-5.75
        root.scale=(.76,)*3;root.location=u*x+v*y
        label(name,x,y-1.03,.16)
label('References shown at the same scale. Props enlarged for catalog readability.',0,-7.02,.16)
def area(name,p,e,size,color):
    d=bpy.data.lights.new(name,'AREA');d.energy=e;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);S.collection.objects.link(o);o.location=p;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(1,-7,14),1500,10,(1,.92,.80));area('Fill',(9,3,8),1000,11,(.74,.88,1));area('Rim',(-7,3,10),900,9,(1,.95,.87))
S.render.engine='CYCLES';S.cycles.samples=64;S.cycles.use_denoising=False;S.cycles.max_bounces=4;S.render.threads_mode='FIXED';S.render.threads=8
S.view_settings.view_transform='AgX';S.render.resolution_x=1600;S.render.resolution_y=1920;S.render.resolution_percentage=100;S.render.image_settings.file_format='PNG';S.render.film_transparent=False
S.render.filepath=str(OUT/'Duck-Clans-Kitchen-Preview.png');bpy.ops.render.render(write_still=True)
