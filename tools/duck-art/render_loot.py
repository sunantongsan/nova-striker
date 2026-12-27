"""python3 render_loot.py OUT [NAME ...]   Prize boxes (6 lid frames of 320x320 in a row) and fitted items (one 256px picture each)."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from household_kit import *
from PIL import Image
OUT=sys.argv[1];want=sys.argv[2:]
CARD=M('E3B06C',.72,coat=0,var=.07);CARD2=M('CF9550',.72,coat=0,var=.08);TAPE=M('F7E6B8',.35,coat=.4,var=.03);GLOW=M('FFD75A',emit=3.2);HOT=M('FFF3B8',emit=4.5)
RED=M('E5342C',.3,coat=.6,var=.04);REDD=M('B42420',.35,coat=.5,var=.05);BLUE=M('2F86E6',.3,coat=.6,var=.04);G2=M('FFC93C',.22,.55,coat=.7,var=.05);PURP=M('7A4BE0',.3,coat=.6,var=.04);SKYG=M('8FE8FF',.08,coat=1,emit=.55)
OPEN=[0,.10,-.0,.75,1.55,1.85];LIT=[0,0,0,1,1,1]
def rays(z,w):
    """what shines out of an open box"""
    box((0,0,z),(w,w*.72,.03),GLOW,.01)
    for i in range(12):
        a=tau*i/12;ball((w*.30*C(a),w*.22*S(a),z+.05+.03*(i%3)),.055+.02*(i%2),HOT if i%3 else G2)
def emblem(p,s,rot=(0,0,0)):
    with G(p,rot,s):
        cyl((0,0,0),.20,.05,G2,(pi/2,0,0));cyl((0,-.02,0),.165,.04,cream,(pi/2,0,0));ball((0,-.05,.0),(.125,.04,.12),yellow)
        ball((0,-.09,-.03),(.07,.03,.028),beak)
        for x in (-1,1):ball((x*.05,-.085,.04),(.022,.015,.03),ink)
def carton(f):
    a=OPEN[f]
    box((0,0,.40),(1.15,.90,.80),CARD,.03)
    if LIT[f]:box((0,0,.79),(1.05,.80,.03),M('7A4A22',.8,coat=0),.01);rays(.80,.92)
    for y in (-1,1): # two flaps
        with G((0,y*.45,.80),(y*a*1.15,0,0)):box((0,-y*.225,.015),(1.13,.45,.03),CARD,.008);box((0,-y*.225,.033),(.17,.452,.008),TAPE,.002)
    for s in (-1,1):box((s*.545,-.452,.40),(.06,.02,.76),CARD2,.006)
    box((0,-.453,.60),(.17,.012,.38),TAPE,.003);emblem((0,-.47,.36),.95)
    for x in (-.40,.40):plate([(-.055,0),(-.02,0),(-.02,-.10),(.02,-.10),(.02,0),(.055,0),(0,.08)],.012,CARD2,(x,-.456,.60),bevel=.002)
    with G((.578,0,.42),(0,0,pi/2)):plate([(-.06,0),(-.022,0),(-.022,-.12),(.022,-.12),(.022,0),(.06,0),(0,.10)],.012,CARD2,(0,0,0),bevel=.002)
def toolbox(f):
    a=OPEN[f]
    for x in (-.45,.45):
        for y in (-.28,.28):cyl((x,y,.05),.08,.10,iron)
    box((0,0,.36),(1.24,.84,.56),RED,.07);box((0,0,.15),(1.28,.88,.09),REDD,.03);box((0,0,.61),(1.28,.88,.07),G2,.025)
    if LIT[f]:rays(.655,1.02)
    for x in (-.60,.60):box((x,-.40,.36),(.12,.10,.52),G2,.03)
    with G((0,.42,.64),(-a,0,0)):
        with G((0,-.42,0)):
            box((0,0,.13),(1.26,.86,.24),RED,.08);box((0,0,.03),(1.28,.88,.06),REDD,.02);box((0,0,.255),(.9,.40,.05),REDD,.02)
            for x in (-.30,.30):cyl((x,0,.33),.045,.14,iron)
            rod((-.34,0,.41),(.34,0,.41),.06,G2)
            for x in (-.40,.40):box((x,-.435,.06),(.15,.05,.20),G2,.03)
            for x in (-.56,.56):
                for y in (-.34,.34):ball((x,y,.25),.035,G2)
    gear((-.0,-.44,.36),.20,G2,(0,0,0),.05,10);emblem((0,-.485,.36),.62)
def treasure(f):
    a=OPEN[f]
    W=1.26;Dp=.86;H=.56
    box((0,0,.10+H/2),(W,Dp,H),PURP,.05)
    for z in (.13,.10+H-.05):box((0,0,z),(W+.06,Dp+.06,.10),G2,.035)
    for x in (-1,1):
        for y in (-1,1):box((x*W/2,y*Dp/2,.38),(.13,.13,.62),G2,.045);ball((x*W/2,y*Dp/2,.06),.085,G2)
    if LIT[f]:
        rays(.665,1.04)
        for x,y in ((-.3,.05),(.28,-.08),(.02,.12),(-.08,-.15)):plate(star(.10),.035,G2,(x,y,.76),(-.6,0,x))
    with G((0,Dp/2,.68),(-a,0,0)):
        with G((0,-Dp/2,0)):
            n=14 # half-barrel lid
            v=[];fc=[]
            for x in (-W/2+.01,W/2-.01):
                for i in range(n+1):t=pi*i/n;v.append((x,-Dp/2*C(t),.42*S(t)))
            for i in range(n):fc.append((i,i+1,n+1+i+1,n+1+i))
            fc+= [tuple(range(n,-1,-1)),tuple(range(n+1,2*n+2)),(0,n+1,2*n+1,n)]
            obj('lid',v,fc,PURP,40)
            for x in (-W/2,-W*.17,W*.17,W/2):pipe([(x,-(Dp/2+.01)*C(pi*i/10),(.435)*S(pi*i/10)) for i in range(11)],.05,G2)
            for y in (-1,1):box((0,y*Dp/2,.0),(W+.06,.07,.08),G2,.03)
            for x in (-.42,0,.42):
                for t in (.9,1.6):ball((x,-Dp/2*C(t),.43*S(t)),.035,[RED,SKYG][int(t)%2] if x else cream)
            box((0,-Dp/2-.045,-.02),(.30,.07,.26),G2,.05)
    emblem((0,-Dp/2-.075,.40),1.05)
    for x in (-1,1):ring((x*(W/2+.05),0,.42),.12,.03,G2,(0,pi/2,0))
# ---- items ----
def rocket():
    import importlib.util
    with G((0,.0,.62),(-.85,.0,.95),1.45):
        with G((0,0,0),(pi/2,0,0)):
            lathe([(.105,-.46),(.125,-.46),(.125,.44),(.135,.46),(.135,.50),(.105,.50),(.10,.30)],M('E8B873',.55,coat=.2,var=.06),seg=36,smooth=50)
            for z in (-.36,-.02,.30):cyl((0,0,z),.137,.055,BLUE)
            lathe([(.13,-.44),(.21,-.62),(.20,-.64),(.11,-.50)],CARD2,seg=32)
            cyl((0,0,.50),.092,.24,RED);lathe([(.098,.62),(.11,.64),(.06,.80),(.004,.90)],G2,seg=28);cyl((0,0,.56),.10,.05,cream)
        box((0,-.16,-.19),(.05,.07,.17),wood,.02,(.25,0,0));box((0,.14,-.17),(.05,.06,.13),wood,.02);box((.12,-.12,.13),(.05,.12,.05),iron,.015);plate(star(.06),.03,G2,(.0,-.05,.145),(-pi/2,0,0))
def pot():
    with G((0,0,.30),(0,0,.2),1.25):
        lathe([(.40,0),(.415,.02),(.40,.05),(.395,.30),(.36,.40),(.24,.46),(.01,.47)],M('C9D6E2',.22,.65,coat=.6,var=.05),seg=48);ring((0,0,.02),.405,.03,RED);ring((0,0,.24),.40,.018,G2)
        for s in (-1,1):
            pipe([(s*.38,-.10,.17),(s*.55,-.10,.19),(s*.55,.10,.19),(s*.38,.10,.17)],.035,RED);ball((s*.39,-.10,.17),.05,iron);ball((s*.39,.10,.17),.05,iron)
        plate(star(.14),.05,G2,(0,-.405,.22),(-.05,0,0));cyl((0,0,.49),.05,.06,iron);ball((0,0,.55),.075,RED)
        for a in (.5,2.2,4.1,5.4):ball((.395*C(a),.395*S(a),.10),.022,iron)
def cracker():
    with G((0,0,.10),(0,0,.15),1.2):
        for x,y,h in ((-.20,0,.62),(.20,0,.62),(0,-.16,.70),(0,.17,.76),(0,0,.80)):
            cyl((x,y,h/2),.125,h,RED);cyl((x,y,h-.02),.13,.06,G2);cyl((x,y,.05),.13,.06,G2);pipe([(x,y,h),(x*.6,y*.6,h+.08),(0,0,.98)],.014,M('F4E3BE',.7))
        with G((0,0,.36)):lathe([(.335,-.07),(.35,-.05),(.35,.05),(.335,.07)],cream,seg=40,sy=.92);emblem((0,-.33,0),.75)
        pipe([(0,0,.96),(.05,-.04,1.06),(.15,-.10,1.08)],.018,M('F4E3BE',.7))
        with G((.16,-.11,1.09),(0,.4,0)):
            ball((0,0,0),.05,HOT)
            for k in range(8):
                with G((0,0,0),(0,tau*k/8,.3)):lathe([(.028,.03),(.002,.17 if k%2 else .12)],GLOW,seg=8)
def bands():
    with G((0,0,.50),(0,0,.1),1.2):
        for k,(c,x,r) in enumerate(((RED,-.17,-.35),(M('FF9A1F',.3,coat=.7),.17,.35))):
            with G((x,-.05*k,.04),(pi/2-.12,r,0)):lathe([(.27,-.05),(.33,-.07),(.38,-.04),(.38,.04),(.33,.07),(.27,.05),(.27,-.05)],c,seg=48,sy=1.15);
        ball((0,-.14,-.05),(.17,.07,.12),M('9A5B30',.55,coat=.2));ball((0,-.21,-.04),.085,stone)
        for s in (-1,1):plate([(0,-.13),(.07,.0),(.02,.0),(.05,.13),(-.07,-.02),(-.01,-.02)],.05,G2,(s*.56,-.05,.22),(0,s*.2,0),bevel=.006)
def scope():
    with G((0,0,0),(0,0,.95),1.18):
        for a in (.5,2.6,4.7):rod((0,0,.50),(.32*C(a),.32*S(a),.03),.032,oak);ball((.32*C(a),.32*S(a),.03),.05,iron)
        cyl((0,0,.52),.09,.10,G2)
        with G((0,.02,.70),(pi/2-.42,0,0)):
            lathe([(.09,-.42),(.10,-.40),(.10,-.12),(.125,-.10),(.125,.16),(.155,.18),(.155,.42),(.18,.43),(.18,.50),(.14,.50),(.12,.40)],BLUE,seg=36,smooth=50)
            for z,r in ((-.40,.115),(-.11,.14),(.17,.17),(.46,.19)):
                lathe([(r-.03,-.03),(r,-.02),(r,.02),(r-.03,.03)],G2,seg=36)
            cyl((0,0,.505),.145,.02,SKYG);cyl((0,0,-.43),.07,.04,ink)
        pass
def chili():
    with G((0,0,.05),(0,0,.2),1.15):
        lathe([(.26,0),(.30,.03),(.36,.36),(.39,.38),(.39,.43),(.35,.43),(.33,.30)],M('A9B8C8',.25,.6,coat=.4),seg=40);ring((0,0,.12),.315,.018,G2)
        for k in range(9):
            a=tau*k/9;q=.10+.17*(k%3)/2;L=.50+.08*(k%3)
            with G((q*C(a),q*S(a),.36),(.42*S(a)*-1 if 0 else -.45*S(a),.45*C(a),a)):
                pipe([(0,0,0),(.02,0,L*.4),(.06,.0,L*.75),(.13,0,L)],.075,RED if k%3 else M('FF6A1A',.3,coat=.6));ball((.0,0,L*.02),.085,M('3F9C35',.4));
                lathe([(.074,0),(.05,.08),(.003,.17)],RED if k%3 else M('FF6A1A',.3,coat=.6),(.13,0,L),(0,.55,0),seg=16)
        for x,z,s in ((0,1.05,.17),(-.18,.93,.11),(.19,.92,.12)):
            lathe([(.01,-.55*s),(.6*s,-.2*s),(.62*s,.15*s),(.30*s,.8*s),(.01,1.5*s)],GLOW,(x,-.05,z),seg=20);lathe([(.01,-.4*s),(.35*s,-.1*s),(.3*s,.2*s),(.01,.8*s)],HOT,(x+.05,-.10,z),seg=16)
def ice():
    with G((0,0,.06),(0,0,.25),1.12):
        g=glass('A9E8FF',.22);box((0,0,.42),(.78,.78,.82),g,.10)
        with G((.04,-.05,.42),(.0,.35,0),1.15):
            lathe([(.01,-.36),(.05,-.30),(.12,-.05),(.155,.18),(.12,.25),(.01,.26)],M('F68B2A',.4,coat=.3,var=.06),seg=28)
            for k in range(5):a=tau*k/5;pipe([(0,0,.24),(.05*C(a),.05*S(a),.34),(.12*C(a),.12*S(a),.40)],.025,M('5FBE3A',.45))
        for x,y,s in ((-.44,-.36,.22),(.46,-.30,.17),(.36,.44,.2)):box((x,y,s/2),(s,s,s),M('D9F6FF',.12,coat=1,var=.03),.04,(0,0,x))
        with G((-.16,-.41,.24),(0,0,0),.62):
            for k in range(3):box((0,0,0),(.42,.03,.05),white,.01,(0,k*pi/3,0))
            for k in range(6):
                with G((0,0,0),(0,k*pi/3,0)):
                    for s in (-1,1):box((.14,0,s*.035),(.11,.03,.03),white,.008,(0,s*.8,0))
        ball((-.18,-.40,.72),(.09,.02,.05),white);lathe([(.22,0),(.25,.04),(.15,.07),(.01,.08)],M('FFFFFF',.8,coat=0),(.12,.10,.82),seg=24)
def giant():
    with G((0,0,.06),(0,0,.15),1.12):
        R1=M('F68B2A',.38,coat=.4,var=.06)
        lathe([(.01,0),(.09,.04),(.20,.22),(.29,.50),(.31,.68),(.25,.80),(.12,.84),(.01,.84)],R1,seg=40)
        for z,r in ((.20,.19),(.36,.25),(.56,.303)):pipe([(r*C(-2.1+k*.22),r*S(-2.1+k*.22),z+.01*S(k*2)) for k in range(6)],.013,M('CF5A14',.5),4)
        for s in (-1,1): # flexing arms
            pipe([(s*.27,0,.52),(s*.46,-.03,.44),(s*.50,-.05,.62)],.055,R1);ball((s*.42,-.04,.50),(.09,.08,.10),R1);ball((s*.50,-.05,.68),.085,R1);ring((s*.50,-.05,.60),.062,.02,G2)
            ball((s*.10,-.285,.60),(.062,.03,.075),white);ball((s*.09,-.31,.595),(.034,.02,.045),ink);box((s*.105,-.31,.69),(.13,.03,.035),M('7A3E14'),.01,(0,-s*.45,0))
        pipe([(-.06,-.31,.47),(0,-.325,.45),(.07,-.31,.485)],.014,M('7A2E10'),6)
        lathe([(.302,.735),(.325,.75),(.325,.80),(.27,.83)],RED,seg=40)
        for k in range(9):
            a=tau*k/9;q=.06+.08*(k%3);pipe([(0,0,.82),(q*C(a),q*S(a),.98),((q+.10)*C(a),(q+.10)*S(a),1.12+.05*(k%2))],.03,M('5FBE3A',.45))
            ball(((q+.10)*C(a),(q+.10)*S(a),1.13+.05*(k%2)),(.06,.06,.09),M('5FBE3A' if k%2 else '3F9C35',.45))
BOX={'carton':carton,'toolbox':toolbox,'treasure':treasure};ITEM={'rocket':rocket,'pot':pot,'cracker':cracker,'bands':bands,'scope':scope,'chili':chili,'ice':ice,'giant':giant}
def wipe():
    for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
def cam(px,span,focus,flat):
    s=bpy.context.scene;s.render.engine='CYCLES';cy=s.cycles;cy.samples=40;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=5;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.04
    s.render.threads_mode='FIXED';s.render.threads=2;w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.74,.84,1,1);bg.inputs[1].default_value=.85
    s.view_settings.view_transform='Standard';s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=px;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    f=Vector((0,0,focus));d=bpy.data.cameras.new('c');c=link(bpy.data.objects.new('c',d));c.location=f+(Vector((2.6,-6.6,4.2)) if flat else Vector((3.2,-6.3,6.2)));c.rotation_euler=(f-c.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=span;s.camera=c
    for loc,e,ang,col in (((-3,-5,7.5),3.7,.12,(1,.94,.82)),((5,-2,3),.9,.5,(.75,.86,1)),((-1,5,3),1.2,.3,(1,.9,.75))):
        q=bpy.data.lights.new('sun','SUN');q.energy=e;q.angle=ang;q.color=col;o=link(bpy.data.objects.new('sun',q));o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def snap(px):
    p=f'/tmp/loot_{os.getpid()}.png';bpy.context.scene.render.filepath=p;bpy.ops.render.render(write_still=True);return Image.open(p).convert('RGBA').resize((px,px),Image.LANCZOS)
os.makedirs(OUT,exist_ok=True)
for n,fn in BOX.items():
    if want and n not in want:continue
    row=Image.new('RGBA',(320*6,320))
    for f in range(6):wipe();R.seed(4);cam(440,2.45,.72,True);fn(f);row.paste(snap(320),(320*f,0))
    row.save(f'{OUT}/loot_{n}.webp',quality=92,method=6);print(n,flush=True)
for n,fn in ITEM.items():
    if want and n not in want:continue
    wipe();R.seed(4);cam(512,1.95,.62,False);fn();im=snap(512);b=im.getbbox();im=im.crop(b);s=max(im.size);sq=Image.new('RGBA',(s,s));sq.paste(im,((s-im.width)//2,(s-im.height)//2));sq=sq.resize((244,244),Image.LANCZOS);o=Image.new('RGBA',(256,256));o.paste(sq,(6,6));o.save(f'{OUT}/loot_{n}.webp',quality=93,method=6);print(n,flush=True)
