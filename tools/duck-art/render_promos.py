"""python3 render_promos.py OUT [1 2 3 4] [--draft]   Four wide loading pictures, staged with the game's own ducks, towers and boxes."""
import sys,os
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
DEST=sys.argv[1];DRAFT='--draft' in sys.argv;want=[int(a) for a in sys.argv[2:] if a.isdigit()] or [1,2,3,4]
def grab(f,a,b):
    s=open(D+'/'+f).read();i=s.index(a);return s[i:s.index(b,i)]
sys.argv=['x','/tmp','sling'];exec(open(D+'/render_starter_towers.py').read().split("FN={'sling'")[0])
exec(grab('render_loot.py',"CARD=M('E3B06C'","def carton(f)"));exec(grab('render_loot.py',"def treasure(f)","def rocket()"))
exec(grab('render_loot.py',"def pot():","BOX={"))
rk=open(D+'/render_rocket_duck.py').read();rk=rk[rk.index("Y=M('FFC91F'"):rk.index("def stage()")]
band=rk[rk.index("    # red headband"):rk.index("def arm(s):")];exec(rk.replace(band,"    HAT()\n"))
_rays=rays
def rays(z,w):_rays(z,w*1.15)
STEEL=M('C9D6E2',.22,.65,coat=.6,var=.05);OLIVE=M('6F8A3C',.5,coat=.15,var=.06);OLIVED=M('4F6629',.55,var=.06)
def h_none():
    for a in (-.5,0,.5):ball((a*.09,.0,.27),(.026,.032,.085),Y,(-.3,a,0))
def h_band():
    ring((0,.0,.135),.232,.035,RED,(-.10,0,0));ball((0,.25,.155),.05,RED);h_none()
def h_pot():
    with G((0,.02,.075),(-.10,0,0)):
        lathe([(.285,0),(.30,.015),(.288,.04),(.284,.19),(.25,.27),(.16,.305),(.01,.31)],STEEL,seg=40);ring((0,0,.015),.292,.024,RED);ring((0,0,.15),.287,.014,gold)
        for s in (-1,1):pipe([(s*.27,-.07,.11),(s*.39,-.07,.125),(s*.39,.07,.125),(s*.27,.07,.11)],.025,RED)
        plate(star(.085),.035,gold,(0,-.295,.125));ball((0,0,.35),.05,RED)
def h_helmet():
    with G((0,.02,.09),(-.10,0,0)):
        lathe([(.30,-.01),(.335,-.02),(.33,.01),(.295,.05),(.275,.15),(.21,.24),(.10,.28),(.01,.285)],OLIVE,seg=40);plate(star(.075),.03,gold,(0,-.285,.12),(-.25,0,0))
def h_colonel():
    with G((0,.03,.215),(-.20,0,0)):
        cyl((0,0,.0),.275,.09,RED);lathe([(.27,.04),(.40,.12),(.41,.17),(.36,.23),(.01,.27)],OLIVE,seg=44);ring((0,0,.045),.275,.016,gold)
        box((0,-.27,-.03),(.40,.20,.03),ink,.012,(.30,0,0));plate(star(.09),.04,gold,(0,-.375,.13),(-.15,0,0))
def w_rocket():tube();shell()
def w_fork():
    rod((0,0,-.42),(0,0,.46),.032,wood);box((0,0,.52),(.21,.05,.08),steel,.02);cyl((0,0,.47),.042,.07,gold)
    for x in (-.082,0,.082):lathe([(.026,0),(.025,.17),(.004,.29)],steel,(x,0,.53),seg=14)
def w_sling():
    rod((0,0,-.20),(0,0,.10),.042,wood);merge([pipe([(0,0,.06),(s*.08,0,.14),(s*.15,0,.24),(s*.155,0,.36)],.037,wood) for s in (-1,1)],wood,.012,3)
    pipe([(-.155,0,.33),(0,.16,.27),(.155,0,.33)],.016,RED);ball((0,.16,.27),.04,stone)
def w_bang():
    cyl((0,0,.05),.075,.36,RED);cyl((0,0,.22),.08,.04,gold);cyl((0,0,-.12),.08,.04,gold);pipe([(0,0,.23),(.03,0,.31),(.09,0,.35)],.012,cream);ball((.10,0,.37),.045,HOT)
    for k in range(8):
        with G((.10,0,.37),(0,tau*k/8,.3)):lathe([(.026,.03),(.002,.15 if k%2 else .10)],GLOW,seg=8)
def w_cane():rod((0,0,-.75),(0,0,.05),.03,dwood);ball((0,0,.08),.06,gold)
def soldier(p,rot,sc=1,hat=h_none,weapon=None,cheer=0,look=0,suit=False,run=0):
    """the troop duck; rot 0 looks at the viewer"""
    global HAT;HAT=hat
    root=node(None,p);root.rotation_euler=(0,0,rot);root.scale=(sc,)*3
    hip=node(root);neck=node(hip,(0,-.05,.84));al=node(hip,(-.25,-.02,.46));ar=node(hip,(.25,-.02,.46))
    for s in (-1,1):
        f=node(root,(s*.14,-.02-.12*s*run,.02+.05*max(0,s*run)));attach(foot,f)
    if run:hip.rotation_euler.x=.12
    attach(trunk,hip);attach(skull,neck);attach(arm(-1),al);attach(arm(1),ar);neck.rotation_euler=(.02,0,look)
    al.rotation_euler=(.35,-.10,.55);ar.rotation_euler=(.35,.10,-.45)
    if cheer:al.rotation_euler=(.2,1.0*cheer,.3)
    if suit:
        def coat():
            merge([ball((0,.02,.34),(.325,.335,.285),OLIVE)],OLIVE,.018,4);ring((0,.02,.30),.335,.03,M('5A3520',.5));box((0,-.335,.30),(.12,.04,.09),gold,.02)
            for k in range(3):cyl((.0,-.335-.004*k,.40+.075*k),.02,.02,gold,(pi/2,0,0))
            for k in range(3):box((.12+.055*k,-.305+.018*k,.50),(.045,.03,.035),[RED,BLUE,white][k],.006,(0,0,.2));plate(star(.035),.02,gold,(.12+.055*k,-.325+.018*k,.435),(0,0,.2))
            for s in (-1,1):ball((s*.25,0,.60),(.12,.12,.04),gold)
        attach(coat,hip)
    if weapon:
        g=node(hip)
        if weapon is w_rocket:g.location=(.27,-.04,.80);g.rotation_euler=(-.12,0,0);ar.rotation_euler=(.55,-.95,-.05);g.scale=(1.1,)*3
        elif weapon is w_cane:g.location=(.44,-.30,.50)
        else:g.location=(.47,-.24,.58) if not cheer else (.50,-.14,.80);g.rotation_euler=(.08,.18,0);ar.rotation_euler=(.2,-.25-.75*bool(cheer),-.35)
        attach(weapon,g)
    return root
def put(fn,p,rot=0,sc=1,*a):
    with G(p,(0,0,rot),sc):fn(*a)
def tower(fn,t,p,sc=1,turn=.5):
    with G(p,(0,0,.785),sc):fn(t,0)
    with G(p,(0,0,turn),sc):fn(t,1)
def tree(p,s,k=0):
    x,y,z=p;cyl((x,y,z+.35*s),.10*s,.7*s,BARK)
    if k:
        for i in range(3):lathe([(.62*s*(1-.24*i),0),(.02,.75*s)],M('3FA545',.6,coat=0,var=.10),(x,y,z+(.45+.42*i)*s),seg=20)
    else:
        for a,b,c,r in ((0,0,1.0,.55),(-.35,.1,.85,.40),(.36,0,.88,.42),(.05,-.2,1.25,.38)):ball((x+a*s,y+b*s,z+c*s),r*s,M('67BE43',.6,coat=0,var=.10))
def cloud_(p,s):
    for a,b,r in ((0,0,.6),(-.65,-.08,.42),(.62,-.1,.46),(.25,.25,.45),(-.25,.2,.42)):ball((p[0]+a*s,p[1],p[2]+b*s),(r*s,r*s*.5,r*s*.8),M('FFFFFF',.9,emit=.75))
def castle(p,s):
    x,y,z=p;w=M('E9DFD0',.8,coat=0,var=.05);rf=M('E0503A',.45,coat=.2)
    for a,h,r in ((-1.1,1.7,.36),(0,2.5,.5),(1.05,1.9,.38)):
        cyl((x+a*s,y,z+h*s/2),r*s,h*s,w);lathe([(r*1.3*s,0),(.02,.95*s)],rf,(x+a*s,y,z+h*s),seg=28);rod((x+a*s,y,z+h*s+.9*s),(x+a*s,y,z+h*s+1.3*s),.02*s,gold);box((x+a*s+.17*s,y,z+h*s+1.2*s),(.32*s,.02,.18*s),yellow,.01)
    box((x,y,z+.6*s),(2.4*s,.5*s,1.2*s),w,.05)
def land(sky=('45B2FF','CDEFFF'),grass='6FBC45',sunc=(1,.94,.82),sun=3.6,tint=(.70,.84,1),snow=0):
    s=bpy.context.scene;w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;n=w.node_tree.nodes;l=w.node_tree.links;bg=n['Background'];bg.inputs[1].default_value=.85
    tc=n.new('ShaderNodeTexCoord');sp=n.new('ShaderNodeSeparateXYZ');rp=n.new('ShaderNodeValToRGB');l.new(tc.outputs['Generated'],sp.inputs[0]);l.new(sp.outputs[2],rp.inputs[0]);l.new(rp.outputs[0],bg.inputs[0])
    rp.color_ramp.elements[0].position=.0;rp.color_ramp.elements[0].color=lin(sky[1]);rp.color_ramp.elements[1].position=.20;rp.color_ramp.elements[1].color=lin(sky[0])
    g=M(grass,.85,coat=0,var=.07,scale=2.5);obj('field',[(-40,-12,0),(40,-12,0),(40,40,0),(-40,40,0)],[(0,1,2,3)],g)
    for x,y,rx,rz in ((-10,14,7,1.3),(1,19,10,1.7),(11,15,7,1.5),(-19,22,10,2.6),(21,24,11,2.8)):ball((x,y,-.4),(rx,4,rz),M(grass,.85,coat=0,var=.09,scale=1.5),seg=64)
    q=random.Random(5)
    for i in range(16):
        x=q.uniform(-11,11);y=q.uniform(5.5,9.5)
        if abs(x)>2.2:tree((x,y,0),q.uniform(.9,1.5),i%2)
    for i in range(70):
        x=q.uniform(-6.5,6.5);y=q.uniform(-2.6,3.5)
        for k in (-1,0,1):
            with G((x+k*.03,y,0),(.1,k*.35,0)):lathe([(.018,0),(.014,.06),(.001,.14)],LEAF if k else LEAF2,seg=6)
        if i%4==0:
            with G((x+.2,y,.10)):
                for k in range(5):ball((.04*C(tau*k/5),.04*S(tau*k/5),0),(.03,.03,.014),white,seg=10)
                ball((0,0,.012),.024,yellow,seg=10)
    for x,y,z,c in ((-11,25,5.6,1.7),(2,28,7.6,1.9),(12,25,5.4,2.0),(20,27,8.5,1.9),(-19,27,8.2,2)):cloud_((x,y,z),c)
    for loc,e,ang,col in (((-3,-5,6),sun,.08,sunc),((5,-3,3),.8,.5,(.8,.88,1)),((0,6,4),1.0,.3,(1,.92,.75))):
        d=bpy.data.lights.new('sun','SUN');d.energy=e;d.angle=ang;d.color=col;o=link(bpy.data.objects.new('sun',d));o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def shoot(name,eye=(.8,-9.2,2.3),aim=(.8,0,1.42),lens=41):
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=14 if DRAFT else 64;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=4;c.use_adaptive_sampling=True;c.adaptive_threshold=.06 if DRAFT else .03
    s.render.threads_mode='FIXED';s.render.threads=2;s.view_settings.view_transform='Standard';s.render.resolution_x,s.render.resolution_y=(800,364) if DRAFT else (1600,728);s.render.image_settings.file_format='PNG';s.render.film_transparent=False
    d=bpy.data.cameras.new('c');d.lens=lens;o=link(bpy.data.objects.new('c',d));o.location=eye;o.rotation_euler=(Vector(aim)-Vector(eye)).to_track_quat('-Z','Y').to_euler();s.camera=o
    d.dof.use_dof=not DRAFT;d.dof.focus_distance=(Vector(aim)-Vector(eye)).length-1;d.dof.aperture_fstop=1.1
    s.render.filepath=f'{DEST}/{name}.png';bpy.ops.render.render(write_still=True);print('DONE',name,flush=True)
def shotball(p,m,r=.11):ball(p,r,m)
def boom(p,s):
    for k in range(12):
        a=tau*k/12
        with G(p,(0,a,0)):lathe([(.16*s,0),(.10*s,.35*s),(.003,(.95 if k%2 else .65)*s)],M('FF8A1E',emit=2.2) if k%2 else GLOW,seg=8)
    ball(p,.30*s,HOT)
def scene1(): # design your own ducks
    land();castle((8.2,11,.5),1.05)
    soldier((1.35,-1.5,0),-.18,1.32,h_band,w_rocket,look=-.1);soldier((-.15,-.55,0),.05,1.12,h_pot,w_fork,cheer=1);soldier((2.95,-.75,0),-.42,1.12,h_helmet,w_sling)
    soldier((3.95,.45,0),-.5,1.0,h_none,w_bang,cheer=1)
    put(chili,(.55,-2.35,0),.2,.62);put(cracker,(2.55,-2.4,0),-.1,.58);put(pot,(3.45,-2.1,0),-.3,.5);put(giant,(-.45,-2.2,0),.3,.55)
def scene2(): # treasure
    land(('FFB765','FFF0CE'),'7DBB46',(1,.86,.62),3.7)
    put(treasure,(1.9,-1.3,0),-.22,1.35,5);put(treasure,(4.05,.1,0),-.45,1.0,0);put(treasure,(-.05,.2,0),.3,.95,0)
    put(cracker,(1.35,-1.2,1.32),.2,.62);put(giant,(2.0,-1.35,1.45),-.2,.66);put(ice,(2.65,-1.2,1.30),-.3,.5)
    for k in range(16):
        a=random.Random(k);plate(star(.07+.05*a.random()),.03,G2,(1.7+a.uniform(-1.5,1.5),-1.2+a.uniform(-.3,.4),a.uniform(1.6,3.1)),(0,a.uniform(-.5,.5),a.uniform(-.6,.6)))
    soldier((.25,-1.6,0),.40,1.05,h_none,None,cheer=1);soldier((3.6,-1.5,0),-.5,1.1,h_helmet,w_fork,cheer=1)
def scene3(): # defend
    land(('45B2FF','CDEFFF'),'6FBC45')
    tower(sling,4,(1.7,-.6,0),1.05,.15);tower(box_,2,(4.0,1.1,0),1.05,-.2);tower(carrot,3,(-.75,1.0,0),1.0,.35)
    soldier((3.45,-1.55,0),-.35,1.05,h_pot,w_fork);soldier((-.1,-1.75,0),.25,.95,h_helmet,w_sling)
    boom((-3.0,3.2,1.0),.75);boom((.4,5.0,2.5),.45)
    with G((-1.75,-.3,1.35),(pi/2,0,.75),.5):lathe([(.01,-.6),(.20,-.1),(.27,.32),(.16,.45),(.01,.46)],M('F68B2A',.4,coat=.35),seg=28)
def scene4(): # charge with the colonel
    land(('3AA6FA','D6F3FF'),'6FBC45');castle((8.6,11,.5),1.1)
    soldier((1.75,-1.5,0),-.12,1.62,h_colonel,w_cane,suit=True)
    soldier((.05,-1.15,0),.18,1.05,h_helmet,w_fork,run=1);soldier((3.5,-1.25,0),-.35,1.08,h_band,w_rocket,run=-1)
    soldier((-.9,.35,0),.2,.95,h_pot,w_fork,cheer=1,run=-1);soldier((4.4,.4,0),-.5,.95,h_none,w_bang,cheer=1,run=1);soldier((.8,1.1,0),0,.95,h_none,w_sling,run=1);soldier((2.9,1.2,0),-.2,.95,h_helmet,w_sling)
for n in want:
    for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
    R.seed(4);K.R.seed(4);globals()[f'scene{n}']();shoot(f'promo_{n}')
