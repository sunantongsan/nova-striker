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
        sand='edb659', oak='602f23',cream='fff1cd',fire='ff791d')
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
