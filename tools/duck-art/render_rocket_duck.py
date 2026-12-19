"""python3 render_rocket_duck.py ASSET_DIR [--test]   Fork duck re-armed with a firecracker rocket tube.
Writes u_fork_rocket.webp (21 x 8 cells of 180x192: idle 4, walk 8, attack 4, death 5), raid_u_fork_rocket.webp (half size), p_fork_rocket.webp."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from household_kit import *
import numpy as np
from PIL import Image,ImageFilter
OUT=sys.argv[1];TEST='--test' in sys.argv
CW,CH,PPU,SS=180,192,86,1.35
Y=M('FFC91F',.42,coat=.25,var=.04);OR=M('FB7D18',.33,coat=.4,var=.04);ORD=M('D9560F',.4,var=.04);MOUTH=M('8E1F2A',.5);BROW=M('5A2F16',.55);BLUE=M('2D8BE8',.25,coat=.8)
CARD=M('D9A465',.6,coat=.1,var=.06);CARDD=M('B67D42',.6,var=.06);RED=M('E22B2B',.32,coat=.5,var=.04);TAPE=M('4FB7E8',.4,coat=.3)
def node(parent=None,loc=(0,0,0)):
    e=link(bpy.data.objects.new('joint',None));e.location=loc;e.parent=parent;return e
def attach(fn,parent):
    before=set(bpy.context.scene.objects);fn()
    for o in set(bpy.context.scene.objects)-before:
        if o.parent is None:o.parent=parent
def foot():
    toes=[rod((0,0,0),(x,-.17,-.015),.026,OR,r2=.030) for x in (-.09,0,.09)]
    merge([ball((0,-.08,-.012),(.085,.10,.022),OR)]+[ball((x,-.175,-.015),(.036,.045,.026),OR) for x in (-.09,0,.09)]+toes,OR,.012,4);rod((0,0,0),(0,.01,.14),.032,OR)
def trunk():
    merge([ball((0,.02,.36),(.30,.31,.30),Y),ball((0,.29,.40),(.12,.19,.09),Y,(.7,0,0)),ball((0,.40,.50),(.05,.10,.05),Y,(1.0,0,0)),ball((0,-.02,.60),(.20,.19,.19),Y)],Y,.018,8)
def skull():
    merge([ball((0,0,0),(.275,.26,.25),Y),ball((-.15,-.10,-.07),(.11,.11,.09),Y),ball((.15,-.10,-.07),(.11,.11,.09),Y)],Y,.016,6)
    for s in (-1,1):
        ball((s*.112,-.205,.055),(.100,.070,.108),white);ball((s*.092,-.258,.050),(.058,.030,.066),BLUE);ball((s*.087,-.279,.050),(.034,.018,.042),ink);ball((s*.087+.02,-.293,.076),.015,white)
        box((s*.118,-.262,.160),(.180,.055,.050),BROW,.022,(0,-s*.40,0))
    merge([ball((0,-.30,-.055),(.160,.165,.048),OR,(-.12,0,0)),ball((0,-.42,-.045),(.130,.070,.040),OR,(-.35,0,0)),ball((0,-.20,-.05),(.15,.09,.06),OR)],OR,.013,5)
    merge([ball((0,-.29,-.125),(.130,.135,.038),ORD),ball((0,-.20,-.10),(.12,.08,.05),ORD)],ORD,.013,4);ball((0,-.30,-.102),(.095,.105,.022),MOUTH)
    # red headband with a knot, so a rocket duck is told from a fork duck at a glance
    ring((0,.0,.135),.232,.035,RED,(-.10,0,0));ball((0,.25,.155),.05,RED)
    for a in (-.4,.35):ball((a*.18,.33,.10),(.032,.10,.045),RED,(-.5,0,a))
    for a in (-.5,0,.5):ball((a*.09,.0,.27),(.026,.032,.085),Y,(-.3,a,0))
def arm(s):
    def f():merge([ball((s*.10,-.02,0),(.13,.07,.075),Y),ball((s*.20,-.09,.0),(.085,.07,.06),Y)]+[ball((s*(.25+.015*k),-.13-.02*k,.035*(k-1)),(.06,.045,.028),Y) for k in range(3)],Y,.014,5)
    return f
def tube():
    with G((0,0,0),(pi/2,0,0)): # +Z is the muzzle, pointing to -Y
        lathe([(.105,-.46),(.125,-.46),(.125,.44),(.135,.46),(.135,.50),(.105,.50),(.10,.30)],CARD,seg=36,smooth=50);cyl((0,0,.20),.104,.02,ink)
        for z in (-.36,-.02,.30):cyl((0,0,z),.134,.055,TAPE)
        lathe([(.13,-.44),(.19,-.60),(.18,-.62),(.11,-.50)],CARDD,seg=32)
        for k in range(3):ring((0,0,-.28+k*.055),.126,.006,CARDD)
    box((0,-.16,-.19),(.05,.07,.17),wood,.02,(.25,0,0));box((0,.14,-.17),(.05,.06,.13),wood,.02)
    box((.10,-.12,.13),(.05,.12,.05),iron,.015);ring((.10,-.19,.17),.04,.010,gold,(pi/2,0,0))
def shell():
    with G((0,-.36,0),(pi/2,0,0)):
        cyl((0,0,.10),.088,.34,RED);lathe([(.094,.26),(.105,.28),(.06,.42),(.004,.50)],gold,seg=28);cyl((0,0,.20),.092,.035,gold);cyl((0,0,.06),.092,.03,M('FFF3D0'))
        for k in range(4):
            with G((0,0,-.06),(0,0,k*pi/2+.4)):box((.11,0,0),(.09,.018,.13),yellow,.008)
def stage():
    s=bpy.context.scene;s.render.engine='CYCLES';cy=s.cycles;cy.samples=14;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=2;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.06
    s.render.threads_mode='FIXED';s.render.threads=2;s.render.use_persistent_data=True
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.80,.88,1,1);bg.inputs[1].default_value=.95
    s.view_settings.view_transform='Standard';s.render.film_transparent=True;s.render.resolution_x=round(CW*SS);s.render.resolution_y=round(CH*SS);s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    f=Vector((0,0,(150.4-CH/2)/PPU/.661));d=bpy.data.cameras.new('c');c=link(bpy.data.objects.new('c',d));c.location=f+Vector((5,-5,8.01784));c.rotation_euler=(f-c.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=CH/PPU;s.camera=c
    for loc,e,ang,col in (((-3,-4,8.5),3.5,.15,(1,.95,.84)),((5,-1,3),.9,.5,(.8,.88,1)),((-1,5,3),1.0,.3,(1,.9,.75))):
        q=bpy.data.lights.new('sun','SUN');q.energy=e;q.angle=ang;q.color=col;o=link(bpy.data.objects.new('sun',q));o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
stage()
root=node();hip=node(root);fl=node(root,(-.14,-.02,.02));fr=node(root,(.14,-.02,.02));neck=node(hip,(0,-.05,.84));al=node(hip,(-.25,-.02,.46));ar=node(hip,(.25,-.02,.46));gun=node(hip,(.27,-.04,.80));load=node(gun);puff=node(root)
attach(foot,fl);attach(foot,fr);attach(trunk,hip);attach(skull,neck);attach(arm(-1),al);attach(arm(1),ar);attach(tube,gun);attach(shell,load)
def cloud():
    q=random.Random(3)
    for i in range(9):ball((q.uniform(-.28,.28),q.uniform(-.22,.22),q.uniform(.08,.34)),q.uniform(.13,.22),M('FFFFFF',.9,coat=0,var=.02))
attach(cloud,puff)
def rest():
    for o in (root,hip,fl,fr,neck,al,ar,gun,load,puff):o.rotation_euler=(0,0,0);o.scale=(1,1,1)
    hip.location=(0,0,0);fl.location=(-.14,-.02,.02);fr.location=(.14,-.02,.02);neck.location=(0,-.05,.84);gun.location=(.27,-.04,.80);load.location=(0,0,0);puff.scale=(.001,)*3
    al.rotation_euler=(.35,-.10,.55);ar.rotation_euler=(.55,-.95,-.05);gun.rotation_euler=(.10,0,0);neck.rotation_euler.x=-.30;root.location=(0,0,0)
def pose(c):
    rest()
    if c<4:
        b=S(tau*c/4);hip.scale=(1-.012*b,1-.012*b,1+.022*b);gun.rotation_euler.x=.10+.03*b
    elif c<12:
        p=tau*(c-4)/8;hip.location=(0,0,.035+.035*abs(S(p)));hip.rotation_euler=(.10,.10*S(p),0)
        for f,s in ((fl,1),(fr,-1)):f.location.y=-.02-.13*S(p)*s;f.location.z=.02+max(0,C(p)*s)*.12;f.rotation_euler.x=-.5*max(0,C(p)*s)
        gun.rotation_euler.x=.14+.06*S(2*p);al.rotation_euler.x=.35+.4*S(p)
    elif c<16:
        q=c-12
        if q==0:hip.scale=(1.07,1.07,.88);hip.rotation_euler.x=.12;gun.rotation_euler.x=-.02                      # crouch and aim
        if q==1:hip.scale=(.93,.95,1.08);hip.location=(0,.05,.0);hip.rotation_euler.x=-.17;gun.rotation_euler.x=.34;load.scale=(.001,)*3;neck.rotation_euler.x=-.20   # away it goes
        if q==2:hip.scale=(1.05,1.05,.93);hip.location=(0,.03,0);hip.rotation_euler.x=-.08;gun.rotation_euler.x=.20;load.scale=(.001,)*3
        if q==3:gun.rotation_euler.x=.16;load.location=(0,-.22,0);al.rotation_euler=(.9,-.5,.9)                    # a fresh rocket slides in
    else:
        q=c-16;back=[-.35,-1.15,-1.45,-1.45,-1.45][q];root.rotation_euler.x=back;root.location=(0,[0,-.04,-.10,-.08,-.05][q],[0,.08,.16,.10,.06][q]);g=[1,1,.95,.62,.26][q];root.scale=(g,g,g);al.rotation_euler=(0,.9,0);ar.rotation_euler=(0,-.9,0)
        if q>=3:puff.scale=(1.5,)*3 if q==3 else (2.9,)*3;puff.rotation_euler.x=1.45
def shoot():
    p=f'/tmp/rk_{os.getpid()}.png';bpy.context.scene.render.filepath=p;bpy.ops.render.render(write_still=True);im=Image.open(p).convert('RGBA').resize((CW,CH),Image.LANCZOS)
    a=im.getchannel('A');o=a.filter(ImageFilter.MaxFilter(3)).point(lambda v:int(v*.80));edge=Image.new('RGBA',im.size,(92,52,22,0));edge.putalpha(o);edge.alpha_composite(im);return edge   # the thin brown line every troop has
spin=node();root.parent=spin
rows=range(8);cols=range(21)
if TEST:rows,cols=(0,1,2,5),(0,6,12,13,15,17,19)
sheet=Image.new('RGBA',(CW*len(cols),CH*len(rows)))
for i,r in enumerate(rows):
    spin.rotation_euler.z=pi/2-r*pi/4
    for j,c in enumerate(cols):pose(c);sheet.paste(shoot(),(j*CW,i*CH))
    print('row',r,flush=True)
if TEST:sheet.save('/tmp/rk.png');sys.exit()
sheet.save(OUT+'/u_fork_rocket.webp',quality=90,method=6);sheet.resize((CW*21//2,CH*8//2),Image.LANCZOS).save(OUT+'/raid_u_fork_rocket.webp',quality=88,method=6)
s=bpy.context.scene;s.render.resolution_x=360;s.render.resolution_y=384;s.cycles.samples=48;pose(0);spin.rotation_euler.z=pi/2-1.35*pi/4;s.render.filepath='/tmp/rkp.png';bpy.ops.render.render(write_still=True)
p=Image.open('/tmp/rkp.png').convert('RGBA');p=p.crop(p.getbbox());p.resize((round(p.width*176/p.height),176),Image.LANCZOS).save(OUT+'/p_fork_rocket.webp',quality=92)
