"""python3 render_bag_duck.py ASSET_DIR [--test]   The plastic-bag balloon duck: one leg tied to a blown-up carrier bag, firecrackers in the wing.
Writes u_balloon.webp (21 x 8 cells of 176x288: idle 4, float 8, throw 4, fall 5), raid_u_balloon.webp (cells of 110x180) and p_balloon.webp."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from household_kit import *
from PIL import Image,ImageFilter
OUT=sys.argv[1];TEST='--test' in sys.argv
CW,CH,AY,TALL,SS=176,288,280,241,1.3
PPU,LIFT=68,-.84
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bagduck.py')).read()
exec(src[src.index('Y=M('):src.index('def foot(')].replace("film('FFFDF8')","film('E9ECEF')").replace("film('EA3440')","film('E02734')"))      # materials and the carrier bag of the first study
GOG=M('19B7A8',.3,coat=.8);LENS=M('173B57',.08,coat=1);SCARF=M('E5323A',.5,coat=.2,var=.05);SCARFD=M('B71F2C',.5,var=.05)
def node(parent=None,loc=(0,0,0)):
    e=link(bpy.data.objects.new('joint',None));e.location=loc;e.parent=parent;return e
def attach(fn,parent):
    before=set(bpy.context.scene.objects);fn()
    for o in set(bpy.context.scene.objects)-before:
        if o.parent is None:o.parent=parent
def foot(p,rot,sc=1):
    with G(p,rot,sc):
        toes=[rod((0,0,0),(x,-.20,-.03),.030,OR,r2=.034) for x in (-.11,0,.11)]
        merge([ball((0,-.10,-.02),(.10,.11,.022),OR),ball((0,0,0),(.05,.055,.045),OR)]+[ball((x,-.195,-.028),(.040,.048,.028),OR) for x in (-.11,0,.11)]+toes,OR,.011,4)
def crackers():
    r=M('E22B2B',.35,coat=.4)
    for x,y in ((-.06,0),(.06,0),(0,.10),(0,-.10)):
        cyl((x,y,0),.062,.32,r);cyl((x,y,.145),.065,.045,gold);cyl((x,y,-.145),.065,.045,gold)
    ring((0,0,0),.128,.020,STRAP);pipe([(0,0,.16),(.02,0,.25),(.08,0,.30)],.014,STRAP)
    ball((.09,0,.32),.05,M('FFF2B0',emit=7))
    for i in range(8):
        a=tau*i/8;rod((.09+.05*C(a),0,.32+.05*S(a)),(.09+.125*C(a),0,.32+.125*S(a)),.014,M('FFB52E',emit=5),r2=.003)
def trunk():
    merge([ball((0,.03,.30),(.30,.31,.29),Y),ball((0,.30,.40),(.12,.18,.09),Y,(.75,0,0)),ball((.04,.40,.50),(.05,.10,.05),Y,(1.0,0,0)),ball((0,-.02,.55),(.18,.18,.18),Y)],Y,.017,8)
    ball((0,-.135,.28),(.235,.18,.215),Y2)
    # a red scarf, its tails pulled down by gravity (the duck hangs head first)
    ring((0,-.03,.615),.185,.052,SCARF,(-.08,0,0));ball((-.12,-.185,.62),.062,SCARFD)
    # a strap with spare firecrackers across the belly
    pipe([(-.22,-.20,.46),(-.06,-.325,.36),(.13,-.315,.22),(.245,-.16,.12)],.026,STRAP)
    for x,y,z in ((-.10,-.325,.38),(.015,-.345,.30),(.125,-.335,.215)):
        with G((x,y,z),(0,.75,0)):cyl((0,0,0),.036,.13,M('E22B2B',.35,coat=.4));cyl((0,0,.055),.038,.022,gold);cyl((0,0,-.055),.038,.022,gold)
    # the tied leg, stretched straight, with the bag's string knotted round it
    rod((.12,.02,.10),(.12,.02,-.26),.038,OR);foot((.12,.02,-.28),(1.15,0,.2),1.05)
    for z,c in ((-.17,'FFFDF8'),(-.130,'E8323C'),(-.205,'FFFDF8')):ring((.12,.02,z),.052,.025,M(c,.3,coat=.5))
def tails():
    for x,a,l in ((-.03,-.16,.24),(.05,.14,.19)):
        with G((x,-.03,l*.55),(0,a,0)):box((0,0,0),(.095,.030,l*1.25),SCARF,.014);box((0,-.002,l*.52),(.097,.032,.05),M('FFF6E4',.5),.014)
def freeleg():rod((0,0,0),(-.04,-.05,-.20),.036,OR);foot((-.045,-.06,-.22),(.55,.25,-.35),1.1)
def skull():
    merge([ball((0,0,0),(.295,.275,.265),Y),ball((-.16,-.11,-.06),(.12,.12,.10),Y),ball((.16,-.11,-.06),(.12,.12,.10),Y)],Y,.015,6)
    for s in (-1,1):
        ball((s*.122,-.215,.055),(.112,.078,.120),white);ball((s*.100,-.274,.050),(.066,.032,.074),BLUE);ball((s*.095,-.297,.050),(.039,.019,.047),ink);ball((s*.095+.023,-.311,.080),.018,white)
        box((s*.130,-.280,.170),(.195,.058,.054),BROW,.022,(0,-s*.36,0))
    merge([ball((0,-.31,-.045),(.178,.175,.052),OR,(-.16,0,0)),ball((0,-.435,-.025),(.145,.075,.044),OR,(-.42,0,0)),ball((0,-.20,-.04),(.16,.10,.07),OR)],OR,.012,5)
    with G((0,-.20,-.09),(.55,0,0)):
        merge([ball((0,-.10,-.035),(.142,.155,.042),ORD),ball((0,0,-.02),(.13,.08,.05),ORD)],ORD,.012,4);ball((0,-.100,-.012),(.112,.122,.028),MOUTH);ball((0,-.105,.008),(.064,.090,.025),TNG)
    # goggles pushed up on the forehead
    ring((0,.0,.185),.222,.030,STRAP,(-.22,0,0))
    for s in (-1,1):
        with G((s*.098,-.205,.262),(-.62,0,s*.20)):
            with G((0,0,0),(pi/2,0,0)):cyl((0,0,0),.098,.07,GOG);cyl((0,0,.038),.072,.02,LENS)
            ball((-.028,-.052,.028),(.020,.008,.015),white)
    box((0,-.232,.262),(.06,.04,.035),GOG,.012)
    for a in (-.5,0,.5):ball((a*.11,.10,.285),(.028,.034,.095),Y,(-.5,a,0))
def wing(side):
    def f():
        b=[ball((side*.16,0,0),(.20,.070,.102),Y)]
        for k,a in enumerate((-.42,0,.42)):b.append(ball((side*(.37-.03*abs(k-1)),0,.077*(k-1)*1.1),(.122,.045,.050),Y,(0,-side*a*.8,0)))
        merge(b,Y,.015,5)
    return f
def stage():
    s=bpy.context.scene;s.render.engine='CYCLES';cy=s.cycles;cy.samples=16;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=3;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.05
    s.render.threads_mode='FIXED';s.render.threads=2;s.render.use_persistent_data=True
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.80,.88,1,1);bg.inputs[1].default_value=.95
    s.view_settings.view_transform='Standard';s.render.film_transparent=True;s.render.resolution_x=round(CW*SS);s.render.resolution_y=round(CH*SS);s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    f=Vector((0,0,LIFT+(AY-CH/2)/PPU/.661));d=bpy.data.cameras.new('c');c=link(bpy.data.objects.new('c',d));c.location=f+Vector((5,-5,8.01784));c.rotation_euler=(f-c.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=CH/PPU;s.camera=c
    for loc,e,ang,col in (((-3,-4,8.5),3.5,.15,(1,.95,.84)),((5,-1,3),.9,.5,(.8,.88,1)),((-1,5,3),1.0,.3,(1,.9,.75))):
        q=bpy.data.lights.new('sun','SUN');q.energy=e;q.angle=ang;q.color=col;o=link(bpy.data.objects.new('sun',q));o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
stage()
TOP=2.02;K=1.28
spin=node();root=node(spin);hang=node(root,(0,0,TOP));tilt=node(hang);flip=node(tilt);duck=node(flip,(-.12*K,-.02,.24));duck.scale=(K,)*3
neck=node(duck,(0,-.05,.80));wl=node(duck,(-.27,0,.40));wr=node(duck,(.27,0,.40));leg=node(duck,(-.12,0,.08));grip=node(wr,(.40,-.06,0));tail=node(duck,(-.12,-.19,.62));bagn=node(hang,(0,0,.60));cord=node(hang);puff=node(root);dropn=node(root)
attach(trunk,duck);attach(skull,neck);attach(wing(-1),wl);attach(wing(1),wr);attach(freeleg,leg);attach(crackers,grip);attach(tails,tail);attach(crackers,dropn)
attach(lambda:bag((0,0,0),.92,0,0),bagn);attach(lambda:pipe([(0,0,-.02),(.03,0,.14),(-.03,0,.34),(0,0,.60)],.024,M('FFFDF8',.3,coat=.5)),cord)
def cloud():
    q=random.Random(3)
    for i in range(9):ball((q.uniform(-.34,.34),q.uniform(-.26,.26),q.uniform(-.2,.2)),q.uniform(.15,.26),M('FFFFFF',.9,coat=0,var=.02))
attach(cloud,puff)
NO=(.001,)*3
def rest():
    root.location=(0,0,0);root.rotation_euler=(0,0,0);root.scale=(1,1,1);hang.rotation_euler=(0,0,0);tilt.rotation_euler=(-.44,0,0);flip.rotation_euler=(0,pi+.10,0)
    neck.rotation_euler=(.12,0,0);wl.rotation_euler=(0,.55,-.15);wr.rotation_euler=(.15,.10,.25);leg.rotation_euler=(.5,0,0);tail.rotation_euler=(.10,0,0);bagn.rotation_euler=(0,0,0);bagn.scale=(1,1,1);cord.scale=(1,1,1);grip.scale=(1,1,1);dropn.scale=NO;puff.scale=NO
def pose(c):
    rest()
    if c<4:
        p=tau*c/4;hang.rotation_euler=(0,.07*S(p),0);bagn.rotation_euler=(0,-.05*S(p),0);b=.02*C(p);bagn.scale=(1+b,1+b,1-b);wl.rotation_euler.y=.55+.28*S(p);wr.rotation_euler.y=.10-.16*S(p);leg.rotation_euler.x=.5+.22*C(p);neck.rotation_euler.y=.06*S(p)
    elif c<12:
        p=tau*(c-4)/8;hang.rotation_euler=(.12+.05*C(p),.15*S(p),0);bagn.rotation_euler=(-.10,-.10*S(p),0);bagn.scale=(1+.03*S(p),1+.03*S(p),1-.03*S(p))
        wl.rotation_euler=(0,.45+.60*S(2*p),-.15);wr.rotation_euler=(.15,-.05-.35*S(2*p),.25);leg.rotation_euler.x=.45+.55*S(p);neck.rotation_euler=(.14,.10*S(p+.6),0);tail.rotation_euler=(.10,.35*S(p-.7),0)
    elif c<16:
        q=c-12
        if q==0:wr.rotation_euler=(-.2,.85,-.5);wl.rotation_euler.y=.2;tilt.rotation_euler.x=-.36;bagn.scale=(.97,.97,1.04);hang.rotation_euler.y=.10     # wind up
        if q==1:wr.rotation_euler=(.3,-.95,.75);wl.rotation_euler.y=1.0;tilt.rotation_euler.x=-.50;grip.scale=NO;bagn.scale=(1.05,1.05,.95);leg.rotation_euler.x=1.1;dropn.scale=(1.12,)*3;dropn.location=(.36,-.40,.50);dropn.rotation_euler=(.3,-.8,.3)
        if q==2:wr.rotation_euler=(.3,-.60,.6);wl.rotation_euler.y=.8;tilt.rotation_euler.x=-.58;grip.scale=NO;bagn.scale=(1.03,1.03,.97);root.location=(0,0,.07)
        if q==3:wr.rotation_euler=(.2,-.15,.4);grip.scale=(.7,)*3;root.location=(0,0,.03)                                                                    # the next bundle comes out
    else:                                                # the bag bursts and down he goes
        q=c-16;hang.rotation_euler=(0,[.18,.36,.55,.9,.9][q],0);wl.rotation_euler.y=1.2;wr.rotation_euler.y=-1.0;grip.scale=NO;tilt.rotation_euler.x=[-.40,-.25,-.12,-.3,-.3][q];leg.rotation_euler.x=[1,1.3,.2,.2,.2][q]
        bagn.scale=[(.86,.86,.80),(.55,.50,.62),(.34,.22,.50),(.26,.16,.40),NO][q];bagn.location.z=.60;root.location=(0,0,[-.02,-.35,-.85,-.95,-.9][q])
        g=[1,1,.95,.62,.25][q];root.scale=(g,)*3
        if q>=3:root.location.z=.1;puff.location=(0,-.1,.9);puff.scale=((1.5,)*3,(3.4,)*3)[q-3]
def shoot():
    p=f'/tmp/bg_{os.getpid()}.png';bpy.context.scene.render.filepath=p;bpy.ops.render.render(write_still=True);im=Image.open(p).convert('RGBA').resize((CW,CH),Image.LANCZOS)
    a=im.getchannel('A');o=a.filter(ImageFilter.MaxFilter(3)).point(lambda v:int(v*.80));edge=Image.new('RGBA',im.size,(92,52,22,0));edge.putalpha(o);edge.alpha_composite(im);return edge   # the thin brown line every troop has
rows=range(8);cols=range(21)
if TEST:rows,cols=(0,1,3,6),(0,5,8,12,13,15,17,19)
sheet=Image.new('RGBA',(CW*len(cols),CH*len(rows)));marks=[]
for i,r in enumerate(rows):
    spin.rotation_euler.z=pi/2-r*pi/4
    for j,c in enumerate(cols):
        pose(c);im=shoot();sheet.paste(im,(j*CW,i*CH));marks.append((r,c,im.getchannel('A').point(lambda v:255*(v>40)).getbbox()))
    print('row',r,flush=True)
print('boxes: left',min(m[2][0] for m in marks),'right',max(m[2][2] for m in marks),'top',min(m[2][1] for m in marks if m[1]<16),'bottom',max(m[2][3] for m in marks if m[1]<16),flush=True)
if TEST:
    print(marks);sheet.save('/tmp/bagtest.png');sys.exit()
sheet.save(OUT+'/u_balloon.webp',quality=90,method=6)
small=Image.new('RGBA',(110*21,180*8))
for r in range(8):
    for c in range(21):small.paste(sheet.crop((c*CW,r*CH,c*CW+CW,r*CH+CH)).resize((110,180),Image.LANCZOS),(c*110,r*180))
small.save(OUT+'/raid_u_balloon.webp',quality=89,method=6)
s=bpy.context.scene;s.render.resolution_x=CW*3;s.render.resolution_y=CH*3;s.cycles.samples=64;pose(0);spin.rotation_euler.z=pi/2-1.35*pi/4;s.render.filepath='/tmp/bgp.png';bpy.ops.render.render(write_still=True)
p=Image.open('/tmp/bgp.png').convert('RGBA');p=p.crop(p.getbbox());p.resize((round(p.width*256/p.height),256),Image.LANCZOS).save(OUT+'/p_balloon.webp',quality=93)
