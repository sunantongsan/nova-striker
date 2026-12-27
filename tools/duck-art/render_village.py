"""Blender -b -P render_village.py -- OUTPUT hq|barracks|syrupstove [LEVEL ...].
Add --assembly after hq to render the construction pieces or the accessory fitted at an upgrade.
Render the production artwork at 80 pixels per world unit. Level zero draws the ruin.
"""
import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector, Matrix

sys.path.insert(0, str(Path(__file__).resolve().parent))
from duck_mesh import box, cylinder, light, oval, paint, pipe, ring

out, kind, *levels = sys.argv[sys.argv.index('--')+1:]
assembly = '--assembly' in levels
if assembly:
    levels.remove('--assembly')
    if kind != 'hq':
        raise ValueError('Assembly groups are authored for the headquarters')
out=Path(out).resolve()
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
pi=math.pi
ivory=paint('FFF0CF')
feather=paint('FFDE86')
yellow=paint('F7B544')
beak=paint('EC873B')
gold=paint('E5AC50',.38)
coral=paint('CD5140')
red=paint('9F3835')
timber=paint('77503F')
oak=paint('CA905D')
dark=paint('3A4148')
stone=paint('788E8B')
plaster=paint('F1D196')
teal=paint('227779')
aqua=paint('59B9AC')
jade=paint('31998B')
blue=paint('365E76')
glazing=paint('4B9DA6',.35)
berry=paint('9D386E')
syrup=paint('AD356D',.20)
syrup.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.18
copper=paint('CA774E',.42)
iron=paint('475862',.32)
face_front=(pi/2,0,0)
face_right=(0,pi/2,0)


def mesh(name,verts,faces,material):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.materials.append(material)
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    return obj


def beam(name,start,end,r,material):
    a,b=Vector(start),Vector(end)
    obj=cylinder(name,(a+b)/2,r,(b-a).length,material,16,bevel=.009)
    obj.rotation_mode='QUATERNION'
    obj.rotation_quaternion=(b-a).to_track_quat('Z','Y')
    return obj


def footing(w,d,trim):
    box('Fieldstone sill',(0,0,.085),(w,d,.17),stone,.10)
    box('Bound deck',(0,0,.176),(w-.07,d-.07,.12),trim,.075)


def duck(x,y,z,scale,coach=False):
    def shape(name,p,r,material):
        return oval(name,(x+p[0]*scale,y+p[1]*scale,z+p[2]*scale),tuple(v*scale for v in r),material)
    shape('Body',(0,0,.25),(.24,.21,.25),ivory)
    shape('Head',(.03,-.09,.55),(.205,.19,.20),feather)
    shape('Tail',(-.10,.13,.28),(.15,.12,.10),ivory)
    shape('Left foot',(-.10,-.07,.047),(.11,.14,.045),beak)
    shape('Right foot',(.11,-.09,.047),(.11,.14,.045),beak)
    shape('Bill',(.07,-.25,.49),(.147,.10,.06),beak)
    for xx in (-.08,.157):
        shape('Bright eye',(xx,-.218,.58),(.031,.025,.036),dark)
    if coach:
        for xx in (-.18,.22):
            shape('Sparring mitten',(xx,-.14,.34),(.106,.12,.095),coral)
        shape('Headband',(.03,-.086,.64),(.197,.177,.043),teal)


def pennant(x,y,z,mat):
    beam('Pennant staff',(x,y,.23),(x,y,z+.085),.03,timber)
    oval('Brass finial',(x,y,z+.10),(.055,.055,.06),gold)
    mesh('Split tail pennant',[(x,y,z),(x+.22,y+.034,z+.03),(x+.47,y,z-.012),
         (x+.32,y+.02,z-.106),(x+.45,y,z-.186),(x+.20,y+.03,z-.16),(x,y,z-.17)],
         [(0,1,5,6),(1,2,3,5),(3,4,5)],mat)


def house(tier,trim):
    footing(2.76,2.64,teal)
    box('Limestone terrace',(0,0,.26),(2.63,2.51,.15),plaster,.10)
    box('Cream timber cottage',(0,.10,.77),(1.9,1.76,1.0),ivory,.10)
    box('Wainscot',(0,.1,.48),(1.93,1.79,.22),aqua,.050)
    for x in [-.88,.88]:
        for y in [-.72,.92]:
            box('Corner timber',(x,y,.86),(.15,.15,1.08),oak,.037)
    for i in range(3):
        box('Front steps',(0,-1.12+.10*i,.34+.062*i),(.89,.34,.105),oak if i==2 else plaster)
    # A double-leaf door under the duck-bill awning.
    for x in [-.185,.185]:
        box('Painted front door',(x,-.817,.82),(.358,.095,.78),teal,.064)
        box('Raised door panel',(x,-.877,.76),(.252,.045,.37),jade,.044)
        oval('Knob',(x*.36,-.907,.83),(.033,.035,.033),gold)
    oval('Upper bill canopy',(0,-.885,1.27),(.65,.37,.142),beak)
    oval('Lower bill rim',(0,-.91,1.226),(.61,.32,.059),gold)
    # Duck-faced gable looks toward approaching troops.
    oval('Carved gable face',(0,-.67,1.46),(.68,.25,.55),feather)
    for x in [-.248,.248]:
        oval('Gable eye',(x,-.898,1.52),(.067,.042,.083),dark)
        oval('Eye catchlight',(x-.012,-.926,1.549),(.018,.014,.018),ivory)
    for y in [-.30,.48]:
        box('East window trim',(.978,y,.91),(.09,.53,.55),timber,.054)
        box('Window glass',(1.026,y,.92),(.028,.415,.423),glazing,.038)
        box('Window mullion',(1.047,y,.92),(.036,.04,.418),ivory,.008)
        box('Window transom',(1.047,y,.92),(.036,.412,.037),ivory,.008)
        box('Window box',(1.04,y,.655),(.19,.56,.095),oak,.030)
        for j in range(3):
            oval('Window flowers',(1.065,y+(j-1)*.14,.724),(.068,.068,.056),coral if j%2==0 else yellow)
    before_roof = set(bpy.context.scene.objects) if assembly else None
    peak=2.03+tier*.052
    # Overlapping enamel roof tiles with staggered joints.
    for side in [-1,1]:
        slope=math.atan2(peak-1.21,1.16)
        length=math.hypot(peak-1.21,1.16)
        panel=box('Roof underlay',(side*.58,.11,(peak+1.21)/2),(length+.08,2.13,.115),teal,.045)
        panel.rotation_euler.y=side*slope
        colors=(teal,jade,paint('328B8C'))
        for row in range(3):
            at=(row+.5)/3
            # Keep both eaves even, including the two half tiles of staggered rows.
            bounds=[-1.03,-.62,-.21,.20,.61,1.03] if row%2==0 else [-1.03,-.82,-.41,0,.41,.82,1.03]
            for j,(lo,hi) in enumerate(zip(bounds,bounds[1:])):
                tile=box('Enamel roof tile',(side*1.16*at,.11+(lo+hi)/2,peak-(peak-1.21)*at+.067),
                    (length/3+.065,hi-lo-.006,.083),colors[(row+j+side)%3],.041)
                tile.rotation_euler.y=side*slope
        beam('Front bargeboard',(0,-.975,peak+.04),(side*1.17,-.975,1.235),.066,ivory)
    beam('Ocher ridge crest',(0,-1.00,peak+.104),(0,1.23,peak+.104),.080,gold)
    if trim:
        for y in (-.73,.13,.95):
            ring('Ridge clasp',(0,y,peak+.104),.081,.023,copper if trim==1 else ivory,face_front)
    if trim==2:
        for y in (-.67,.13,.93):
            tile=box('Golden eave ends',(1.14,y,1.275),(.12,.21,.052),gold,.018)
            tile.rotation_euler.y=slope
    # A little lantern tower makes the headquarters visible behind a wall.
    tz=peak+.13
    cylinder('Cupola base',(0,.54,tz),.261,.10,oak,8)
    cylinder('Lantern panes',(0,.54,tz+.14),.207,.23,glazing,8)
    for x in (-.15,.15):
        for y in (.40,.68):box('Cupola jamb',(x,y,tz+.14),(.043,.043,.245),ivory,.009)
    bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=.33,radius2=.07,depth=.235,location=(0,.54,tz+.36))
    bpy.context.object.data.materials.append(coral)
    oval('Cupola finial',(0,.54,tz+.511),(.073,.073,.091),gold)
    if assembly:
        for obj in set(bpy.context.scene.objects) - before_roof:
            obj['assembly_group'] = 'roof'
    if tier>=1:
        for x in [-.77,.77]:
            cylinder('Garden urn',(x,-1.01,.435),.151,.19,teal,20)
            for j in range(3):
                a=j*2*pi/3
                oval('Garden bloom',(x+.075*math.cos(a),-1.01+.075*math.sin(a),.56),(.083,.083,.074),coral)
    if tier>=2: pennant(-1.08,.52,1.61,coral)
    if tier>=3:
        for y in [-.67,.12,.89]:
            box('Veranda post',(1.18,y,.55),(.071,.071,.48),ivory,.016)
        box('Veranda rail',(1.18,.11,.65),(.078,1.60,.067),gold,.018)
    if tier>=4:
        cylinder('Clock medallion',(0,-.986,1.87),.164,.055,gold,32,face_front)
        cylinder('Clock dial',(0,-1.022,1.87),.127,.021,ivory,32,face_front)
        pipe('Clock hands',[(0,-1.043,1.963),(0,-1.043,1.87),(.072,-1.043,1.90)],.014,teal)
    for j in range(trim+1):
        oval('Doorstep paving',((j-trim/2)*.23,-1.18,.367),(.092,.055,.023),ivory)
    # Turn the facade a little toward the game camera.
    turn=Matrix.Rotation(.16,4,'Z')
    bpy.context.view_layer.update()
    for obj in list(bpy.context.scene.objects):
        if obj not in permanent and obj.name not in ('Fieldstone sill','Bound deck','Limestone terrace'):
            obj.matrix_world=turn @ obj.matrix_world


def training(tier,trim):
    footing(1.90,1.85,coral)
    box('Sand practice mat',(0,0,.25),(1.78,1.72,.15),paint('DEC290'),.12)
    for x in [-.78,.77]:
        for y in [-.72,.72]:
            cylinder('Padded corner',(x,y,.53),.092,.55,teal,24)
            oval('Post cap',(x,y,.81),(.105,.105,.078),yellow)
    for z in [.50,.67]:
        pipe('Braided rear rope',[(-.78,.72,z),(0,.72,z-.055),(.77,.72,z)],.027,ivory)
        pipe('Side rope',[(-.78,-.72,z),(-.78,0,z-.055),(-.78,.72,z)],.027,coral)
    # Bullseye is upright on an oak A-frame, slightly angled toward the viewer.
    origin=Vector((.29,.32,.99+tier*.03))
    facing=Vector((.47,-.883,0))
    rotation=facing.to_track_quat('Z','Y').to_euler()
    for dx in [-.19,.19]:
        beam('Target stand',(.29+dx,.42,.29),(.29+dx,.32,origin.z+.08),.048,oak)
    for r,depth,mat in [(.431,0,timber),(.40,.060,ivory),(.31,.086,coral),(.214,.111,ivory),(.113,.136,coral),(.050,.156,gold)]:
        cylinder('Target roundel',origin+facing*depth,r,.067 if depth==0 else .037,mat,40,rotation,.013)
    # A stitched mat and duck tracks lead the eye to the target.
    box('Canvas sparring mat',(-.03,-.14,.334),(1.08,.82,.026),paint('BAD3B9'),.07)
    for j in range(4):
        box('Mat stitch',(-.41+j*.25,-.505,.351),(.145,.020,.010),ivory,.005)
    duck(-.26,-.31,.35,1.03,True)
    # Ribboned gateway with a training bell.
    for x in [-.70,-.05]:beam('Gateway upright',(x,.67,.31),(x,.67,1.30+tier*.04),.053,timber)
    height=1.33+tier*.04
    beam('Gateway beam',(-.82,.67,height),(.09,.67,height),.065,teal)
    # Flared tiled canopy gives the rear gateway its own silhouette.
    for side in (-1,1):
        panel=box('Bell pavilion canopy',(-.37,.67+side*.15,height+.086),(.99,.36,.068),teal,.035)
        panel.rotation_euler.x=-side*.31
        beam('Canopy binding',(-.89,.67+side*.32,height+.032),(.15,.67+side*.32,height+.032),.028,gold)
        for j in range(5):
            x=-.82+j*.22
            beam('Raised tile seam',(x,.67,height+.176),(x,.67+side*.30,height+.079),.017,aqua)
    beam('Roof crest',(-.92,.67,height+.176),(.17,.67,height+.176),.035,gold)
    pipe('Bell strap',[(-.37,.67,height),(-.37,.67,height-.14)],.022,gold)
    oval('Bronze bell',(-.37,.67,height-.21),(.115,.115,.123),gold)
    cylinder('Bell lip',(-.37,.67,height-.28),.131,.045,gold)
    for j in range(trim+1):
        box('Starting stripe',(.34,-.63+j*.11,.331),(.43,.043,.012),ivory,.005)
    if tier>=1:
        for x in [.49,.70]:
            oval('Spare glove',(x,-.28,.382),(.080,.092,.080),coral)
    if tier>=2:pennant(.71,.63,1.53,teal)
    if tier>=3:
        box('Kit stand',(-.42,-.67,.406),(.39,.20,.14),oak)
        cylinder('Water bottle',(-.43,-.67,.55),.056,.16,aqua)
    if tier>=4:beam('Brass sill',(-.64,-.81,.37),(.63,-.81,.37),.032,gold)


def stove(tier,trim):
    footing(1.86,1.82,blue)
    box('Hearth base',(-.03,0,.32),(1.27,1.17,.29),timber,.12)
    for row in range(2):
        for ix in range(4):
            if row==0 and ix in (1,2):continue
            box('Firebrick',(-.045+(ix-1.5)*.31,-.50,.37+row*.14),(.301,.21,.133),coral if (row+ix)%2 else copper,.024)
    box('Firebox mouth',(-.03,-.575,.373),(.52,.09,.23),dark,.045)
    for j in range(3):
        oval('Coals',(-.18+j*.14,-.631,.34),(.080,.041,.055),beak)
        oval('Flame',(-.17+j*.14,-.64,.40),(.044,.023,.074+.018*(j%2)),yellow)
    pot=Vector((-.10,-.03,0))
    # Turn a thick, open copper shell; an inset surface leaves the rim readable.
    profile=[(.54,.36),(.60,.48),(.78,.59),(1.01,.65),(1.11,.64),(1.15,.68),(1.15,.62),(1.04,.60),(.97,.57)]
    verts=[]; n=48
    for z,r in profile:
        for i in range(n):
            a=2*pi*i/n;verts.append((pot.x+r*math.cos(a),pot.y+r*math.sin(a),z))
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(profile)-1) for i in range(n)]
    obj=mesh('Hammered copper cauldron',verts,faces,copper)
    for face in obj.data.polygons:face.use_smooth=True
    cylinder('Berry syrup',tuple(pot+Vector((0,0,1.055))),.604,.034,syrup)
    ring('Rolled rim',(pot.x,pot.y,1.14),.65,.043,gold)
    ring('Forged belly band',(pot.x,pot.y,.76),.589,.029,iron)
    for x in [-.69,.49]:
        ring('Pot handle',(x,-.026,1.004),.147,.037,iron,face_front)
    points=[]
    for i in range(26):
        a=i*.23;r=.34-i*.007
        points.append((pot.x+math.cos(a)*r,pot.y+math.sin(a)*r,1.080))
    pipe('Syrup swirl',points,.014,paint('D96F99'))
    beam('Maple stirring spoon',(-.19,.04,1.07),(-.49,.23,1.53+tier*.025),.042,oak)
    oval('Spoon handle',(-.49,.23,1.53+tier*.025),(.060,.065,.085),oak)
    hx,hy=.46,.54; height=1.45+tier*.082
    cylinder('Chimney',(hx,hy,(.33+height)/2),.161,height-.33,iron)
    for zz in [.57,height-.16,height]:
        ring('Chimney collar',(hx,hy,zz),.165,.033,copper)
    if trim:
        cylinder('Chimney enamel sleeve',(hx,hy,height-.23),.174,.16,teal if trim==1 else coral)
    if trim==2:
        cylinder('Raised chimney cowl',(hx,hy,height+.11),.213,.065,gold,32)
        for dx in [-.12,.12]:
            beam('Cowl support',(hx+dx,hy,height),(hx+dx,hy,height+.105),.021,iron)
    cylinder('Dark flue',(hx,hy,height+.008),.139,.013,dark)
    # Berry flat at the foot of the furnace, below the pot silhouette.
    box('Orchard crate',(.55,-.59,.32),(.43,.39,.19),oak)
    for j in range(5+trim):
        x=.42+(j%3)*.105;y=-.70+(j//3)*.101
        oval('Ripe plum',(x,y,.421+.04*(j//6)),(.077,.077,.078),berry)
    if tier>=1:
        pipe('Copper drain',[(.42,.07,.81),(.68,.06,.81),(.71,.04,.64)],.042,gold)
    if tier>=2:
        for j in range(3):
            beam('Spare log',(-.71,-.56+j*.17,.32),(-.69,-.17+j*.17,.33),.062,oak)
    if tier>=3:
        cylinder('Temperature gauge',(.44,-.42,.88),.122,.05,gold,32,face_front)
        cylinder('Enamel dial',(.44,-.456,.88),.099,.015,ivory,24,face_front)
        beam('Red needle',(.44,-.472,.88),(.49,-.472,.94),.012,red)
    if tier>=4:
        pipe('Bronze safety rail',[(-.69,.45,1.0),(-.68,.62,1.12),(-.17,.65,1.12)],.037,gold)


def ruin(k):
    w=2.65 if k=='hq' else 1.83
    footing(w,w*.93,stone)
    for j,(x,y,a) in enumerate([(-.26,.23,.28),(.22,.19,-.42),(.12,-.28,.56)]):
        ob=box('Broken timber',(x*w*.62,y,.28+j*.022),(w*.57,.15,.12),oak,.026)
        ob.rotation_euler.z=a
    if k=='hq':
        for j in range(5):
            ob=box('Fallen roof tile',(-.65+.18*j,.28*math.sin(j),.33),(.36,.30,.09),teal if j%2 else jade)
            ob.rotation_euler.z=j*.42
        oval('Fallen bill',(.48,-.41,.30),(.36,.18,.095),beak)
    elif k=='barracks':
        for r,z,mat in [(.32,.33,ivory),(.214,.349,coral),(.102,.366,ivory)]:
            cylinder('Fallen target',(.27,-.15,z),r,.030,mat,32)
        oval('Lost glove',(-.36,-.27,.32),(.13,.11,.093),coral)
    else:
        oval('Spilled syrup',(.03,-.17,.28),(.50,.32,.050),syrup)
        ring('Buckled pot lip',(-.15,.16,.33),.33,.049,copper,(.18,.10,0))
        cylinder('Fallen flue',(.42,.25,.36),.124,.51,iron,24,(0,pi/2,-.41))


scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=64
scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=2
scene.world=bpy.data.worlds.new('Daylight');scene.world.color=(.43,.46,.50)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=True
size=400 if kind=='hq' else 288
scene.render.resolution_x=scene.render.resolution_y=size
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.quality=93
focus=Vector((0,0,1.10 if kind=='hq' else .82))
bpy.ops.object.camera_add(location=focus+Vector((5,-5,8.01784)))
cam=bpy.context.object;cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=size/80;scene.camera=cam
light('Soft daylight',(-3,-5,7),680,4,(1,.91,.78))
light('Sky fill',(4,-1,4),265,3,(.80,.91,1))
light('Golden rim',(-1,4,5),420,3,(1,.90,.73))
permanent=set(scene.objects)
builders={'hq':house,'barracks':training,'syrupstove':stove}
for level in map(int,levels or range(1 if assembly else 0,16)):
    if level:builders[kind](*divmod(level-1,3))
    else:ruin(kind)
    suffix=str((level-1)//3+1)+('','_v2','_v3')[(level-1)%3] if level else 'rubble'
    if assembly:
        if not level:
            raise ValueError('Use completed building levels for assembly')
        scene.cycles.samples=16
        scene.render.image_settings.file_format='PNG'
        objects=set(scene.objects)-permanent
        for obj in objects:
            if obj.name in ('Fieldstone sill', 'Bound deck', 'Limestone terrace'):
                obj['assembly_group']='base'
        if level == 1:
            passes = ('base', 'body', 'roof')
        else:
            tier, trim = divmod(level-1, 3)
            tier_details = {1:('Garden urn','Garden bloom'), 2:('Pennant staff','Brass finial','Split tail pennant'),
                            3:('Veranda post','Veranda rail'), 4:('Clock medallion','Clock dial','Clock hands')}
            details = ('Ridge clasp',) if trim == 1 else ('Golden eave ends',) if trim == 2 else tier_details[tier]
            for obj in objects:
                obj['assembly_group'] = 'addition' if obj.name.split('.')[0] in details else 'support'
            passes = ('support', 'addition')
        for group in passes:
            for obj in objects:
                obj.hide_render=obj.get('assembly_group','body') != group
            scene.render.filepath=str(out/f'hq_{level}_{group}.png')
            bpy.ops.render.render(write_still=True)
    else:
        scene.render.filepath=str(out/f'b_{kind}_{suffix}.webp')
        bpy.ops.render.render(write_still=True)
    for obj in list(scene.objects):
        if obj not in permanent:bpy.data.objects.remove(obj,do_unlink=True)
    bpy.ops.outliner.orphans_purge(do_recursive=True)
