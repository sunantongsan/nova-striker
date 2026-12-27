"""python3 render_loot_ducks.py ASSET_DIR fork_pot|sling_pot|sling_rocket [--test]   Fork and slingshot ducks wearing a fitted item.
Built on the rig of render_rocket_duck.py, same 21x8 sheet."""
import sys,os
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
NAME=[a for a in sys.argv[2:] if a[0]!='-'][0];base,item=NAME.split('_');src=open(D+'/render_rocket_duck.py').read()
band=src[src.index("    # red headband with a knot"):src.index("def arm(s):")]
if item=='pot':
    src=src.replace(band,'''    # an upturned cooking pot, handles out to the sides
    with G((0,.02,.075),(-.10,0,0)):
        lathe([(.285,0),(.30,.015),(.288,.04),(.284,.19),(.25,.27),(.16,.305),(.01,.31)],M('C9D6E2',.22,.65,coat=.6,var=.05),seg=40);ring((0,0,.015),.292,.024,RED);ring((0,0,.15),.287,.014,gold)
        for s in (-1,1):pipe([(s*.27,-.07,.11),(s*.39,-.07,.125),(s*.39,.07,.125),(s*.27,.07,.11)],.025,RED)
        plate(star(.085),.035,gold,(0,-.295,.125));cyl((0,0,.32),.035,.04,ink);ball((0,0,.36),.05,RED)
''')
    src=src.replace("(.180,.055,.050),BROW,.022,(0,-s*.40,0)","(.180,.055,.050),BROW,.022,(0,-s*.40,0)")
    hand='''def tube():
    with G((0,-.02,0),(.16,0,0)):
'''+('''        rod((0,0,-.30),(0,0,.34),.028,wood);box((0,0,.40),(.17,.045,.07),steel,.02);cyl((0,0,.36),.036,.06,gold)
        for x in (-.066,0,.066):lathe([(.022,0),(.021,.14),(.004,.24)],steel,(x,0,.41),seg=14)
''' if base=='fork' else '''        rod((0,0,-.18),(0,0,.10),.038,wood)
        merge([pipe([(0,0,.06),(s*.07,0,.13),(s*.13,0,.22),(s*.135,0,.33)],.034,wood) for s in (-1,1)],wood,.012,3)
        for s in (-1,1):ring((s*.135,0,.29),.038,.010,RED)
        pipe([(-.135,0,.30),(0,.10,.26),(.135,0,.30)],.014,RED);ball((0,.10,.255),.034,dwood)
''')+'''def shell():ball((0,0,0),.001,wood)
'''
    src=src[:src.index("def tube():")]+hand+src[src.index("def stage():"):]
    src=src.replace("def shoot():",'''_pose=pose
def pose(c):
    _pose(c);load.scale=(1,1,1);gun.location=(.40,-.26,.52);ar.rotation_euler=(.15,-.15,-.25);gun.rotation_euler=(.12,0,0)
    if 4<=c<12:q=S(tau*(c-4)/8);gun.location=(.40,-.26-.05*q,.50+.03*abs(q));gun.rotation_euler=(.45,0,0)
    if 12<=c<16:
        q=c-12
        if FORK:gun.rotation_euler=([.10,1.35,1.45,.7][q],0,0);gun.location=[(.40,-.05,.60),(.34,-.46,.52),(.34,-.54,.50),(.38,-.34,.52)][q]
        else:gun.rotation_euler=(.10,0,0);gun.location=[(.26,-.40,.56),(.26,-.46,.58),(.26,-.42,.56),(.34,-.32,.54)][q];ar.rotation_euler=(.1,-.1,-.6);al.rotation_euler=[(.2,-.2,1.1),(.5,0,.6),(.4,-.1,.7),(.35,-.1,.55)][q]
def shoot():''').replace("stage()\nroot=","FORK=%r\nstage()\nroot="%(base=='fork'))
else: # a blue headband tells the slingshot duck's rocket from the fork duck's
    src=src.replace(band,band.replace('RED','BLUE'))
src=src.replace('u_fork_rocket','u_'+NAME).replace("p_fork_rocket","p_"+NAME).replace("/tmp/rk.png","/tmp/rk_%s.png"%NAME)
src=src[src.index('"""',3)+3:]
exec(compile(src,NAME,'exec'))
