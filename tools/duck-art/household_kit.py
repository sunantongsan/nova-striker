import bpy, math, random, sys, time
from mathutils import Vector, Matrix, Euler
pi=math.pi; tau=math.tau; S=math.sin; C=math.cos
bpy.ops.wm.read_factory_settings(use_empty=True)
MATS={}
def lin(h):
    v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in v]+[1]
def M(h,rough=.42,metal=0,emit=0,coat=.15,var=.10,bump=0,scale=7):
    k=(h,rough,metal,emit,coat,var,bump,scale)
    if k in MATS:return MATS[k]
    m=bpy.data.materials.new(h);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links
    b=n.get('Principled BSDF');c=lin(h)
    b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.2
    if emit:
        b.inputs['Base Color'].default_value=c;b.inputs['Emission Color'].default_value=c;b.inputs['Emission Strength'].default_value=emit
    else:
        # crevices go darker and more saturated, broad noise breaks up flat paint
        ao=n.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.22;ao.samples=6
        r=n.new('ShaderNodeValToRGB');l.new(ao.outputs['AO'],r.inputs[0])
        mx=max(c[:3]);d=[(x/mx)**1.5*mx*.42 for x in c[:3]]+[1]
        r.color_ramp.elements[0].position=.25;r.color_ramp.elements[0].color=d
        r.color_ramp.elements[1].position=.85;r.color_ramp.elements[1].color=c
        g=n.new('ShaderNodeTexCoord');o=n.new('ShaderNodeObjectInfo')
        nz=n.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=scale;nz.inputs['Detail'].default_value=3
        geo=n.new('ShaderNodeNewGeometry');l.new(geo.outputs['Position'],nz.inputs['Vector'])
        hs=n.new('ShaderNodeHueSaturation')
        mp=n.new('ShaderNodeMapRange');l.new(nz.outputs[0],mp.inputs[0])
        mp.inputs[1].default_value=.3;mp.inputs[2].default_value=.7;mp.inputs[3].default_value=1-var;mp.inputs[4].default_value=1+var
        ad=n.new('ShaderNodeMath');ad.operation='MULTIPLY_ADD';l.new(o.outputs['Random'],ad.inputs[0]);ad.inputs[1].default_value=var;l.new(mp.outputs[0],ad.inputs[2])
        l.new(ad.outputs[0],hs.inputs['Value']);l.new(r.outputs[0],hs.inputs['Color']);l.new(hs.outputs[0],b.inputs['Base Color'])
        if bump:
            bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.03
            l.new(nz.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],b.inputs['Normal'])
    MATS[k]=m;return m
def glass(h,alpha=.25):
    k=('g',h,alpha)
    if k in MATS:return MATS[k]
    m=bpy.data.materials.new('glass'+h);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=lin(h);b.inputs['Roughness'].default_value=.06;b.inputs['Alpha'].default_value=alpha;b.inputs['Coat Weight'].default_value=1
    MATS[k]=m;return m
cream=M('FFF1D2');white=M('FFFAEC');gold=M('F6B52E',.28,.45,coat=.5);brass=M('D98E2B',.3,.55);red=M('D8332B');deepred=M('9E2023')
wood=M('9A5B30',.6,coat=0,var=.18,bump=.3,scale=11);oak=M('C98545',.55,coat=0,var=.18,bump=.3,scale=11);dwood=M('6B3C24',.65,coat=0,var=.15)
stone=M('A9A6A0',.75,coat=0,var=.16,bump=.45,scale=9);stone2=M('8E9099',.75,coat=0,var=.16,bump=.45,scale=9);pad=M('D9CBB8',.8,coat=0,var=.06,bump=.15)
iron=M('4A5566',.35,.6);steel=M('A9B8C8',.25,.7);ink=M('1F2430',.35);yellow=M('FFC928',.45);beak=M('F57F1E',.35);teal=M('1FA39A')
copper=M('CF7140',.28,.65);blue=M('2F6FD0');navy=M('20407F');olive=M('71803A',.5);pink=M('F0569A',.3,coat=.6);mag=M('B52A78',.35,coat=.5)
def link(o):bpy.context.scene.collection.objects.link(o);return o
def obj(name,v,f,mat,smooth=40,bevel=0,sub=0,seg=3):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(p) for p in v],[],f)
    for x in (mat if isinstance(mat,(list,tuple)) else [mat]):me.materials.append(x)
    me.validate();me.update()
    o=link(bpy.data.objects.new(name,me))
    for p in me.polygons:p.use_smooth=True
    if sub:
        s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=sub
    else:
        me.set_sharp_from_angle(angle=math.radians(smooth))
    if bevel:
        for e in me.polygons:e.use_smooth=True
        b=o.modifiers.new('b','BEVEL');b.width=bevel;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=.6;b.harden_normals=True
    return o
def box(p,s,mat,bevel=.035,rot=(0,0,0),taper=1):
    x,y,z=[a/2 for a in s];t=taper
    v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x*t,-y*t,z),(x*t,-y*t,z),(x*t,y*t,z),(-x*t,y*t,z)]
    o=obj('box',v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat,bevel=min(bevel,min(s)*.45))
    o.location=p;o.rotation_euler=rot;return o
def lathe(prof,mat,p=(0,0,0),rot=(0,0,0),seg=48,sub=0,smooth=35,sx=1,sy=1):
    v=[];f=[];n=len(prof)
    for r,z in prof:
        for i in range(seg):v.append((r*C(tau*i/seg)*sx,r*S(tau*i/seg)*sy,z))
    for j in range(n-1):
        for i in range(seg):
            a=j*seg+i;b=j*seg+(i+1)%seg;f.append((a,b,b+seg,a+seg))
    f.append(tuple(range(seg-1,-1,-1)));f.append(tuple(range((n-1)*seg,n*seg)))
    o=obj('lathe',v,f,mat,smooth=smooth,sub=sub);o.location=p;o.rotation_euler=rot;return o
def cyl(p,r,h,mat,rot=(0,0,0),seg=40,b=.02,r2=None):
    r2=r if r2 is None else r2;b=min(b,h*.4,r*.5)
    return lathe([(r-b,-h/2),(r-b*.3,-h/2+b*.3),(r,-h/2+b),(r2,h/2-b),(r2-b*.3,h/2-b*.3),(r2-b,h/2)],mat,p,rot,seg,smooth=50)
def ball(p,r,mat,rot=(0,0,0),seg=32):
    if not isinstance(r,(tuple,list)):r=(r,r,r)
    pr=[(max(.001,S(pi*i/16)),-C(pi*i/16)) for i in range(17)]
    o=lathe(pr,mat,p,rot,seg,smooth=180);o.scale=r;return o
def ring(p,R,r,mat,rot=(0,0,0),seg=48,k=12):
    v=[];f=[]
    for i in range(seg):
        for j in range(k):
            a=tau*i/seg;b=tau*j/k;v.append(((R+r*C(b))*C(a),(R+r*C(b))*S(a),r*S(b)))
            f.append((i*k+j,((i+1)%seg)*k+j,((i+1)%seg)*k+(j+1)%k,i*k+(j+1)%k))
    o=obj('ring',v,f,mat,180);o.location=p;o.rotation_euler=rot;return o
def pipe(pts,r,mat,res=10,cyclic=False):
    d=bpy.data.curves.new('pipe','CURVE');d.dimensions='3D';d.resolution_u=res;d.bevel_depth=r;d.bevel_resolution=4;d.use_fill_caps=True
    s=d.splines.new('BEZIER');s.bezier_points.add(len(pts)-1);s.use_cyclic_u=cyclic
    for q,p in zip(s.bezier_points,pts):q.co=p;q.handle_left_type=q.handle_right_type='AUTO'
    d.materials.append(mat);return link(bpy.data.objects.new('pipe',d))
def rod(a,b,r,mat,r2=None):
    a,b=Vector(a),Vector(b);o=cyl((a+b)/2,r,(b-a).length,mat,b=.01,r2=r2,seg=24)
    o.rotation_mode='QUATERNION';o.rotation_quaternion=(b-a).to_track_quat('Z','Y');return o
def plate(pts,th,mat,p=(0,0,0),rot=(0,0,0),bevel=.015):
    """flat outline in XZ facing -Y, extruded"""
    n=len(pts);v=[(x,-th/2,z) for x,z in pts]+[(x,th/2,z) for x,z in pts]
    ar=sum(pts[i][0]*pts[(i+1)%n][1]-pts[(i+1)%n][0]*pts[i][1] for i in range(n))
    f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[((i+1)%n,i,i+n,(i+1)%n+n) for i in range(n)]
    if ar<0:f=[tuple(reversed(q)) for q in f]
    o=obj('plate',v,f,mat,30,bevel=bevel,seg=2);o.location=p;o.rotation_euler=rot;return o
def star(r,k=.45,n=5):return [((r if i%2==0 else r*k)*S(pi*i/n),(r if i%2==0 else r*k)*C(pi*i/n)) for i in range(2*n)]
def gearpts(r,teeth=10,d=.2):
    o=[]
    for i in range(teeth):
        for a,q in ((-.30,1-d),(-.20,1),(.20,1),(.30,1-d)):
            t=tau*(i+a)/teeth;o.append((r*q*S(t),r*q*C(t)))
    return o
def gear(p,r,mat,rot=(0,0,0),th=.09,teeth=10,hub=None):
    with G(p,rot):
        plate(gearpts(r,teeth),th,mat,bevel=.014);ring((0,-th/2,0),r*.58,r*.06,hub or brass,(pi/2,0,0));cyl((0,-th*.4,0),r*.28,th*1.4,hub or iron,(pi/2,0,0));cyl((0,-th*.9,0),r*.13,th,gold,(pi/2,0,0))
class G:
    """everything created inside is moved as one piece"""
    def __init__(s,loc=(0,0,0),rot=(0,0,0),sc=1):s.l,s.r,s.s=loc,rot,sc
    def __enter__(s):s.b=set(bpy.context.scene.objects);return s
    def __exit__(s,*a):
        e=link(bpy.data.objects.new('grp',None))
        for o in set(bpy.context.scene.objects)-s.b-{e}:
            if o.parent is None:o.parent=e
        e.location=s.l;e.rotation_euler=s.r;e.scale=(s.s,)*3 if not isinstance(s.s,tuple) else s.s
R=random.Random(4)
def stones(r,z,h,n,depth=.22,mats=None,sq=False):
    mats=mats or [stone,stone2,stone]
    for i in range(n):
        a=tau*(i+.5)/n;w=tau*r/n*.96
        box((r*C(a),r*S(a),z+h/2),(depth,w,h*R.uniform(.9,1.06)),mats[i%len(mats)],.05,(0,0,a))
def kernel():
    """one popcorn flake mesh, reused"""
    if 'kern' in bpy.data.meshes:return bpy.data.meshes['kern']
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.01,location=(0,0,0));bpy.data.objects.remove(bpy.context.object)
    import bmesh
    bm=bmesh.new();q=random.Random(2)
    for i in range(7):
        a=q.uniform(0,tau);z=q.uniform(-.5,.9);t=math.sqrt(max(0,1-z*z))
        m=Matrix.Translation((.55*t*C(a),.55*t*S(a),.55*z))@Matrix.Diagonal((q.uniform(.42,.6),q.uniform(.42,.6),q.uniform(.42,.6),1))
        bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1,matrix=m)
    nb=len(bm.faces);bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.5,matrix=Matrix.Translation((0,0,-.55)))
    me=bpy.data.meshes.new('kern');bm.faces.ensure_lookup_table()
    for i,f in enumerate(bm.faces):f.smooth=True;f.material_index=1 if i>=nb else 0
    bm.to_mesh(me);me.materials.append(M('FFF8DC',.6,coat=0,var=.04));me.materials.append(M('FFB52E',.4,var=.04));return me
def pop(p,s):
    o=link(bpy.data.objects.new('pop',kernel()));o.location=p;o.scale=(s,)*3;o.rotation_euler=(R.uniform(0,tau),R.uniform(0,tau),R.uniform(0,tau));return o
def merge(objs,mat,vox=.02,it=6):
    """weld overlapping volumes into one smooth sculpted skin"""
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();import bmesh
    bm=bmesh.new()
    for o in objs:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));me.transform(o.matrix_world);bm.from_mesh(me)
    me=bpy.data.meshes.new('skin');bm.to_mesh(me)
    for o in objs:bpy.data.objects.remove(o)
    me.materials.clear();me.materials.append(mat);o=link(bpy.data.objects.new('skin',me))
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=vox;r.use_smooth_shade=True
    s=o.modifiers.new('s','SMOOTH');s.factor=.5;s.iterations=it;return o
def duck(p,rot=0,sc=1,hat=None,arms='down',angry=True,col=None):
    col=col or yellow
    with G(p,(0,0,rot),sc):
        merge([ball((0,.02,.27),(.235,.25,.235),col),ball((0,.22,.36),(.12,.16,.09),col,(.7,0,0)),ball((0,-.03,.47),(.14,.14,.16),col),ball((0,-.05,.66),(.225,.21,.21),col)],col,.018,8)
        ball((0,-.15,.27),(.17,.12,.17),M('FFE27A',.5))
        for s in (-1,1):
            ball((s*.10,-.10,.035),(.085,.13,.035),beak);cyl((s*.10,-.02,.07),.03,.1,beak)
            if arms=='up':ball((s*.25,-.10,.42),(.065,.10,.17),col,(.6,s*.75,0))
            elif arms=='fwd':ball((s*.21,-.20,.34),(.07,.18,.08),col,(0.25,0,-s*.25))
            else:ball((s*.235,.02,.29),(.06,.15,.12),col,(.35,0,0))
            ball((s*.10,-.205,.725),(.088,.06,.10),white);ball((s*.088,-.257,.715),(.045,.022,.056),ink);ball((s*.088+.016,-.277,.742),.016,white)
            if angry:box((s*.105,-.25,.815),(.155,.045,.04),M('7A3E14'),.012,(0,-s*.0+s*-.42,0))
        merge([ball((0,-.27,.63),(.125,.13,.04),beak,(-.12,0,0)),ball((0,-.33,.645),(.10,.07,.035),beak,(-.3,0,0))],beak,.012,4)
        ball((0,-.25,.585),(.09,.10,.03),M('D4571B'),(.2,0,0))
        if hat is None:
            for a in (-.5,0,.5):ball((a*.08,-.03,.90),(.025,.03,.075),col,(-.3,a,0))
        else:hat()
def grassless():pass
def pads(w=2.0):
    box((0,0,.06),(w,w,.12),pad,.05);box((0,0,.13),(w-.12,w-.12,.05),M('E6DAC8',.8,coat=0,var=.05),.02)
    for x in (-1,1):
        for y in (-1,1):box((x*(w/2-.17),y*(w/2-.17),.16),(.15,.15,.03),M('E8824A',.6),.02)
def lamp(p,h=.5):
    x,y,z=p;cyl((x,y,z+.05),.09,.10,iron);cyl((x,y,z+h/2),.045,h,iron);cyl((x,y,z+h),.075,.04,gold);ball((x,y,z+h+.09),.085,M('FFC35A',emit=2.2))
def crate(p,s=.26,rot=0,mat=None):
    with G(p,(0,0,rot)):
        box((0,0,s/2),(s*.92,s*.92,s*.92),mat or oak,.01)
        for a in range(4):
            with G((0,0,s/2),(0,0,a*pi/2)):
                for q in (-1,1):box((0,-s*.47,q*s*.42),(s,.035,s*.16),wood,.01);box((q*s*.42,-s*.47,0),(s*.16,.035,s),wood,.01)
def window(p,w,h,rot=(0,0,0),frame=None):
    with G(p,rot):
        box((0,0,0),(w+.1,.07,h+.1),frame or cream,.02);box((0,-.03,0),(w,.03,h),M('FFC648',emit=1.1),.01);box((0,-.05,0),(.025,.02,h),dwood,.005);box((0,-.05,0),(w,.02,.025),dwood,.005);box((0,-.06,-h/2-.06),(w+.16,.10,.05),frame or cream,.02)
def render(path,size=900,focus=.95,span=3.4,samples=72):
    s=bpy.context.scene;s.render.engine='CYCLES';cy=s.cycles;cy.samples=samples;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=5;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.03
    s.render.threads_mode='FIXED';s.render.threads=2
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.78,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.72
    s.view_settings.view_transform='Standard';s.view_settings.look='None'
    s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=size;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    f=Vector((0,0,focus));d=bpy.data.cameras.new('c');c=link(bpy.data.objects.new('c',d));c.location=f+Vector((5,-5,8.01784));c.rotation_euler=(f-c.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=span;s.camera=c
    def sun(loc,e,ang,col):
        q=bpy.data.lights.new('sun','SUN');q.energy=e;q.angle=ang;q.color=col;o=link(bpy.data.objects.new('sun',q));o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    sun((-3,-4,8.5),3.7,.10,(1,.93,.80));sun((5,-1,3),.8,.5,(.75,.86,1));sun((-1,5,3),1.1,.3,(1,.9,.75))
    g=obj('ground',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],M('6FA83C'));g.is_shadow_catcher=True
    t=time.time();s.render.filepath=path;bpy.ops.render.render(write_still=True);print('rendered',path,round(time.time()-t,1),'s')
