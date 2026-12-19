"""Blender 4.3 -b -P bake_maker.py -- sling path/to/tools/art/blender/build_duck.py output_dir
Use the original duck rig and actions. Bake each socket in the same pose as the body.
"""
from pathlib import Path
import sys
import numpy as np
src, dest = map(Path,sys.argv[sys.argv.index('--')+2:sys.argv.index('--')+4])
source=src.read_text().split('# ---------- export GLB')[0]
# Retain the grip bone but remove sling geometry, and give the helmet a clear silhouette.
source=source[:source.index('    along("cyl", G, C, 0.032')]+source[source.index('    EXTRA_BONES.append(("weapon", G, G + (C'):]
source=source.replace('"soldier", "fork", "sling", "bomber"', '"soldier", "fork", "bomber"')
def accessories():
    global layer
    palette=dict(brass='ffb52b', gold='ffda51', iron='3c4763', ink='242339', silver='cbdef1',
        red='ed3235', scarlet='ad1430', cobalt='2863d9', navy='193894', teal='00cbff', ice='b7ffff',
        plum='7732bd', pink='ff74fd', moss='7f9439', pine='465125', green='7dc838', hide='945027',
        sand='edb659', oak='602f23',cream='fff1cd',fire='ff791d',
        white='f6fbff', mint='66ecc4', rose='ff7dbd', sky='64bcff', lemon='ffe54a', tiger='ff8a1c', melon='35b24c', rind='125c2a',
        durian='b4b336', spike='76851c', copper='d27a3c', coal='20202e', amber='ff9d0a', violet='6a35d8', bubble='b9f2ff')
    def color(c):
        k='part%d_%s'%(layer,c)
        if k not in M:
            h=palette[c]
            M[k]=mat(k,[(int(h[j:j+2],16)/255)**2.2 for j in (0,2,4)])
        return k
    def ball(p,s,c,r=(0,0,0)):
        sphere(p,s,color(c),joint,rot=r,seg=20,subd=0)
    def block(p,s,c,b=.025,r=(0,0,0)):
        bpy.ops.mesh.primitive_cube_add(size=1,location=p)
        obj=bpy.context.object;obj.scale=s
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        obj.rotation_euler=[math.radians(i) for i in r]
        md=obj.modifiers.new('round','BEVEL');md.width=b;md.segments=4
        md=obj.modifiers.new('normals','WEIGHTED_NORMAL')
        finish(obj,color(c),joint,0)
    def drum(p,rad,h,c,r=(90,0,0)):
        cyl(p,rad,h,color(c),joint,rot=r,subd=0)
    def emblem(y,z,size,c):
        for a in range(0,360,72):
            t=math.radians(a)
            ball((math.sin(t)*size*.42,y,z+math.cos(t)*size*.42),(size*.31,.012,size*.6),c,(0,a,0))
    for layer,shade,trim in [(10,'moss','oak'),(11,'cobalt','brass'),(12,'ink','red')]:
        joint='body'
        ball((0,.02,.402),(.324,.343,.32),shade,(-12,0,0))
        ball((0,.013,.33),(.324,.347,.093),trim)
        block((0,-.328,.342),(.111,.044,.085),'brass',.012)
        block((0,-.35,.342),(.06,.016,.04),'oak',.006)
        for sign in [-1,1]:
            block((.154*sign,-.246,.486),(.069,.074,.272),trim,.018,(21,-sign*13,0))
            ball((.15*sign,-.284,.49),(.027,.018,.027),'gold')
        if layer==11:
            ball((0,-.29,.48),(.177,.057,.124),'navy')
            emblem(-.349,.502,.067,'gold')
            for side in [-1,1]:
                joint='wing.L' if side==1 else 'wing.R'
                ball((side*.297,.008,.52),(.103,.195,.107),'brass')
                ball((side*.297,.008,.539),(.105,.191,.105),'cobalt')
        if layer==12:
            ball((0,-.016,.614),(.291,.296,.085),'red')
            for i in [-1,1]:ball((-.175,.311,.563+i*.04),(.086,.192,.03),'scarlet',(i*20,0,25))
    joint='head'
    for layer,shade,trim in [(13,'moss','pine'),(14,'cobalt','navy'),(15,'red','scarlet')]:
        if layer!=15:
            ball((0,-.074,1.018),(.293,.286,.21),shade)
            ball((0,-.075,1.032),(.313,.324,.051),trim)
            ball((0,-.075,1.048),(.312,.321,.045),'brass' if layer==14 else 'moss')
            for i in [-1,1]:
                ball((i*.251,-.04,.964),(.052,.139,.112),trim)
                drum((i*.299,-.06,.98),.04,.019,'brass',(0,90,0))
                if layer==14:
                    for j in range(3):
                        ball((i*(.298+j*.022),-.048,1.074+j*.038),(.049,.052,.126-j*.013),'gold',( -29,i*48,0))
            drum((0,-.34,1.124),.079,.038,trim)
            emblem(-.367,1.123,.072,'gold')
            if layer==14:ball((0,-.366,1.127),(.039,.029,.044),'teal')
        else:
            ball((0,-.072,1.037),(.277,.271,.102),trim)
            ball((0,-.07,1.062),(.268,.266,.078),shade)
            ball((-.18,.109,1.051),(.103,.107,.084),shade)
            for i in [-1,1]:ball((-.24,.212,1.079+i*.061),(.075,.196,.033),shade,(i*23,0,32))
            drum((0,-.333,1.053),.066,.029,'brass')
            drum((0,-.351,1.053),.037,.016,'scarlet')
    joint='body'
    # Raise the brow line above the original duck eyes.
    from mathutils import Matrix
    for obj,bn in parts:
        if bn=='head' and obj.data.materials[0].name.startswith('part1'):
            obj.data.transform(Matrix.Translation((0,.021,.057)))
    for layer,c,strap in [(16,'hide','oak'),(17,'iron','red'),(18,'green','cream')]:
        block((0,.362,.488),(.422,.206,.388),c,.055)
        if layer==17:
            for i in [-1,1]:
                x=i*.126
                drum((x,.422,.537),.108,.353,'silver',(0,0,0))
                ball((x,.422,.706),(.099,.099,.122),'red')
                for z in [.403,.615]:drum((x,.422,z),.118,.061,'iron',(0,0,0))
                drum((x,.422,.336),.088,.085,'fire',(0,0,0))
                ball((x,.422,.281),(.053,.053,.092),'teal')
        else:
            block((0,.468,.473),(.343,.079,.233),strap,.044)
            if layer==16:drum((0,.375,.686),.096,.49,'sand',(0,90,0))
            for i in [-1,1]:
                block((.138*i,.483,.499),(.049,.059,.354),strap,.015)
                if layer==16:
                    drum((.138*i,.375,.686),.105,.045,'oak',(0,90,0))
                    block((.138*i,.52,.478),(.062,.023,.059),'brass',.01)
            if layer==18:
                for l,h in [(.176,.058),(.058,.176)]:block((0,.521,.48),(l,.025,h),'green',.009)
    joint='weapon'
    for layer,case,trim,lens in [(1,'red','brass','fire'),(2,'cobalt','gold','teal'),(3,'iron','silver','red'),(4,'hide','gold','ink'),(5,'teal','silver','ice'),(8,'plum','ink','pink')]:
        x=.369
        block((x,-.135,.454),(.098,.107,.195),'oak',.019)
        block((x,-.216,.533),(.193,.356,.161),case,.046)
        block((x,-.19,.623),(.086,.143,.046),trim,.017)
        drum((x,-.1,.526),.111,.077,trim)
        if layer==3:
            for i in [-1,1]:
                xx=x+.074*i
                drum((xx,-.359,.551),.077,.322,'ink')
                drum((xx,-.41,.551),.079,.181,'silver')
                ball((xx,-.53,.551),(.071,.117,.071),'red')
            continue
        drum((x,-.376,.536),.103,.348,case)
        for y in [-.247,-.504]:drum((x,y,.536),.12,.061,trim)
        if layer in [2,5,8]:
            for y in [-.32,-.378,-.436]:drum((x,y,.536),.115,.032,lens)
            ball((x,-.56,.536),(.083,.095,.083),lens)
        else:
            drum((x,-.552,.536),.121,.069,trim)
            drum((x,-.59,.536),.086,.014,'ink')
            drum((x,-.601,.536),.055,.013,lens)
            for side in [-1,1]:
                for y in [-.31,-.38,-.45]:
                    drum((x+side*.099,y,.536),.022,.014,'ink',(0,90,0))
    if 'forge' not in sys.argv:parcels(ball,block,drum,emblem,color)
def parcels(ball,block,drum,emblem,color):
    """Second delivery of duck parts: ten kitchen-and-toy weapons (20-29), suits 30-32, hats 33-35 and packs 36-38."""
    global layer
    def use(n,bone):
        global layer
        layer=n
        cell[0]=bone
    # ball, block and drum read the joint of the enclosing call, so every piece is re-tagged afterwards
    cell=['weapon'];seen=[len(parts)]
    def tag():
        for i in range(seen[0],len(parts)):parts[i]=(parts[i][0],cell[0])
        seen[0]=len(parts)
    def ring(p,R,r,c,rot=(90,0,0),squash=1):
        bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=28,minor_segments=10,location=p)
        o=bpy.context.object;o.scale=(1,1,squash);o.rotation_euler=[math.radians(i) for i in rot];finish(o,color(c),cell[0],0)
    def spike(p,r1,r2,d,c,rot):
        cone(p,r1,r2,d,color(c),cell[0],rot,0)
    x=.369
    def stock(c,trim):
        block((x,-.13,.45),(.1,.11,.2),c,.02);block((x,-.19,.53),(.17,.28,.15),trim,.045)
    # 20 bubble blower: soap bottle, wide pink hoop and a bubble about to leave
    use(20,'weapon');stock('rose','mint')
    drum((x,-.34,.54),.085,.26,'mint');drum((x,-.2,.68),.062,.17,'sky',(0,0,0));ball((x,-.2,.785),(.045,.045,.035),'rose')
    ring((x,-.52,.55),.15,.034,'rose');ball((x,-.55,.55),(.128,.06,.128),'bubble');ball((x+.13,-.6,.71),(.055,.055,.055),'bubble');tag()
    # 21 honey dipper: round jar and a carved dipper
    use(21,'weapon');stock('oak','hide')
    ball((x,-.27,.56),(.15,.17,.15),'amber');drum((x,-.27,.7),.09,.05,'cream',(0,0,0));ring((x,-.27,.58),.145,.02,'gold',(0,0,0))
    drum((x,-.47,.56),.028,.2,'sand')
    for i,r in enumerate([.07,.1,.112,.1,.07]):drum((x,-.5-i*.042,.56),r,.026,'sand')
    ball((x,-.66,.53),(.075,.05,.085),'amber');tag()
    # 22 boomerang spatula
    use(22,'weapon');drum((x,-.2,.5),.047,.3,'red',(96,0,0));ball((x,-.04,.49),(.058,.05,.058),'gold')
    drum((x,-.4,.53),.025,.2,'silver',(98,0,0));block((x,-.61,.57),(.31,.3,.036),'silver',.016,(-9,0,0))
    for i in [-1,0,1]:block((x+i*.085,-.6,.59),(.034,.19,.02),'iron',.006,(-9,0,0))
    tag()
    # 23 popcorn blunderbuss: striped bucket full to the brim
    use(23,'weapon');stock('oak','red');drum((x,-.3,.55),.08,.18,'brass')
    spike((x,-.46,.56),.175,.1,.26,'white',(90,0,0))
    for i in range(8):
        t=math.radians(i*45);block((x+math.cos(t)*.143,-.46,.56+math.sin(t)*.143),(.03,.25,.06),'red',.008,(0,-i*45,0))
    for dx,dz,r,c in [(0,0,.09,'cream'),(.09,.05,.066,'lemon'),(-.09,.04,.068,'white'),(.05,-.09,.062,'white'),(-.06,-.08,.066,'lemon'),(0,.11,.066,'cream')]:ball((x+dx,-.6,.56+dz),(r,r*.9,r),c)
    tag()
    # 24 watermelon mortar: the whole fruit sits in the barrel
    use(24,'weapon');stock('iron','rind');drum((x,-.31,.56),.145,.28,'iron');ring((x,-.44,.56),.15,.03,'brass')
    ball((x,-.5,.57),(.172,.115,.172),'melon')
    for i in range(8):
        t=math.radians(i*45+10);ball((x+math.cos(t)*.142,-.5,.57+math.sin(t)*.142),(.04,.125,.026),'rind',(0,-i*45-10+90,0))
    drum((x,-.6,.57),.168,.04,'melon');drum((x,-.618,.57),.152,.03,'white');drum((x,-.63,.57),.138,.03,'red')
    for i in range(6):
        t=math.radians(i*60);ball((x+math.cos(t)*.085,-.647,.57+math.sin(t)*.085),(.015,.008,.026),'coal',(0,90-i*60,0))
    tag()
    # 25 vacuum: clear dust tank, hose and a hungry flat nozzle
    use(25,'weapon');stock('coal','violet');drum((x,-.26,.57),.115,.25,'sky');ring((x,-.14,.57),.112,.026,'violet');ring((x,-.38,.57),.112,.026,'violet')
    for i in range(4):drum((x,-.41-i*.034,.555-i*.004),.062,.02,'coal' if i%2 else 'iron')
    block((x,-.6,.54),(.34,.13,.13),'violet',.035);block((x,-.667,.54),(.28,.02,.075),'coal',.01);ball((x,-.2,.7),(.03,.07,.03),'lemon');tag()
    # 26 rainbow lance
    use(26,'weapon');stock('violet','white');drum((x,-.35,.55),.088,.36,'white')
    for i,c in enumerate(['red','fire','lemon','green','sky','violet']):ring((x,-.22-i*.056,.55),.092,.024,c)
    ball((x,-.57,.55),(.07,.08,.07),'bubble');
    for a in range(0,360,72):
        t=math.radians(a);ball((x+math.sin(t)*.07,-.645,.55+math.cos(t)*.07),(.05,.02,.095),'lemon',(0,a,0))
    tag()
    # 27 durian catapult
    use(27,'weapon');stock('oak','hide');drum((x,-.3,.5),.05,.28,'oak')
    for i in [-1,1]:drum((x+i*.115,-.43,.55),.032,.2,'hide',(0,i*14,0))
    ball((x,-.49,.6),(.165,.185,.165),'durian')
    for a in range(0,360,45):
        for b in [-50,-15,20,55]:
            t=math.radians(a+(b%2)*22);u=math.radians(b);d=Vector((math.cos(t)*math.cos(u),math.sin(t)*math.cos(u),math.sin(u)))
            e=d.to_track_quat('Z','Y').to_euler();spike(Vector((x,-.49,.6))+d*.185,.042,.004,.085,'spike',[math.degrees(q) for q in e])
    tag()
    # 28 karaoke microphone
    use(28,'weapon');spike((x,-.26,.54),.1,.065,.42,'coal',(90,0,0));block((x,-.26,.635),(.04,.09,.022),'red',.008);ring((x,-.46,.54),.112,.03,'gold')
    ball((x,-.56,.54),(.14,.145,.14),'silver')
    for a in (0,45,90,135):ring((x,-.56,.54),.139,.009,'iron',(90 if a%90 else 0,a,0) if a else (90,0,0))
    ring((x,-.56,.54),.139,.009,'iron',(0,90,0));ball((x,-.03,.54),(.05,.04,.05),'rose');tag()
    # 29 fireworks battery: five bright tubes with pointed caps
    use(29,'weapon');stock('oak','coal')
    for i,c in enumerate(['red','lemon','sky','green','rose']):
        t=math.radians(i*72+90);dx,dz=math.cos(t)*.085,math.sin(t)*.085
        drum((x+dx,-.36,.56+dz),.058,.34,c);spike((x+dx,-.585,.56+dz),.068,.003,.12,'gold' if i%2 else 'white',(90,0,0))
    ring((x,-.27,.56),.15,.022,'brass');ring((x,-.44,.56),.15,.022,'brass');tag()
    def shell(c,band):
        ball((0,.02,.402),(.324,.343,.32),c,(-12,0,0))
        if band:ball((0,.013,.33),(.324,.347,.093),band)
    # 30 tiger suit
    use(30,'body');shell('tiger',None);ball((0,-.262,.4),(.18,.09,.21),'cream',(-12,0,0))
    for s in [-1,1]:
        for z,l in [(.52,.1),(.42,.125),(.32,.115)]:ball((s*.3,-.06+(.52-z)*.1,z),(.03,l,.026),'coal',(0,0,s*-8))
    for z in [.56,.46,.36]:ball((0,.315,z),(.13,.04,.026),'coal')
    ring((0,-.02,.63),.2,.045,'cream',(-12,0,0));ball((0,-.25,.6),(.05,.05,.05),'gold');tag()
    # 31 space suit
    use(31,'body');shell('white',None);ring((0,-.015,.64),.2,.05,'silver',(-12,0,0));ring((0,.015,.27),.315,.026,'cobalt',(-5,0,0))
    block((0,-.335,.45),(.2,.06,.13),'iron',.02,(-14,0,0))
    for i,c in enumerate(['red','lemon','green']):ball((-.058+i*.058,-.372,.465),(.021,.015,.021),c)
    for s in [-1,1]:ball((s*.29,-.02,.53),(.085,.12,.09),'white');ball((s*.335,-.03,.54),(.05,.07,.05),'red')
    tag()
    # 32 bee suit
    use(32,'body');shell('amber',None)
    for z,r in [(.5,.318),(.36,.34),(.22,.3)]:ring((0,.02,z),r-.028,.044,'coal',(-8,0,0),.9)
    for i in range(9):
        t=math.radians(i*40);ball((math.sin(t)*.19,-.02-math.cos(t)*.19,.635),(.075,.075,.06),'cream')
    tag()
    # 33 chef hat
    use(33,'head');drum((0,-.07,1.1),.255,.13,'white',(-6,0,0));ring((0,-.07,1.055),.258,.025,'red',(-6,0,0))
    for i in range(6):
        t=math.radians(i*60);ball((math.cos(t)*.17,-.06+math.sin(t)*.17,1.26),(.14,.14,.125),'white')
    ball((0,-.05,1.34),(.17,.17,.12),'white');tag()
    # 34 crown
    use(34,'head');ring((0,-.07,1.1),.235,.04,'gold',(-6,0,0),1.5);ring((0,-.07,1.06),.24,.024,'red',(-6,0,0))
    for i in range(7):
        t=math.radians(i*360/7-90);p=(math.cos(t)*.235,-.07+math.sin(t)*.235)
        spike((p[0],p[1],1.23),.066,.012,.2,'gold',(0,0,0));ball((p[0]*1.02,p[1],1.345),(.036,.036,.036),['red','sky','green'][i%3])
    ball((0,-.07,1.12),(.2,.2,.11),'red');tag()
    # 35 wizard hat with a bent tip
    use(35,'head');drum((0,-.07,1.085),.36,.035,'violet',(-6,0,0));ring((0,-.07,1.12),.235,.035,'lemon',(-6,0,0))
    spike((0,-.06,1.27),.245,.13,.33,'violet',(-6,0,0));spike((.02,.0,1.5),.135,.06,.22,'violet',(-26,8,0));spike((.05,.11,1.62),.066,.004,.18,'violet',(-70,14,0))
    for a,z,r in [(-90,1.25,.2),(-30,1.36,.17),(-150,1.35,.17),(40,1.24,.21),(140,1.25,.21)]:
        t=math.radians(a);ball((math.cos(t)*r,-.06+math.sin(t)*r,z),(.034,.034,.034),'lemon')
    tag()
    # 36 feather wings
    use(36,'body');block((0,.34,.5),(.16,.08,.22),'brass',.03)
    for s in [-1,1]:
        for i,(l,a) in enumerate([(.46,66),(.45,44),(.39,21),(.3,-5)]):
            t=math.radians(a);ball((s*(.1+math.cos(t)*l*.78),.385+i*.012,.5+math.sin(t)*l*.78),(l*.58,.045,.092),'white' if i%2==0 else 'bubble',(0,-s*a,0))
    tag()
    # 37 turtle shell
    use(37,'body');ball((0,.27,.45),(.315,.235,.33),'melon',(-10,0,0));ring((0,.25,.45),.315,.045,'cream',(80,0,0))
    for dx,dz in [(0,0),(.16,.1),(-.16,.1),(.16,-.12),(-.16,-.12),(0,.21),(0,-.22)]:
        q=math.sqrt(max(.05,1-(dx/.315)**2-(dz/.33)**2));ball((dx,.27+.235*q,.45+dz),(.072,.026,.072),'rind')
    tag()
    # 38 tea kettle boiler
    use(38,'body');ball((0,.4,.46),(.215,.19,.2),'copper');ring((0,.4,.44),.205,.026,'brass',(0,0,0));drum((0,.4,.66),.1,.05,'brass',(0,0,0));ball((0,.4,.71),(.04,.04,.04),'red')
    drum((.2,.42,.58),.034,.24,'copper',(0,38,0));ball((.29,.42,.72),(.07,.07,.06),'white');ball((.33,.43,.82),(.05,.05,.045),'white')
    ring((-.21,.4,.5),.09,.022,'oak',(90,0,0));drum((0,.4,.27),.11,.05,'fire',(0,0,0));tag()
def fortifications():
    from mathutils import Matrix
    # Reuse the six handheld weapon meshes on a rotating trunnion.
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    parts.clear()
    accessories()
    for obj,bn in list(parts):
        if bn!='weapon':
            bpy.data.objects.remove(obj,do_unlink=True)
            continue
        obj.data.transform(Matrix.Diagonal((1.48,1.8,1.52,1))@Matrix.Translation((-.369,.191,-.533)))
    palette={'gold':'ffba34','rim':'242f49','belt':'43516a','bolt':'e2e8ef','orange':'ff8021','mint':'67ffff','ash':'5c5261'}
    for i,c in enumerate(['506b83','c8d538','28c684','2a9dec','9454ee','f54652']):palette[str(i)]=c
    for name,rgb in palette.items():
        M[name]=mat('forge_'+name,[(int(rgb[i:i+2],16)/255)**2.2 for i in (0,2,4)])
    def box(loc,size,col,angle=0,tilt=0):
        bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
        o=bpy.context.object;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        o.rotation_euler=(tilt,0,angle)
        md=o.modifiers.new('chamfer','BEVEL');md.width=.035;md.segments=3
        finish(o,col,'root',0)
    def wheel(z,r,depth,col,n=12):
        bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=depth,location=(0,0,z))
        o=bpy.context.object;md=o.modifiers.new('machined','BEVEL');md.width=.024;md.segments=3
        finish(o,col,'root',0,False)
    def radial(r,z,sz,color,n,offset=0,tilt=0):
        for i in range(n):
            ang=2*math.pi*i/n+offset
            box((math.sin(ang)*r,-math.cos(ang)*r,z),sz,color,ang,tilt)
    # One base mesh per colour. Only one view is packed for these static pieces.
    for high in [0,1]:
        for color in range(6):
            c=str(color);start=len(parts);h=.8 if high else .57
            n=8 if high else 12
            wheel(.1,.716,.18,'rim',n);wheel(.185,.7,.098,'gold',n)
            wheel(.26,.646,.14,'belt',n);wheel(.19+h*.43,.611,h*.82,c,n)
            radial(.615,.155,(.321,.355,.233),'rim',4,math.pi/4)
            radial(.68,.285,(.295,.21,.103),'gold',4,math.pi/4)
            radial(.665,.421,(.231,.14,.31),c,4,math.pi/4,-.38)
            radial(.717,.465,(.136,.068,.094),'bolt',4,math.pi/4)
            if high:
                wheel(.546,.64,.092,'belt',8)
                radial(.618,.698,(.211,.108,.167),'gold',8)
                radial(.683,.694,(.12,.035,.074),'mint',8)
            wheel(h,.63,.113,'rim',n);wheel(h+.071,.53,.083,'gold',24)
            wheel(h+.156,.434,.125,'belt',24);wheel(h+.231,.352,.059,'rim',24)
            radial(.558,h+.046,(.056,.06,.043),'bolt',8,math.pi/8)
            for angle in [0,math.pi/2,math.pi,3*math.pi/2]:
                def badge(x,y,z):return (math.cos(angle)*x+math.sin(angle)*y,math.sin(angle)*x-math.cos(angle)*y,z)
                for col,r,y in [('rim',.156,.603),('gold',.126,.655)]:
                    sphere(badge(0,y,.384),(r,.048,r),col,'root',(0,0,math.degrees(angle)),subd=0)
                for side in [-1,1]:sphere(badge(.044*side,.696,.408),(.021,.021,.026),'rim','root',subd=0)
                sphere(badge(0,.711,.356),(.071,.042,.029),'orange','root',(0,0,math.degrees(angle)),subd=0)
            for o,_ in parts[start:]:o['piece']=10+high*6+color
    start=len(parts)
    wheel(.065,.73,.117,'ash',10)
    radial(.5,.15,(.297,.256,.223),'belt',7,.16,.48)
    for i in range(13):
        a=i*2.4
        box((.42*math.cos(a),.42*math.sin(a),.18+i*.01),(.24,.212,.223),['ash','rim','ash','gold'][i%4],a,a)
    for o,_ in parts[start:]:o['piece']=22
    scn=bpy.context.scene
    dg=bpy.context.evaluated_depsgraph_get()
    verts=[];faces=[];mats=[];total=0
    for o in scn.objects:
        if o.type!='MESH':continue
        mesh=o.evaluated_get(dg).data;mesh.calc_loop_triangles()
        m=mesh.materials[0];color=m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]
        layer=o['piece'] if 'piece' in o else int(m.name.split('_')[0][4:])
        v=np.array([[*a.co,*a.normal] for a in mesh.vertices],np.float32)
        verts.append(v)
        faces.append(np.array([[*(total+i for i in t.vertices),len(mats)] for t in mesh.loop_triangles],np.int32))
        total+=len(v);mats.append([layer,*color])
    dest.mkdir(exist_ok=True,parents=True)
    with open(dest/'topo','wb') as f:
        tri=np.vstack(faces)
        np.array([total,len(tri),len(mats)],np.int32).tofile(f)
        tri.tofile(f);np.array(mats,np.float32).tofile(f)
    np.vstack(verts).tofile(dest/'pose0')
    bpy.ops.wm.save_as_mainfile(filepath=str(dest/'forge.blend'))
if 'forge' in sys.argv:
    exec(compile(source.split('if VARIANT == "fork":')[0],str(src),'exec'))
    fortifications()
else:
    source=source.replace('# ---------- armature ----------','accessories()\n# ---------- armature ----------')
    exec(compile(source,str(src),'exec'))
    dest.mkdir(exist_ok=True,parents=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(dest/'maker.blend'))
