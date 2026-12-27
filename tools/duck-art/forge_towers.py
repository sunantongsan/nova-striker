"""Custom towers of Duck Clans.
python3 forge_towers.py gun ID OUTDIR [px samples dirs]   one weapon, 16 headings, pivot at the deck
python3 forge_towers.py base STOREYS OUTDIR               12 bases (plain/royal x 6 colours) and a ruin
Forward is -y. The game camera is the one of household_kit."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from household_kit import *
mode,arg,out=sys.argv[1:4];arg=int(arg);os.makedirs(out,exist_ok=True);PPU=104
NAME={4:'cannon',1:'fire',2:'tesla',3:'rocket',5:'ice',8:'plasma',19:'gatling',20:'bubble',21:'honeypot',22:'spatula',23:'popcorn',24:'melon',25:'vacuum',26:'rainbow',27:'durian',28:'karaoke',29:'party',40:'blender',41:'mortar',42:'pressure',43:'whisk',44:'lint',45:'keepbox',46:'dragonjar',47:'fizz',48:'fridge'}
THEME={'cannon':('C8323A','8E1F2A','FFC83A'),'fire':('F0592A','9A2A16','FF8A1E'),'tesla':('2C62D8','1B3A8C','5FE6FF'),'melon':('2FA84A','156B34','FF6B7A'),'durian':('C9C62E','7A3FB0','F4FF7A'),'karaoke':('D63C9A','6A2AA8','FF8AE0'),
 'rocket':('E8323C','2F4A9A','FFD04A'),'ice':('49B8F2','2A6FC4','BFF6FF'),'plasma':('8A3FE0','4A2296','F08CFF'),'gatling':('E04A2C','7A4A22','FFD34A'),'bubble':('FF7CC0','2FB6C8','B8F4FF'),'honeypot':('F2A21E','9A5A14','FFD84A'),
 'spatula':('E23A3E','3E5878','BFE6FF'),'popcorn':('E8323C','B01E2C','FFE27A'),'vacuum':('8B5CF0','4E34A8','9CF07A'),'rainbow':('FF7AB8','5B6BE8','FFF0A0'),'party':('3A7BE8','C8327A','FFD84A'),
 'blender':('E8323C','8E1F2A','FFB0D0'),'mortar':('8B93A6','5A3416','FF5A2A'),'pressure':('C9D4E2','2F3A52','FF5A4A'),'whisk':('4FD8B4','E0508F','FFF07A'),'lint':('8B5CF0','E86AA8','CFF2FF'),
 'keepbox':('3FC6B0','2A62D8','FFE25A'),'dragonjar':('A6521E','5E2A10','FFC83A'),'fizz':('2FA04A','D8283A','BFF6FF'),'fridge':('7FE0CC','3F74C8','C98CFF')}
kind=NAME.get(arg,'cannon') if mode=='gun' else 'cannon'
c1,c2,gl=THEME[kind];A=M(c1,.34,coat=.6);D2=M(c2,.4,coat=.4);GL=M(gl,emit=2.4);GEM=M(gl,.08,coat=1,emit=.55);goldp=M('FFC23A',.2,.6,coat=.7);marble=M('F3EADB',.45,coat=.35,var=.05)
def table():
    cyl((0,0,1.04),.56,.10,iron,seg=40);ring((0,0,1.09),.53,.04,goldp);cyl((0,0,1.16),.44,.16,D2,seg=40,b=.04);ring((0,0,1.24),.42,.035,goldp)
def yoke(w=.36,h=.46):
    for s in (-1,1):
        box((s*w,0,1.22+h/2),(.10,.34,h),goldp,.04,taper=.75);cyl((s*(w+.06),0,1.22+h*.82),.12,.07,A,(0,pi/2,0));ball((s*(w+.11),0,1.22+h*.82),.055,GEM)
def cannon():
    yoke(.44,.62)
    with G((0,.05,1.72),(pi/2-.10,0,0)):              # bell-mouthed royal bombard
        lathe([(.01,-.62),(.24,-.60),(.36,-.48),(.40,-.25),(.36,.10),(.30,.45),(.30,.78),(.40,.92),(.45,1.0),(.45,1.06),(.36,1.08),(.28,1.0),(.27,.7),(.01,.6)],M('3A4356',.26,.55,coat=.5),seg=56,smooth=50)
        for z,r in ((-.42,.385),(-.10,.395),(.28,.345),(.66,.315)):ring((0,0,z),r,.045,goldp)
        ring((0,0,1.04),.42,.06,goldp);ball((0,0,-.68),.11,goldp);ball((0,0,.62),.25,M('FF7A1E',emit=1.6))
    with G((0,-.10,2.02),(-.10,0,0)):                 # gilded duck face on top of the barrel
        ball((0,-.10,.08),(.22,.24,.18),goldp);merge([ball((0,-.36,.04),(.15,.14,.04),beak),ball((0,-.44,.05),(.11,.07,.035),beak)],beak,.012,4)
        for s in (-1,1):ball((s*.10,-.28,.14),(.07,.05,.08),white);ball((s*.09,-.32,.14),(.035,.02,.045),ink)
        cyl((0,-.06,.25),.15,.08,goldp);[ball((C(tau*i/6)*.14,-.06+S(tau*i/6)*.14,.34),.04,red) or cone_pt(C(tau*i/6)*.14,-.06+S(tau*i/6)*.14,.28) for i in range(6)]
    for x,y,z in ((.62,.36,1.10),(.80,.30,1.10),(.71,.44,1.22)):ball((x,y,z),.10,iron)
def cone_pt(x,y,z):rod((x,y,z-.03),(x,y,z+.06),.045,goldp,r2=.01)
def fire():
    yoke(.40,.52)
    with G((0,0,1.78),(-.02,0,0)):                    # dragon duck head, throat alight
        merge([ball((0,.08,.05),(.42,.46,.38),A),ball((0,-.30,.02),(.30,.30,.22),A),ball((0,.42,-.05),(.28,.30,.26),A)],A,.02,8)
        merge([ball((0,-.62,.08),(.32,.34,.09),goldp,(-.10,0,0)),ball((0,-.88,.13),(.26,.12,.07),goldp,(-.35,0,0))],goldp,.014,5)
        merge([ball((0,-.55,-.22),(.28,.34,.08),goldp,(.28,0,0)),ball((0,-.80,-.29),(.22,.12,.06),goldp,(.3,0,0))],goldp,.014,5)
        ball((0,-.52,-.07),(.22,.30,.12),M('FFD84A',emit=3));
        for i,(y,r,h) in enumerate(((-1.02,.20,'FFE14A'),(-1.26,.25,'FF9A1E'),(-1.52,.20,'FF6A14'))):ball((.03*(-1)**i,y,-.06+.04*i),(r,r*1.1,r),M(h,emit=2.2))
        for s in (-1,1):
            ball((s*.21,-.22,.30),(.13,.09,.14),white);ball((s*.19,-.30,.31),(.055,.03,.085),M('C8200F',emit=.8));box((s*.23,-.28,.44),(.28,.10,.08),D2,.03,(0,s*-.45,0))
            rod((s*.24,.12,.34),(s*.42,.42,.66),.095,goldp,r2=.015);rod((s*.36,.16,.10),(s*.66,.44,.26),.07,goldp,r2=.012);ball((s*.07,-.86,.21),.03,ink)
        for i in range(5):rod((0,-.02+i*.15,.36-.05*i),(0,.12+i*.17,.64-.09*i),.075,M('FFB52E',emit=.4),r2=.01)
    for s in (-1,1):
        cyl((s*.34,.62,1.36),.17,.56,red);ring((s*.34,.62,1.5),.172,.025,goldp);ring((s*.34,.62,1.2),.172,.025,goldp);cyl((s*.34,.62,1.68),.07,.09,goldp);pipe([(s*.34,.62,1.72),(s*.34,.55,1.95),(s*.2,.35,1.85)],.04,brass)
def tesla():
    for i in range(3):
        a=tau*i/3+.5;rod((C(a)*.42,S(a)*.42,1.2),(C(a)*.24,S(a)*.24,1.62),.05,goldp)
    cyl((0,0,1.72),.22,1.0,M('1C2746',.3,coat=.5),r2=.14)
    for i in range(8):ring((0,0,1.36+i*.115),.275-.012*i,.042,copper if i%2 else goldp)
    cyl((0,0,2.28),.26,.07,goldp);ball((0,0,2.58),.34,GEM);ball((0,0,2.58),.39,glass('BFF6FF',.22));ring((0,0,2.58),.42,.035,goldp,(.35,.2,0));ring((0,0,2.58),.46,.028,goldp,(-.5,.5,0))
    q=random.Random(5);bolt=M('E8FEFF',emit=5)
    for k in range(7):
        a=tau*k/7+.2;p=Vector((C(a)*.36,S(a)*.36,2.58+.14*S(k*2)))
        for j in range(4):
            n=p+Vector((C(a)*.14+q.uniform(-.08,.08),S(a)*.14+q.uniform(-.08,.08),q.uniform(-.16,.12)));rod(p,n,.026-.005*j,bolt);p=n
    for s in (-1,1):
        with G((s*.56,-.10,1.14)):cyl((0,0,.18),.09,.34,navy);[ring((0,0,.08+.09*i),.10,.025,goldp) for i in range(3)];ball((0,0,.44),.11,GEM)
def melon():
    yoke(.46,.50)
    with G((0,.10,1.74),(pi/2-.42,0,0)):              # a whole melon as the mortar, slice for a mouth
        flesh=M('FF4A5E',.35,coat=.6,var=.05);rindw=M('E9F7D6',.4)
        ball((0,0,0),(.56,.56,.60),A)
        for i in range(10):
            a=tau*i/10;pts=[(C(a+.10*S(t*9))*.565*S(t*pi),S(a+.10*S(t*9))*.565*S(t*pi),-.605*C(t*pi)) for t in (.06,.2,.35,.5,.65,.78)];pipe(pts,.045,D2)
        cyl((0,0,.52),.50,.24,A,r2=.56);ring((0,0,.65),.50,.075,D2);ring((0,0,.67),.43,.05,rindw);cyl((0,0,.60),.41,.10,flesh);cyl((0,0,.66),.22,.05,M('5A0F1C',.6))
        for i in range(9):a=tau*i/9;ball((C(a)*.32,S(a)*.32,.66),(.028,.045,.02),ink,(0,0,a-pi/2))
        ball((0,0,.82),(.24,.24,.24),A);[pipe([(C(a)*.245*S(t*pi),S(a)*.245*S(t*pi),.82-.245*C(t*pi)) for t in (.1,.5,.9)],.022,D2) for a in [tau*i/6 for i in range(6)]]
    pipe([(0,.50,2.06),(.06,.66,2.22),(-.04,.74,2.36),(.12,.82,2.38)],.035,M('6FA83A'));
    for s,r in ((-1,.4),(1,-.3)):ball((s*.12+.02,.72,2.30),(.16,.10,.03),M('57B84A',.5),(.4,r,r))
    for x,y in ((.66,.34),(-.70,.28)):
        with G((x,y,1.12),(0,0,.5),.8):plate([(-.24,.18),(.24,.18),(.12,.02),(0,-.05),(-.12,.02)],.12,M('FF4A5E',.35,coat=.5),(0,0,.06));box((0,0,.26),(.52,.13,.05),A,.015)
def durian():
    for s in (-1,1):
        rod((s*.40,.26,1.18),(s*.40,-.10,1.78),.075,oak);rod((s*.40,-.40,1.18),(s*.40,-.10,1.78),.075,oak);cyl((s*.40,-.10,1.78),.13,.14,goldp,(0,pi/2,0));ball((s*.49,-.10,1.78),.06,GEM)
    rod((-.5,-.10,1.78),(.5,-.10,1.78),.06,iron)
    with G((0,-.10,1.78),(.62,0,0)):
        rod((0,.10,-.46),(0,0,.62),.075,oak);box((0,.12,-.50),(.36,.30,.28),iron,.05);ring((0,0,.62),.30,.05,goldp);lathe([(.05,-.16),(.22,-.10),(.32,.02),(.30,.02),(.2,-.06),(.01,-.10)],oak,(0,0,.62))
        with G((0,0,.86)):
            sp=M('6F7C1E',.5);ball((0,0,0),(.40,.40,.44),A)
            for i in range(74):
                z=1-2*(i+.5)/74;r=math.sqrt(1-z*z);a=i*2.399963;d=Vector((C(a)*r,S(a)*r,z));p=Vector((d.x*.38,d.y*.38,d.z*.42));rod(p,p+d*.15,.058,sp if i%3 else M('D9DA5A',.5),r2=.004)
            rod((0,0,.42),(.03,.02,.66),.045,dwood)
    for x,y,s in ((.66,.40,.5),(-.68,.34,.46)):
        with G((x,y,1.24),(0,0,0),s):
            ball((0,0,0),.36,A)
            for i in range(36):
                z=1-2*(i+.5)/36;r=math.sqrt(1-z*z);a=i*2.4;d=Vector((C(a)*r,S(a)*r,z));rod(d*.34,d*.50,.07,M('6F7C1E',.5),r2=.004)
def karaoke():
    for s in (-1,1):                                    # a stage: speaker stacks, a giant golden microphone and lights
        with G((s*.60,.14,1.10),(0,0,s*.30)):
            box((0,0,.42),(.42,.36,.84),M('231E38',.35,coat=.5),.05);box((0,-.005,.86),(.46,.40,.05),goldp,.02)
            for z,r in ((.26,.165),(.62,.115)):ring((0,-.19,z),r,.03,goldp,(pi/2,0,0));cyl((0,-.185,z),r*.95,.03,A,(pi/2,0,0));ball((0,-.20,z),(r*.45,.05,r*.45),GL)
    with G((0,.18,1.62),(pi/2-.30,0,0)):
        lathe([(.01,-.50),(.12,-.48),(.15,-.30),(.20,.30),(.25,.48),(.25,.54),(.01,.56)],M('2A2342',.25,.2,coat=.8));ring((0,0,-.30),.155,.03,goldp);ring((0,0,.50),.26,.06,goldp);box((0,.185,.12),(.07,.05,.18),GL,.02)
        ball((0,0,.80),.36,M('C9D4E2',.22,.65,coat=.4))
        for i in range(9):ring((0,0,.80+.31*C(pi*(i+1)/10)),.365*S(pi*(i+1)/10),.016,iron)
        for i in range(8):ring((0,0,.80),.365,.013,iron,(pi/2,0,pi*i/8))
        ring((0,0,.80),.37,.04,goldp)
    rod((0,.28,1.16),(0,.24,1.62),.07,goldp)
    ball((0,.62,2.52),.21,M('DDE7F5',.08,.85));rod((0,.62,2.7),(0,.62,2.9),.02,goldp)
    for s in (-1,1):rod((s*.46,.72,1.0),(s*.40,.70,2.90),.035,goldp)
    rod((-.42,.70,2.90),(.42,.70,2.90),.045,goldp)
    for i,h in enumerate(('FF5A8A','FFD84A','5AD1FF','8CF07A')):ball((-.30+.2*i,.66,2.80),.065,M(h,emit=3))
    for x,z,h in ((-.36,2.22,'FFD84A'),(.42,2.36,'5AD1FF')):
        m=M(h,emit=1.2);ball((x,-.75,z),(.085,.05,.065),m,(0,.4,0));rod((x+.07,-.75,z),(x+.07,-.75,z+.28),.022,m);rod((x+.07,-.75,z+.28),(x+.19,-.75,z+.20),.030,m)

EY=lambda s,p,r=.09:(ball((p[0]+s*p[1],p[2],p[3]),(r,r*.7,r*1.1),white),ball((p[0]+s*(p[1]-.012),p[2]-r*.55,p[3]),(r*.5,r*.35,r*.62),ink),ball((p[0]+s*(p[1]-.012)+.02,p[2]-r*.85,p[3]+r*.3),r*.18,white))
def bill(y,z,w=.20,l=.18,m=None):
    merge([ball((0,y,z),(w,l,.05),m or beak,(-.12,0,0)),ball((0,y-l*.65,z+.02),(w*.78,l*.5,.045),m or beak,(-.3,0,0))],m or beak,.012,4)
def gatling():
    # a giant slingshot fed by a six-barrel drum and a belt of river stones
    yoke(.40,.40)
    wo=M('C98A48',.5,coat=.35,var=.12);dk=M('8A5426',.55,coat=.2)
    with G((0,.06,1.62),(pi/2,0,0)):
        cyl((0,0,-.40),.33,.34,A,seg=40,b=.05);ring((0,0,-.24),.33,.04,goldp);ring((0,0,-.55),.31,.04,goldp);ball((0,0,-.60),(.18,.18,.10),goldp)
        for i in range(6):
            a=tau*i/6+.26;x,y=C(a)*.205,S(a)*.205;cyl((x,y,.22),.092,.98,wo,seg=20,b=.02);ring((x,y,.70),.092,.024,goldp);cyl((x,y,.705),.060,.04,ink)
        for z in (-.08,.34):cyl((0,0,z),.315,.07,iron,seg=36,b=.02);ring((0,0,z),.315,.022,goldp)
        cyl((0,0,.22),.07,1.02,goldp)
    with G((0,-.42,1.20)):                            # the fork around the barrels, rubber bands drawn back to the drum
        merge([ball((0,0,.02),(.12,.10,.16),A)]+[ball((s*(.10+.30*S(t*1.35)),0,.06+t*.82),(.085,.085,.10),A) for s in (-1,1) for t in [i/12 for i in range(13)]],A,.02,5)
        for s in (-1,1):
            ball((s*.395,0,.92),.115,goldp);cyl((s*.395,0,.80),.10,.10,red)
            pipe([(s*.395,0,.86),(s*.40,.36,.66),(s*.30,.80,.50)],.036,M('FF6A3A',.5));pipe([(s*.395,0,.80),(s*.42,.34,.56),(s*.30,.80,.42)],.030,M('E8432C',.5))
    box((-.50,.30,1.46),(.30,.40,.42),wood,.04);box((-.50,.30,1.68),(.36,.46,.05),goldp,.02)
    for x,y,z,r in ((-.56,.22,1.75,.10),(-.43,.36,1.76,.11),(-.55,.42,1.75,.09),(-.44,.20,1.74,.09),(-.50,.31,1.85,.10)):ball((x,y,z),(r,r,r*.85),stone2)
    for i in range(6):
        t=i/5;ball((-.40+.26*t,.16,1.72+.14*S(t*pi)+.06*t),.062,stone);box((-.40+.26*t,.16,1.67+.14*S(t*pi)+.06*t),(.07,.11,.03),brass,.01)
    cyl((.46,.46,1.62),.055,.20,iron,(0,pi/2,0));rod((.56,.46,1.62),(.56,.46,1.90),.035,iron);ball((.60,.46,1.92),.075,red)
def rocket():
    yoke(.50,.40)
    with G((0,.02,1.66),(-.16,0,0)):
        box((0,.10,-.02),(.90,.74,.16),D2,.05);box((0,.10,.07),(.94,.10,.05),goldp,.02);box((0,.36,.07),(.94,.10,.05),goldp,.02)
        for s in (-1,1):
            with G((s*.25,.05,.27),(pi/2,0,0)):           # two fat smiling rockets
                lathe([(.01,-.62),(.17,-.60),(.22,-.40),(.235,0),(.22,.36),(.20,.46)],M('F7F3EA',.3,coat=.6),seg=40,smooth=50)
                lathe([(.205,.45),(.185,.60),(.12,.78),(.04,.88),(.005,.90)],A,seg=40,smooth=60);ring((0,0,.45),.205,.03,goldp);ring((0,0,-.30),.225,.03,A);cyl((0,0,-.66),.15,.10,iron,r2=.12);cyl((0,0,-.72),.10,.04,M('FFB02E',emit=2.4))
                for i in range(4):
                    a=tau*i/4+pi/4
                    with G((0,0,0),(0,0,a)):plate([(.18,-.34),(.42,-.66),(.42,-.80),(.18,-.62)],.045,A)
            for q in (-1,1):ball((s*.25+q*.085,-.46,.42),(.06,.055,.07),white);ball((s*.25+q*.078,-.505,.425),(.03,.02,.04),ink)
        ball((0,.48,.20),.10,GEM);ring((0,.48,.20),.105,.02,goldp,(.3,0,0))
def ice():
    yoke(.42,.50)
    ic=M('8FE4FF',.08,coat=1,emit=.28,var=0);ic2=M('DFFBFF',.08,coat=1,emit=.35);def_=M('2E86DC',.3,coat=.6)
    def crystal(p,d,l,r,m):
        d=Vector(d).normalized();p=Vector(p);q=d.to_track_quat('Z','Y').to_euler()
        with G(tuple(p),tuple(q)):lathe([(.01,0),(r*.8,0),(r,l*.55),(.005,l)],m,seg=6,smooth=0)
    with G((0,.04,1.74),(pi/2-.04,0,0)):
        lathe([(.01,-.52),(.26,-.48),(.36,-.28),(.36,.06),(.26,.34),(.22,.56),(.32,.74),(.34,.80),(.25,.80),(.19,.62),(.01,.5)],def_,seg=48,smooth=50)
        for z,r in ((-.30,.365),(.06,.365),(.36,.262)):ring((0,0,z),r,.04,white)
        ring((0,0,.79),.315,.045,M('F6FCFF',.5));ball((0,0,.62),.20,ic2)
        for i in range(8):
            a=tau*i/8;crystal((C(a)*.24,S(a)*.24,.74),(C(a)*.55,S(a)*.55,1),.40 if i%2 else .56,.085,ic if i%2 else ic2)
    for x,y,z,d,l,r in ((0,.10,2.04,(0,.3,1),.62,.15),(-.16,.22,2.0,(-.5,.5,1),.46,.12),(.17,.20,2.0,(.5,.5,1),.50,.12),(.02,.40,1.96,(0,1,.8),.42,.12),(0,-.14,2.04,(.1,-.2,1),.36,.10)):crystal((x,y,z),d,l,r,ic if l<.5 else ic2)
    for s in (-1,1):
        ball((s*.40,.30,1.36),(.17,.17,.15),M('FBFEFF',.6,coat=0));ball((s*.46,.10,1.31),(.12,.12,.10),M('FBFEFF',.6,coat=0))
        for k in range(3):rod((s*.56+0,.0+C(pi*k/3)*.17,1.72+S(pi*k/3)*.17),(s*.56,.0-C(pi*k/3)*.17,1.72-S(pi*k/3)*.17),.022,white)
def plasma():
    yoke(.44,.40)
    with G((0,.10,1.64),(pi/2-.04,0,0)):
        lathe([(.01,-.48),(.28,-.46),(.38,-.26),(.36,.02),(.22,.18),(.01,.2)],A,seg=48,smooth=50);ring((0,0,-.24),.385,.04,goldp);ring((0,0,.06),.335,.045,goldp)
        for i in range(3):
            a=tau*i/3+pi/2
            merge([ball((C(a)*(.30+.28*S(t*2.5)),S(a)*(.30+.28*S(t*2.5)),.05+t*1.0),(.085*(1.15-t*.75),)*3,A) for t in [k/30 for k in range(31)]],A,.016,5)
            ball((C(a)*.455,S(a)*.455,1.06),.055,GL);ring((C(a)*.565,S(a)*.565,.42),.085,.022,goldp)
        ball((0,0,.60),.30,M('E85CFF',.1,coat=1,emit=1.5));ball((-.03,.10,.66),.17,M('FFE8FF',emit=3));ball((0,0,.60),.36,glass('F2B8FF',.25));ring((0,0,.60),.44,.026,GL,(.5,.3,0));ring((0,0,.60),.44,.020,M('8CF0FF',emit=2.2),(-.6,.4,0))
    for i in range(4):cyl((0,.40-.0*i,1.98+.0*i),.001,.001,A)
    for s in (-1,1):
        cyl((s*.30,.46,1.46),.12,.50,M('3B2470',.3,coat=.6));ball((s*.30,.46,1.74),(.12,.12,.10),GL);ring((s*.30,.46,1.70),.12,.025,goldp);pipe([(s*.30,.46,1.78),(s*.26,.44,1.98),(s*.12,.30,1.96)],.035,goldp)
def bubble():
    yoke(.40,.40)
    with G((0,.22,1.62)):                              # a fat bottle of soap with a duck face, the ring in its mouth
        lathe([(.01,-.36),(.33,-.34),(.38,-.16),(.37,.14),(.26,.32),(.17,.40),(.17,.50),(.01,.50)],A,seg=48,smooth=50);ring((0,0,-.18),.385,.035,white);ring((0,0,.34),.24,.035,goldp);cyl((0,0,.56),.20,.14,D2,b=.03);ball((0,0,.66),.10,goldp)
        for s in (-1,1):EY(s,(0,.13,-.33,.10),.10)
        bill(-.42,-.05,.17,.14)
    rod((0,-.30,1.52),(0,-.62,1.74),.05,goldp);R0=D2
    with G((0,-.70,1.98),(pi/2,0,0)):
        ring((0,0,0),.36,.065,R0)
        for i in range(12):a=tau*i/12;ball((C(a)*.40,S(a)*.40,0),.05,goldp if i%2 else white)
        o=ball((0,0,.02),(.33,.33,.05),glass('BFF4FF',.42))
    bb=glass('CDF6FF',.30)
    for x,y,z,r in ((-.12,-1.02,2.10,.20),(.22,-.98,1.78,.13),(-.34,-.86,1.66,.10),(.40,-.80,2.30,.12),(-.42,-.70,2.36,.09)):
        ball((x,y,z),r,bb);ring((x,y,z),r*.97,.012,M('FF9AD8',emit=.8),(.9,.2,0));ball((x-r*.2,y-r*.5,z+r*.5),r*.17,white)
def honeypot():
    hon=M('FFA814',.08,coat=1,emit=.12,var=.04);clay=M('E08A2A',.35,coat=.6)
    with G((0,.16,1.24)):
        lathe([(.01,0),(.34,.01),(.50,.18),(.52,.40),(.42,.60),(.36,.66),(.44,.72),(.44,.80),(.34,.80),(.32,.70),(.01,.68)],clay,seg=56,smooth=50);ring((0,0,.78),.39,.06,goldp);ball((0,0,.74),(.35,.35,.10),hon)
        for a,l in ((-1.9,.34),(-1.2,.22),(-.4,.30),(-2.7,.26)):
            pipe([(C(a)*.40,S(a)*.40,.82),(C(a)*.49,S(a)*.49,.74),(C(a)*.50,S(a)*.50,.74-l)],.055,hon);ball((C(a)*.51,S(a)*.51,.72-l),(.075,.075,.09),hon)
        box((0,-.515,.34),(.34,.05,.24),cream,.02,(-.06,0,0))
        for s in (-1,1):ball((s*.07,-.55,.37),.034,ink)
        ball((0,-.555,.31),(.06,.035,.028),beak)
    with G((0,-.02,2.06),(1.12,0,0)):                  # the dipper, swung forward like a ladle
        rod((0,0,-.46),(0,0,.36),.055,oak);ball((0,0,-.50),.085,goldp)
        for i in range(6):
            t=i/5;r=.13+.13*S(.35+t*2.4);cyl((0,0,.40+i*.105),r,.062,M('C88436',.4,coat=.5),b=.02)
        ball((0,0,.66),(.19,.19,.33),hon)
    ball((0,-.80,1.94),(.10,.10,.14),hon);ball((0,-.82,1.70),(.06,.06,.08),hon)
    for x,y,z in ((.56,-.16,2.14),(-.54,.02,2.26)):
        ball((x,y,z),(.09,.13,.085),M('FFD23A',.5));ring((x,y,z),.088,.02,ink,(pi/2,0,0));ball((x,y-.13,z),.06,ink);[ball((x+s*.10,y+.03,z+.09),(.10,.06,.02),white,(0,-s*.5,0)) for s in (-1,1)]
def spatula():
    yoke(.40,.44);st=M('DCEBFA',.22,.35,coat=.6)
    with G((0,.02,1.70),(-.06,0,0)):                   # a crossbow that throws kitchen turners
        box((0,.10,0),(.22,1.10,.20),D2,.05);box((0,.10,.11),(.12,1.12,.05),goldp,.02)
        pipe([(-.82,.10,.04),(-.62,-.22,.05),(-.28,-.42,.06),(0,-.48,.06),(.28,-.42,.06),(.62,-.22,.05),(.82,.10,.04)],.075,A)
        for s in (-1,1):ball((s*.82,.12,.04),.10,goldp);rod((s*.80,.12,.06),(0,.50,.12),.018,cream);ring((s*.46,-.34,.06),.08,.025,goldp,(pi/2,0,s*-.5))
        def turner(p,rot,sc):
            with G(p,rot,sc):
                plate([(-.25,0),(.25,0),(.29,.46),(-.29,.46)],.045,st,(0,0,0),(pi/2,0,0))
                for x in (-.13,0,.13):box((x,-.23,.012),(.055,.28,.05),M('4C6384',.4),.01)
                rod((0,.0,0),(0,.22,.05),.035,iron);rod((0,.20,.05),(0,.66,.06),.062,red);ball((0,.68,.06),.07,goldp)
        turner((0,-.36,.19),(0,0,0),1.12)
        cyl((0,.56,.02),.16,.26,A,(0,pi/2,0));ball((.16,.56,.02),.09,goldp);ball((-.16,.56,.02),.09,goldp)
    cyl((.40,.50,1.42),.17,.40,M('F7F3EA',.4,coat=.5));ring((.40,.50,1.60),.17,.025,goldp)
    for a,l in ((-.5,.44),(.3,.52),(1.2,.46)):
        x,y=.40+C(a)*.12,.50+S(a)*.12;rod((.40+C(a)*.05,.50+S(a)*.05,1.6),(x,y,1.6+l),.03,red);ball((x,y,1.66+l),(.09,.03,.12),st)
def popcorn():
    wh=M('FFF8EC',.35,coat=.5)
    with G((0,.22,1.24)):                              # striped cinema wagon with a brass horn
        for i in range(12):
            a=tau*i/12;with_=A if i%2 else wh
            with G((0,0,0),(0,0,a)):plate([(-.115,0),(.115,0),(.145,.72),(-.145,.72)],.06,with_,(0,-.44,0),(0.0,0,0))
        cyl((0,0,.36),.42,.70,wh,r2=.50,seg=24);ring((0,0,.02),.45,.04,goldp);ring((0,0,.74),.53,.045,goldp)
        q=random.Random(4)
        for i in range(44):
            a=q.uniform(0,tau);r=math.sqrt(q.random())*.44;pop((C(a)*r,S(a)*r,.76+.26*(1-(r/.46)**2)+q.uniform(-.03,.05)),.085)
    with G((0,-.30,1.62),(pi/2-.10,0,0)):
        lathe([(.16,-.10),(.16,.12),(.20,.30),(.32,.50),(.37,.56),(.33,.57),(.17,.34),(.12,.2)],goldp,seg=44,smooth=50);ring((0,0,.555),.35,.04,A);ring((0,0,-.02),.175,.035,A)
        for i in range(9):
            a=i*2.4;pop((C(a)*.04*i**.6,S(a)*.04*i**.6,.50+.03*(i%3)),.085)
    for x,y,z in ((-.26,-.98,2.0),(.20,-1.06,1.76),(.06,-.92,2.22),(-.52,-.30,1.36),(.54,-.10,1.34)):pop((x,y,z),.075)
    for s in (-1,1):EY(s,(0,.14,-.26,1.92),.09)
def vacuum():
    yoke(.40,.36)
    with G((0,.20,1.66)):
        merge([ball((0,.06,.04),(.42,.50,.38),A),ball((0,-.26,.0),(.30,.26,.26),A)],A,.02,8);ring((0,.10,.04),.43,.04,goldp,(pi/2,0,0));box((0,.10,.44),(.16,.50,.07),D2,.03);ball((0,.36,.42),.09,red)
        for s in (-1,1):EY(s,(0,.14,-.36,.20),.10);cyl((s*.40,.22,-.12),.20,.10,ink,(0,pi/2,0));cyl((s*.46,.22,-.12),.11,.03,goldp,(0,pi/2,0))
        ball((0,.30,.10),(.30,.34,.30),glass('C8F6FF',.22))
    for i in range(7):                                 # ribbed hose
        t=i/6;ring((0,-.24-.30*t,1.58-.02*S(t*pi)),.165,.05,D2 if i%2 else M('B99CFF',.4,coat=.4),(pi/2,0,0))
    with G((0,-.56,1.60),(pi/2,0,0)):
        lathe([(.13,0),(.17,.10),(.34,.42),(.40,.50),(.40,.56),(.33,.55),(.14,.16)],goldp,seg=44,smooth=50);ring((0,0,.55),.375,.045,D2)
        for i in range(3):
            pipe([(C(a0+i*tau/3)*(.06+.085*k),S(a0+i*tau/3)*(.06+.085*k),.36+.05*k) for k,a0 in [(k,k*.75) for k in range(5)]],.018,M("C9B4FF",emit=.7))
        cyl((0,0,.30),.22,.02,M('2A1A5E',.5))
    for x,y,z,h in ((.16,-1.22,1.80,'FFD84A'),(-.20,-1.28,1.60,'8CF07A'),(.04,-1.34,1.46,'FF8AB0')):box((x,y,z),(.07,.07,.07),M(h,emit=.6),.015,(.5,.4,x*9))
def rainbow():
    yoke(.40,.50);wh=M('FFF7FB',.28,coat=.7)
    with G((0,.04,1.74),(pi/2-.03,0,0)):
        lathe([(.01,-.50),(.24,-.47),(.33,-.28),(.33,.0),(.24,.20),(.20,.55),(.27,.66),(.27,.72),(.18,.70),(.01,.6)],wh,seg=52,smooth=50);ring((0,0,-.26),.34,.04,goldp);ring((0,0,.70),.245,.045,goldp)
        for i,h in enumerate(('FF4B57','FF9A2C','FFE14A','5FDB5C','49B6FF','A66BFF')):ring((0,0,-.12+i*.115),.345-.022*i,.052,M(h,.25,coat=.7,emit=.15))
        ball((0,0,.72),(.19,.19,.10),M('FFFDE0',emit=3))
        for k in range(8):a=tau*k/8;rod((C(a)*.10,S(a)*.10,.78),(C(a)*.30,S(a)*.30,.98 if k%2 else 1.10),.035,M(('FF8AC0','FFE14A','8CF07A','8AD6FF')[k%4],emit=1.8),r2=.005)
    with G((0,.06,2.08)):
        for i,h in enumerate(('FF4B57','FF9A2C','FFE14A','5FDB5C','49B6FF','A66BFF')):
            r=.46-.052*i;pipe([(C(t)*r,0,S(t)*r) for t in [pi*k/14 for k in range(15)]],.030,M(h,.25,coat=.7,emit=.2))
        for s in (-1,1):merge([ball((s*.36,0,.0),(.15,.13,.11),white),ball((s*.48,.0,-.02),(.10,.10,.08),white),ball((s*.25,0,-.01),(.10,.10,.08),white)],M('FFFFFF',.6,coat=0),.018,4)
    with G((0,-.16,2.14)):plate(star(.17),.06,goldp,(0,0,.03))
def party():
    yoke(.50,.36);cols=('FF4B6A','FFC82E','3FC0FF','58D66A','B06BFF','FF8A2E','FF7AC0')
    with G((0,.02,1.70),(pi/2-.28,0,0)):               # a honeycomb of seven loaded firework tubes
        for i in range(7):
            x,y=(0,0) if i==6 else (C(tau*i/6)*.30,S(tau*i/6)*.30);m=M(cols[i],.3,coat=.6)
            cyl((x,y,0),.15,.90,m,seg=28,b=.02);[ring((x,y,z),.152,.024,white) for z in (-.22,.02,.26)];ring((x,y,.44),.145,.028,goldp)
            lathe([(.12,.40),(.115,.62),(.16,.63),(.07,.80),(.005,.90)],M(cols[(i+2)%7],.3,coat=.6),(x,y,0),seg=24,smooth=30);ball((x,y,.92),.035,GL)
        for z in (-.34,.34):ring((0,0,z),.47,.05,D2);ring((0,0,z),.50,.022,goldp)
        ball((0,0,-.50),(.36,.36,.12),D2)
    for s in (-1,1):
        rod((s*.50,.42,1.2),(s*.62,.52,2.20),.028,goldp)
        for i in range(3):plate([(0,0),(.0,.15),(.20,.075)],.02,M(cols[(i*2+(s>0))%7],.4),(s*(.52+.03*i),.44+.03*i,1.60+i*.20),(pi/2,0,0 if s>0 else pi))
        plate(star(.13),.05,goldp,(s*.62,.50,2.28))
    for k in range(16):
        a=k*2.4;rod((C(a)*.5,S(a)*.45-.2,1.9+.03*(k%7)),(C(a)*.5+.03,S(a)*.45-.2,1.95+.03*(k%7)),.018,M(cols[k%7],emit=.6))

# ---- the big update: nine more things from the house
def blender():
    gl_=glass('D8F6FF',.24);sm=M('FF6FA8',.25,coat=.6,emit=.1)
    with G((0,.02,1.24)):
        lathe([(.01,0),(.46,0),(.50,.08),(.44,.34),(.34,.42),(.01,.42)],A,seg=48,smooth=40);ring((0,0,.06),.49,.035,goldp);ring((0,0,.42),.33,.04,goldp)
        box((0,-.46,.20),(.44,.06,.18),cream,.03,(-.12,0,0))
        for i,h in enumerate(('58D66A','FFE14A','49B6FF')):cyl((-.13+i*.13,-.50,.20),.045,.05,M(h,emit=.5),(pi/2,0,0))
        lathe([(.25,.44),(.30,.52),(.42,1.18),(.44,1.20)],gl_,seg=48,smooth=60);lathe([(.01,.46),(.25,.47),(.36,.94),(.30,1.00),(.12,.90),(.01,.86)],sm,seg=48,smooth=60);ring((0,0,1.20),.43,.035,white)
        for k in range(4):a=tau*k/4+.3;rod((C(a)*.29,S(a)*.29,.50),(C(a)*.43,S(a)*.43,1.18),.022,white)
        for k in range(3):                              # the whirl throws fruit over the rim
            pipe([(C(a0+t*.9)*(.10+.09*t),S(a0+t*.9)*(.10+.09*t),.92+.10*t) for t,a0 in [(t,k*tau/3) for t in range(5)]],.03,M('FFC2DC',emit=.5))
        for x,y,z,r,h in ((-.12,-.10,1.30,.13,'E8232F'),(.16,.04,1.36,.12,'FFD23A'),(-.02,.20,1.46,.10,'58C447'),(.22,-.30,1.30,.09,'FF8A2E'),(-.32,-.16,1.44,.08,'7A4AE8')):ball((x,y,z),r,M(h,.25,coat=.8));rod((x,y,z+r*.8),(x+.03,y,z+r*1.5),.014,M('3E7A2A'))
        pipe([(.38,.12,.64),(.62,.20,.70),(.66,.20,.98),(.43,.13,1.10)],.05,A);box((0,-.62,1.02),(.24,.30,.05),white,.02,(.5,0,0))
def mortar():
    st=M('B9B6B2',.7,coat=.05,var=.14,bump=.35,scale=9);yoke(.52,.30)
    with G((0,.06,1.50),(.50,0,0)):
        lathe([(.01,-.30),(.30,-.30),(.34,-.24),(.24,-.14),(.36,.06),(.52,.34),(.54,.44),(.46,.46),(.34,.22),(.01,.16)],st,seg=56,smooth=45);ring((0,0,.45),.50,.045,goldp);ring((0,0,-.14),.25,.04,goldp)
        for k in range(8):a=tau*k/8;crest_=plate(star(.08),.03,goldp,(C(a)*.44,S(a)*.44,.20),(-.5,0,a+pi/2))
        ball((0,0,.30),(.40,.40,.12),M('C22A18',.3,coat=.7,emit=.12));q=random.Random(6)
        for i in range(26):
            a=i*2.4;r=.075*math.sqrt(i);h=('E8231A','E8231A','3FA63A','FFB52E')[i%4];x,y=C(a)*r,S(a)*r
            pipe([(x-.07,y,.40),(x,y+.02,.44),(x+.08,y+.05,.42)],.026,M(h,.2,coat=.8));
        rod((.06,.10,.36),(.24,.42,1.06),.085,st,r2=.115);ball((.255,.445,1.10),.135,st);ring((.19,.34,.86),.115,.03,goldp,(-.42,.24,0))
    for s in (-1,1):EY(s,(0,.14,-.40,1.52),.09)
def pressure():
    st=M('D5DEE9',.16,.55,coat=.7)
    with G((0,.04,1.24)):
        lathe([(.01,0),(.50,0),(.56,.08),(.56,.56),(.60,.60),(.60,.68),(.01,.68)],st,seg=60,smooth=40);ring((0,0,.10),.56,.03,D2);ring((0,0,.64),.60,.045,goldp)
        lathe([(.57,.68),(.50,.80),(.30,.90),(.01,.94)],st,seg=60,smooth=60);cyl((0,0,.98),.14,.12,D2,b=.03);cyl((0,0,1.09),.07,.14,goldp);ball((0,0,1.20),.11,M('E8232F',.25,coat=.8))
        for s in (-1,1):box((s*.74,0,.52),(.34,.20,.12),D2,.05);box((s*.60,0,.72),(.12,.18,.20),goldp,.03)
        box((0,-.10,.90),(.12,.70,.07),D2,.03)
        with G((0,-.565,.36),(pi/2,0,0)):cyl((0,0,0),.20,.07,goldp);cyl((0,0,.04),.16,.02,cream);rod((0,0,.06),(.09,.08,.06),.018,red);[box((C(t)*.12,S(t)*.12,.055),(.03,.03,.01),M('E8232F' if t<1 else '2F3A52'),.004) for t in (0,.7,1.4,2.1,2.8)]
        rod((.26,-.20,.84),(.40,-.50,1.02),.07,goldp,r2=.10)
    w=M('FFFFFF',.7,coat=0,emit=.12)
    merge([ball((.46+i*.09,-.62-i*.17,2.30+i*.10-.02*i*i),.12+.035*i,w) for i in range(4)]+[ball((.0+.08*S(i*2),.02,2.56+i*.16),.09+.035*i,w) for i in range(3)],w,.02,5)
def whisk():
    yoke(.40,.46);st=M('E3ECF6',.14,.6,coat=.6);bolt=M('FFF9A8',emit=4)
    with G((0,.10,1.74)):
        merge([ball((0,.22,0),(.30,.40,.27),A),ball((0,-.18,.0),(.25,.30,.22),A)],A,.02,8);pipe([(0,.42,.22),(0,.30,.44),(0,-.14,.44),(0,-.30,.18)],.075,D2);ring((0,-.10,0),.27,.035,goldp,(pi/2,0,0))
        for i in range(3):cyl((.27,.10+i*.13,.05),.04,.05,(GL,goldp,white)[i],(0,pi/2,0))
        for s in (-1,1):EY(s,(0,.12,-.34,.13),.08)
        for s in (-1,1):
            with G((s*.17,-.46,-.05),(pi/2,0,-s*.10)):
                cyl((0,0,.06),.045,.26,goldp)
                for k in range(4):
                    a=pi*k/4;pipe([(C(a)*.04,S(a)*.04,.16),(C(a)*.21,S(a)*.21,.42),(C(a)*.17,S(a)*.17,.62),(0,0,.72),(-C(a)*.17,-S(a)*.17,.62),(-C(a)*.21,-S(a)*.21,.42),(-C(a)*.04,-S(a)*.04,.16)],.018,st)
                ball((0,0,.73),.05,GL)
    q=random.Random(3)
    for k in range(4):
        a=tau*k/4+.5;p=Vector((C(a)*.36,-.86-.1*(k%2),1.70+S(a)*.30))
        for j in range(3):n=p+Vector((C(a)*.10+q.uniform(-.06,.06),q.uniform(-.14,.05),S(a)*.10+q.uniform(-.06,.06)));rod(p,n,.026-.006*j,bolt);p=n
def lint():
    yoke(.62,.42);wh=M('FDFBF6',.45,coat=.4)
    with G((0,-.12,1.72)):
        cyl((0,0,0),.50,.92,wh,(0,pi/2,0),b=.04,seg=56)
        for s in (-1,1):cyl((s*.50,0,0),.38,.08,A,(0,pi/2,0));cyl((s*.56,0,0),.16,.06,goldp,(0,pi/2,0));ring((s*.42,0,0),.505,.03,D2,(0,pi/2,0))
        q=random.Random(9);cs=('FF6FA8','FFD23A','49B6FF','B9743A','3A4358','58D66A','FF8A2E')
        for i in range(60):
            a=q.uniform(0,tau);x=q.uniform(-.38,.38);r=q.uniform(.04,.10);ball((x,C(a)*.50,S(a)*.50),(r,r,r*.8),M(cs[i%7],.85,coat=0))
        ball((.10,-.36,.36),(.13,.13,.12),M('FFC928',.5));ball((.10,-.47,.36),(.06,.07,.03),beak)      # a duckling stuck to it
        for s in (-1,1):ball((.10+s*.05,-.46,.42),.024,ink)
    pipe([(.62,-.12,1.72),(.66,.40,1.80),(0,.62,1.90)],.045,goldp);pipe([(-.62,-.12,1.72),(-.66,.40,1.80),(0,.62,1.90)],.045,goldp);rod((0,.60,1.88),(0,.86,2.24),.08,A,r2=.10);ball((0,.88,2.28),.12,D2)
def keepbox():
    bx=M('5FE0CC',.12,coat=1,emit=.05)
    with G((0,.10,1.26)):
        box((0,0,.26),(.94,.78,.50),bx,.10,taper=1.10);ring((0,0,.52),.001,.001,goldp);box((0,0,.52),(1.10,.94,.07),white,.03);box((0,-.02,.56),(.86,.72,.03),M('1E6E66'),.01)
        with G((0,.44,.56),(-1.02,0,0)):box((0,-.42,0),(1.12,.96,.10),D2,.04);box((0,-.42,.06),(.84,.70,.04),M('5B8CF0',.3,coat=.6),.02);plate(star(.20),.05,goldp,(0,-.42,.09),(pi/2,0,0))
        for s in (-1,1):box((s*.58,-.02,.42),(.07,.34,.24),D2,.03);box((s*.61,-.02,.36),(.04,.20,.07),goldp,.015)
        for s in (-1,1):EY(s,(0,.17,-.40,.33),.10)
        ball((0,-.05,.80),.24,M('FFE25A',emit=1.6));ball((0,-.05,.80),.30,glass('FFF7C8',.25));plate(star(.36),.05,M('FFF3A0',emit=1.2),(0,-.05,.80),(-.5,0,.0))
        for k,h in enumerate(('FF4B57','49B6FF','8CF07A','FF8AC0')):a=tau*k/4+.5;ball((C(a)*.42,-.05+S(a)*.30,.92+.05*k),.085,M(h,emit=.9))
def dragonjar():
    cl=M('8E431A',.16,coat=1,var=.12,scale=5);dg=M('FFC23A',.2,.6,coat=.7)
    for s in (-1,1):
        box((s*.52,.10,1.42),(.14,.62,.50),D2,.05,taper=.7);cyl((s*.62,.10,1.40),.30,.12,oak,(0,pi/2,0));ring((s*.62,.10,1.40),.28,.045,goldp,(0,pi/2,0));cyl((s*.70,.10,1.40),.09,.06,goldp,(0,pi/2,0))
        for k in range(6):a=tau*k/6;rod((s*.66,.10,1.40),(s*.66,.10+C(a)*.25,1.40+S(a)*.25),.025,goldp)
    with G((0,.14,1.86),(pi/2-.16,0,0)):                # a siege gun made of a glazed water jar
        lathe([(.01,-.72),(.26,-.70),(.44,-.48),(.55,-.12),(.52,.24),(.38,.56),(.36,.70),(.46,.82),(.47,.94),(.34,.96),(.28,.70),(.01,.40)],cl,seg=64,smooth=60)
        ring((0,0,.88),.44,.065,goldp);ring((0,0,.60),.375,.04,goldp);ring((0,0,-.52),.43,.04,goldp);ball((0,0,.66),.27,M('FF7A1E',emit=2))
        pts=[(C(t)*(r+.03),S(t)*(r+.03),z) for t,r,z in [(-2.6+i*.40,(.47,.52,.55,.555,.555,.55,.545,.53,.51,.48,.45,.42)[i],-.40+i*.075) for i in range(12)]]
        pipe(pts,.062,dg)
        for i in range(1,11):x,y,z=pts[i];n=Vector((x,y,0)).normalized();rod((x+n.x*.03,y+n.y*.03,z),(x+n.x*.14,y+n.y*.14,z-.05),.04,dg,r2=.005)
        x,y,z=pts[-1];n=Vector((x,y,0)).normalized()
        ball((x+n.x*.05,y+n.y*.05,z+.05),(.14,.14,.15),dg)
        for q in (-1,1):t=Vector((-n.y,n.x,0))*q;ball((x+n.x*.15+t.x*.07,y+n.y*.15+t.y*.07,z+.05),.035,M('E8232F',emit=1));rod((x+t.x*.08+n.x*.08,y+t.y*.08+n.y*.08,z-.03),(x+t.x*.18+n.x*.18,y+t.y*.18+n.y*.18,z-.22),.035,dg,r2=.006)
def fizz():
    yoke(.50,.40);gn=M('2FA04A',.10,coat=1);cap=M('FFD23A',.3,coat=.6)
    for s in (-1,1):
        with G((s*.25,.06,1.74),(pi/2-.06,0,0)):
            lathe([(.01,-.56),(.18,-.55),(.22,-.46),(.22,.16),(.17,.34),(.085,.52),(.08,.62),(.01,.62)],gn,seg=40,smooth=60);cyl((0,0,-.12),.226,.36,A if s<0 else D2,b=.01);ring((0,0,.06),.225,.02,white);ring((0,0,-.30),.225,.02,white)
            cyl((0,0,.66),.10,.12,cap,b=.02);plate(star(.10),.03,white,(0,-.22,-.12),(0,0,0))
            for k in range(4):a=tau*k/4+pi/4;plate([(0,-.10),(.17,-.18),(.17,-.02),(0,.16)],.03,M('FF7A2A',.3,coat=.6),(C(a)*.20,S(a)*.20,-.46),(0,0,a))
            for i in range(5):ball((.10*S(i*2.2),.10*C(i*1.7),-.64-.07*i),.05+.012*(i%3),glass('D8F8FF',.4))
    box((0,.10,1.52),(.20,1.0,.14),D2,.04);ring((0,-.02,1.74),.001,.001,goldp)
    for y in (-.22,.34):
        for s in (-1,1):ring((s*.25,y,1.74),.245,.03,goldp,(pi/2,0,0))
    pipe([(0,.40,1.6),(0,.62,1.9),(0,.40,2.12)],.04,goldp);ball((0,.36,2.14),.09,GEM)
def fridge():
    body=M('8FE6D2',.18,coat=.9);por=M('C98CFF',emit=1.8);por2=M('FFE6FF',emit=3)
    with G((0,.14,1.26)):
        box((0,.10,.66),(.86,.46,1.32),body,.12);box((0,-.14,.66),(.66,.04,1.10),M('3A2A78',emit=.3),.03)
        for r,h in ((.46,por),(.34,D2),(.22,por)):
            o=ring((0,-.17,.66),r*.66,.035,h,(pi/2,0,0));o.scale=(1,1.55,1)
        o=ball((0,-.17,.66),(.13,.03,.20),por2)
        for k in range(9):a=k*2.4;ball((C(a)*.07*math.sqrt(k),-.20-.05*(k%3),.66+S(a)*.11*math.sqrt(k)),.03,por2)
        with G((-.43,-.14,.66),(0,0,-1.15)):box((.40,-.05,.0),(.82,.12,1.30),body,.06);box((.40,-.12,.42),(.70,.03,.34),white,.02);box((.40,-.12,-.18),(.70,.03,.74),white,.02);rod((.70,-.18,-.05),(.70,-.18,.35),.035,goldp);[plate(star(.07),.02,M(h),(.18+.15*i,-.15,.44-.06*(i%2))) for i,h in enumerate(('FF4B57','FFD23A','49B6FF'))];[box((.40,.05,z),(.60,.12,.05),cream,.02) for z in (-.35,.05,.40)]
        box((0,.10,1.36),(.92,.52,.09),goldp,.04)
        for s in (-1,1):EY(s,(0,.16,-.13,1.50),.10)
        for s in (-1,1):ball((s*.30,-.10,.0),(.10,.14,.06),beak)

COL=('4F74A8','C9DB30','38CE75','3DA8E5','A47FFB','FB626A')
def crest(p,rz,sc=1,tilt=-.1):
    with G(p,(0,0,rz),sc):
        with G((0,0,0),(tilt,0,0)):
            cyl((0,-.02,0),.175,.07,goldp,(pi/2,0,0));cyl((0,-.055,0),.140,.03,D2,(pi/2,0,0));ball((0,-.08,-.02),(.095,.03,.075),yellow);ball((.045,-.095,.055),(.055,.035,.05),yellow);ball((.10,-.10,.045),(.04,.02,.018),beak)
def flag(x,y,z0,z1,s):
    rod((x,y,z0),(x,y,z1),.030,goldp);ball((x,y,z1+.04),.06,goldp);v=[];f=[];n=12;h=z1-.07
    for i in range(n+1):
        t=i/n
        for z in (h,h-.54-(.16*(1-abs(2*t-1)))*-1*-1):v.append((x+s*(.03+t*.44),y+.07*S(t*6.5),z))
    for i in range(n):f.append((2*i,2*i+2,2*i+3,2*i+1))
    o=obj('flag',v,f,A,180);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.025;plate(star(.12),.03,goldp,(x+s*.25,y-.02,h-.27))
def foot(royal):
    trim=goldp if royal else M('D9A860',.45,.1,coat=.3);wall=marble if royal else cream
    cyl((0,0,.07),1.12,.14,stone2,seg=8,b=.03);stones(1.0,.10,.20,16,.26);cyl((0,0,.33),.97,.14,wall,seg=8,b=.04);ring((0,0,.41),.91,.035,trim,seg=8)
    for a in (pi*.25,pi*.75,pi*1.25,pi*1.75):
        x,y=C(a)*1.10,S(a)*1.10;box((x,y,.22),(.36,.36,.30),wall if royal else stone,.04,(0,0,a));box((x,y,.38),(.40,.40,.05),trim,.02,(0,0,a))
        if royal:duck((x,y,.40),a+pi/2,.40,col=goldp,angry=False)
        else:cyl((x,y,.47),.13,.12,A,b=.03);ball((x,y,.60),.10,GEM)
    return trim,wall
def drumwall(z0,z1,r0,r1,trim,wall,royal,crests=1):
    h=z1-z0;cyl((0,0,(z0+z1)/2),r0,h,A,seg=8,b=.05,r2=r1);cyl((0,0,z1+.03),r1+.10,.09,wall,seg=8,b=.03);ring((0,0,z1+.09),r1+.04,.04,trim,seg=8)
    for i in range(8):
        a=tau*i/8;x,y=C(a),S(a)
        if royal:rod((x*(r0+.06),y*(r0+.06),z0),(x*(r1+.06),y*(r1+.06),z1+.02),.055*(.6+.4*r0),trim);ball((x*(r1+.10),y*(r1+.10),z1+.08),.085*(.5+.5*r0),trim);ball((x*(r1+.10),y*(r1+.10),z1+.16),.055*(.5+.5*r0),GEM)
        else:rod((x*(r0+.02),y*(r0+.02),z0),(x*(r1+.02),y*(r1+.02),z1),.045,wall)
    for i in range(8):
        a=tau*(i+.5)/8;r=(r0+r1)/2*.93
        if royal or i%2==0:crest((C(a)*r*1.01,S(a)*r*1.01,(z0+z1)/2),a+pi/2,min(1,h/.46)*(.55+.45*r0))
        else:
            with G((C(a)*r,S(a)*r,(z0+z1)/2),(0,0,a+pi/2)):box((0,-.0,0),(.22,.05,h*.5),D2,.02)
def one(royal):
    trim,wall=foot(royal);drumwall(.40,.84,.84,.76,trim,wall,royal)
    if royal:
        for s in (-1,1):flag(s*.62,.86,.3,1.95,s)
    else:flag(.62,.86,.3,1.60,1)
    cyl((0,0,.965),.64,.07,iron,seg=40);ring((0,0,1.0),.61,.03,trim)
def two(royal):
    trim,wall=foot(royal);drumwall(.40,.62,.98,.94,trim,wall,royal)
    # lower deck: two round gun plates towards the viewer, the keep between them
    for x,y in LOW:cyl((x,y,.735),.37,.05,iron,seg=32);ring((x,y,.76),.35,.025,trim)
    cyl((0,0,.72),1.0,.04,wall,seg=8)
    drumwall(.72,1.46,.50,.46,trim,wall,royal);cyl((0,0,1.60),.66,.10,wall,seg=8,b=.03);ring((0,0,1.66),.62,.04,trim,seg=8);cyl((0,0,1.67),.52,.06,iron,seg=40);ring((0,0,1.70),.50,.025,trim)
    for i in range(8):
        a=tau*i/8;rod((C(a)*.47,S(a)*.47,1.36),(C(a)*.62,S(a)*.62,1.57),.04,trim)
    f=1/math.sqrt(2)                                    # the grand stair and door face the viewer
    with G((f*.50,-f*.50,.74),(0,0,pi/4)):
        box((0,-.0,.22),(.30,.10,.42),trim,.04);box((0,-.05,.20),(.22,.06,.34),M('5A3416',.5),.03);ball((.06,-.09,.20),.022,goldp)
        if royal:crest((0,-.04,.56),0,.85,0)
    with G((f*.86,-f*.86,.56),(0,0,pi/4)):duck((0,.10,.20),0,.50,lambda:(ball((0,-.02,.80),(.235,.23,.15),A),ring((0,-.04,.76),.235,.035,goldp)),'up')
    if royal:
        for s in (-1,1):flag(s*.70 if s>0 else -.40,.40 if s>0 else .78,.7,2.35,s)
    else:flag(.70,.40,.7,2.0,1)

# ---- things that dress up the tower itself: 50-58 on the wall or roof, 60-69 round the foot. The base is a holdout, so each piece already goes round it.
def deco(i,st):
    top=1.0 if st==1 else 1.70;R0=1.16;rd=M('E8323C',.3,coat=.6);wh=M('FFF8EC',.35,coat=.5);bl=M('2F6FD8',.3,coat=.6);mt=M('5FE0CC',.3,coat=.6);pk=M('FF7CB4',.3,coat=.6);sv=M('D5DEE9',.16,.55,coat=.7)
    f=1/math.sqrt(2)
    def front(p,r=0,sc=1):return G((f*p[0]+f*-p[1]*-1*1 if 0 else f*(p[0]-p[1]),f*(p[0]+p[1]),p[2]),(0,0,pi/4+r),sc)   # p: right, back, up as the viewer sees it
    if i==50:
        for r in (-.95,0,.95):
            with G((0,0,.62),(0,0,pi/4+r)):
                with G((0,-1.06,0),(pi/2-.12,0,0)):lathe([(.34,0),(.35,.03),(.22,.10),(.01,.14)],sv,seg=44,smooth=60);ring((0,0,.02),.34,.03,goldp);cyl((0,0,.17),.05,.08,ink);ball((0,0,.22),.075,rd)
    elif i==51:
        for z,h,k in ((.52,rd,.06),(.60,M('FFD23A',.4),-.05),(.70,M('49B6FF',.4),.08),(.78,M('58D66A',.4),-.07)):ring((0,0,z),1.02,.045,h,(k,k*.6,0))
        with front((0,-1.06,.64)):
            for q in range(5):a=tau*q/5;ring((C(a)*.13,0,S(a)*.13),.10,.028,(rd,bl,pk,mt,goldp)[q],(pi/2,a,0))
            ball((0,-.03,0),.09,M('8B5CF0',.3))
    elif i==52:
        o=lathe([(1.30,.30),(1.26,.62),(1.08,.98),(.78,1.22),(.70,1.26)],glass('FF9AD0',.20),seg=48,smooth=80)
        for z,r in ((.30,1.30),(.62,1.26),(.98,1.08),(1.22,.78)):ring((0,0,z),r,.022,wh)
        for k in range(12):a=tau*k/12;pipe([(C(a)*r,S(a)*r,z) for z,r in ((.30,1.30),(.62,1.26),(.98,1.08),(1.22,.78))],.014,wh)
        ring((0,0,.28),1.30,.045,pk)
    elif i==53:
        for r in (-.8,.8):
            with G((0,0,.70),(0,0,pi/4+r)):
                with G((0,-1.05,0),(pi/2-.35,0,0)):
                    lathe([(.30,0),(.27,.12),(.16,.22),(.01,.26)],sv,seg=40,smooth=60);ring((0,0,0),.30,.035,rd)
                    for z,q,n in ((.08,.285,10),(.17,.215,7)):[ball((C(tau*k/n)*q,S(tau*k/n)*q,z),.026,ink) for k in range(n)]
    elif i==54:
        with G((-.62,.62,0) if 0 else (f*.95,f*.95,.3)):
            rod((0,0,0),(0,0,1.75),.045,goldp);lathe([(.16,2.10),(.17,2.10),(.36,1.70),(.34,1.70),(.15,2.06)],wh,seg=40,smooth=60);ring((0,0,1.71),.35,.03,rd);ring((0,0,2.10),.165,.025,rd);ball((0,0,1.78),.17,M('FFE27A',emit=3))
            for k in range(10):a=tau*k/10;ball((C(a)*.35,S(a)*.35,1.63),.03,goldp)
    elif i==55:
        pp=M('D9A868',.75,coat=0,var=.08);p2=M('B98246',.75,coat=0)
        with front((0,-1.02,.62)):
            box((0,0,0),(.80,.30,.72),pp,.05);box((0,.02,.40),(.78,.24,.09),p2,.02)
            for q in (-1,1):ball((q*.18,-.16,.06),(.10,.03,.11),ink);ball((q*.18,-.18,.07),(.06,.02,.07),white);ball((q*.17,-.20,.06),(.03,.015,.04),ink);rod((q*.22,-.16,-.12),(q*.40,-.17,-.09),.012,ink);rod((q*.22,-.16,-.18),(q*.40,-.17,-.20),.012,ink);rod((q*.26,0,.40),(q*.26,0,.62),.10,p2,r2=.01)
            ball((0,-.17,-.08),(.04,.02,.03),pk)
    elif i==56:
        for q in (-1,1):
            with front((q*.86,-.62,.12)):
                lathe([(.01,0),(.20,.01),(.25,.09),(.25,.50),(.20,.62),(.09,.68),(.01,.68)],M('FF7A22',.3,coat=.6),seg=40,smooth=60);ring((0,0,.74),.11,.02,sv);cyl((0,0,.74),.04,.12,brass);cyl((0,0,.82),.08,.03,rd);plate([(0,.13),(.09,-.06),(-.09,-.06)],.02,M('FFD23A'),(0,-.255,.32));ring((0,0,.10),.25,.025,iron)
    elif i==57:
        with front((-.92,-.55,.12)):
            for k,h in enumerate((mt,wh,pk,mt)):cyl((0,0,.12+k*.20),.25,.185,h,b=.03);ring((0,0,.21+k*.20),.25,.02,sv);[ball((C(a)*.245,S(a)*.245,.12+k*.20),(.035,.035,.035),(rd,goldp,wh)[k%3]) for a in [tau*j/8 for j in range(8)]]
            ball((0,0,.84),(.24,.24,.07),mt);[box((q*.28,0,.50),(.03,.07,.92),sv,.01) for q in (-1,1)];rod((-.27,0,.97),(.27,0,.97),.035,oak)
    elif i==58:
        gm=M('BFEFFF',.03,.5,coat=1,emit=.18);lf=[M(h,.6,coat=.1) for h in ('3F9E3A','6CC04A','2F7A34')]
        for r in (-1.0,0,1.0):
            with G((0,0,.62),(0,0,pi/4+r)):
                with G((0,-1.06,0),(-.10,0,0)):
                    o=ball((0,0,.04),(.27,.03,.38),gm);o=ring((0,0,.04),.29,.035,goldp,(pi/2,0,0));o.scale=(1,1.36,1);box((.08,-.035,.14),(.04,.01,.22),white,.004,(0,.5,0))
                    for k in range(12):a=tau*k/12;ball((C(a)*.31,.0,.04+S(a)*.42),(.10,.05,.06),lf[k%3],(0,-a+.6,0))
    elif i==60:
        for a in (0,pi/2,pi,3*pi/2):
            with G((0,0,0),(0,0,a)):
                with G((0,-1.20,.24)):cyl((0,0,0),.24,.16,M('2A2F3C',.6),(0,pi/2,0) if 0 else (pi/2,0,0));cyl((0,-.09,0),.13,.05,rd,(pi/2,0,0));cyl((0,-.12,0),.05,.04,goldp,(pi/2,0,0));box((0,.03,.26),(.34,.16,.10),sv,.03)
    elif i==61:
        for a in (pi/4,3*pi/4,5*pi/4,7*pi/4):
            with G((C(a)*1.12,S(a)*1.12,.40)):
                pipe([(C(t)*.15,S(t)*.15,t/36) for t in [k*.5 for k in range(38)]],.03,sv,res=3);cyl((0,0,.56),.21,.06,rd);cyl((0,0,.0),.21,.05,bl)
    elif i==62:
        lathe([(1.16,.0),(1.36,.05),(1.52,.40),(1.60,.42),(1.60,.47),(1.50,.46),(1.32,.12)],wh,seg=64,smooth=50);ring((0,0,.45),1.57,.04,bl)
        for k in range(10):a=tau*k/10;ball((C(a)*1.44,S(a)*1.44,.26),(.10,.10,.10),rd);ball((C(a+.2)*1.42,S(a+.2)*1.42,.18),.06,M('58C447',.4))
        cyl((0,0,.30),1.42,.02,M('6FD2F2',.08,coat=1,emit=.15))
    elif i==63:
        for k in range(8):
            v=[];
            pipe([(C(tau*(k+j/6)/8)*1.24,S(tau*(k+j/6)/8)*1.24,.24) for j in range(7)],.21,rd if k%2 else wh,res=4)
    elif i==64:
        for q in (-1,1):
            with front((q*.98,-.62,.40),0):
                rod((0,0,-.2),(q*.36,-.10,.95),.045,oak);ball((q*.38,-.10,1.0),.06,rd)
                with G((-q*.02,-.02,-.22)):lathe([(.01,-.13),(.13,-.10),(.21,.02),(.19,.03),(.11,-.06),(.01,-.08)],sv,seg=36,smooth=60)
    elif i==65:
        with G((-f*.55,f*.55,0)):
            rod((0,0,.4),(0,0,top+2.05),.05,wh);H=top+1.95
            for k in range(10):
                v=[];g=[]
                for a_ in range(6):
                    r=(0,.32,.62,.88,1.06,1.12)[a_];z=(0,-.05,-.16,-.33,-.52,-.62)[a_]
                    for j in range(5):t=tau*(k+j/4)/10;v.append((C(t)*r,S(t)*r,H+z+.04*S(pi*j/4)*a_/5))
                for a_ in range(5):
                    for j in range(4):c=a_*5+j;g.append((c,c+1,c+6,c+5))
                o=obj('u',v,g,rd if k%2 else wh,180);m=o.modifiers.new('t','SOLIDIFY');m.thickness=.03
            ball((0,0,H+.06),.08,goldp)
    elif i==66:
        for q in (-1,1):
            with front((q*1.02,-.30,.95)):
                rod((0,0,-.8),(0,0,0),.05,goldp);ring((0,-.06,0),.36,.025,sv,(pi/2,0,0));ring((0,.04,0),.36,.025,sv,(pi/2,0,0));cyl((0,.04,0),.12,.18,bl,(pi/2,0,0));ball((0,-.10,0),.07,rd)
                for k in range(4):a=tau*k/4+.4;ball((C(a)*.17,-.04,S(a)*.17),(.17,.025,.09),M('27C4F2',.25,coat=.7),(0,-a,0))
                for k in range(10):a=tau*k/10;rod((C(a)*.06,-.11,S(a)*.06),(C(a)*.36,-.06,S(a)*.36),.009,sv)
    elif i==67:
        for x,y,z,h in ((-.95,.35,top+1.15,'E8323C'),(.95,.30,top+1.10,'49B6FF'),(-.55,.80,top+1.60,'FFD23A'),(.60,.80,top+1.55,'FF7CB4'),(0,1.0,top+1.80,'58D66A')):
            m=M(h,.12,coat=1)
            with front((x,y,0)):ball((0,0,z),(.28,.28,.34),m);cyl((0,0,z-.36),.05,.05,m);ball((-.09,-.18,z+.13),(.06,.03,.09),white);rod((0,0,z-.38),(-x*.45,-y*.30,.75),.012,cream)
    elif i==68:
        with front((.92,.10,.35)):
            for k in range(11):cyl((0,0,.08+k*.15),.075,.152,rd if k%2 else wh,b=.005)
            rod((0,0,1.70),(-.30,-.10,1.96),.075,rd);ball((0,0,1.70),.078,rd);cyl((-.34,-.115,1.99),.13,.10,goldp,(.2,-.86,0));ball((-.38,-.13,2.02),.10,M('9CF2FF',emit=1.4))
    elif i==69:
        with front((-.80,-.86,.02),-.2):
            o=lathe([(.01,.06),(.24,.06),(.32,.14),(.36,.34),(.40,.36),(.40,.39),(.35,.38),(.30,.18),(.01,.14)],wh,seg=48,smooth=50);o.scale=(1.5,1,1);o=ring((0,0,.375),.385,.025,goldp);o.scale=(1.5,1,1)
            for a in ((-.3,-.2),(.3,-.2),(-.3,.2),(.3,.2)):ball((a[0],a[1],.05),.06,goldp)
            duck((0,0,.24),.2,.62,lambda:(ball((0,-.02,.80),(.235,.23,.13),white),cyl((0,-.04,.76),.25,.05,bl)))
            for k in range(8):a=k*2.4;ball((C(a)*.46,S(a)*.28,.40),.07+.02*(k%3),glass('D8F8FF',.4))
LOW=[((sx-.34*-1*-1)*0+0,0) for sx in ()]
f_=1/math.sqrt(2)
LOW=[(f_*(sx+.36),f_*(sx-.36)) for sx in (-.66,.66)]   # screen right (1,1), towards the viewer (1,-1)
def ruin():
    foot(False);q=random.Random(8)
    for i in range(26):
        a=q.uniform(0,tau);r=q.uniform(.1,.85);s=q.uniform(.12,.30);box((C(a)*r,S(a)*r,.42+q.uniform(0,.35)*(1-r)),(s,s*.8,s*.7),(stone,stone2,A,iron,marble)[i%5],.03,(q.uniform(-1,1),q.uniform(-1,1),q.uniform(0,3)))
    rod((-.3,.2,.5),(.25,.0,1.05),.04,goldp);gear((.2,-.3,.62),.28,iron,(.4,.5,0),.07,12,brass);ball((-.35,-.3,.60),.16,iron)
def camera(px,focus,span,samples,ground):
    for o in list(bpy.data.objects):
        if o.type in('CAMERA','LIGHT'):bpy.data.objects.remove(o)
    stage_(px,focus,span,samples)
    if ground:
        g=obj('ground',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],M('6FA83C'));g.is_shadow_catcher=True
def stage_(px,focus,span,samples):
    s=bpy.context.scene;s.render.engine='CYCLES';cy=s.cycles;cy.samples=samples;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=4;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.04
    s.render.threads_mode='FIXED';s.render.threads=2;s.render.use_persistent_data=True
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.66,.80,1,1);bg.inputs[1].default_value=.80
    s.view_settings.view_transform='Standard';s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=px;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    f=Vector((0,0,focus));d=bpy.data.cameras.new('c');c=link(bpy.data.objects.new('c',d));c.location=f+Vector((5,-5,8.01784));c.rotation_euler=(f-c.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=span;s.camera=c
    for loc,e,ang,col in (((-3,-4,8.5),3.7,.10,(1,.93,.80)),((5,-1,3),.8,.5,(.75,.86,1)),((-1,5,3),1.1,.3,(1,.9,.75))):
        q=bpy.data.lights.new('sun','SUN');q.energy=e;q.angle=ang;q.color=col;o=link(bpy.data.objects.new('sun',q));o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def snap(path):bpy.context.scene.render.filepath=path;bpy.ops.render.render(write_still=True)
if mode=='gun':
    opt=[int(v) for v in sys.argv[4:]];px=opt[0] if opt else 440;smp=opt[1] if len(opt)>1 else 24;dirs=range(16) if len(opt)<3 else [opt[2]]
    with G((0,0,-1.0)):table();globals()[kind]()
    bpy.context.view_layer.update();top=bpy.data.objects.new('top',None);link(top)
    for o in list(bpy.data.objects):
        if o is not top and o.parent is None:o.parent=top
    stage_(px,.55,px/PPU,smp)
    for d in dirs:top.rotation_euler=(0,0,pi/2-d*pi/8);bpy.context.view_layer.update();snap(f'{out}/{arg}_{d:02d}.png')
elif mode=='extra':                                     # forge_towers.py extra STOREYS OUTDIR ids...
    for w in [int(v) for v in sys.argv[4:]]:
        for o in list(bpy.data.objects):bpy.data.objects.remove(o)
        h=COL[0];A=M(h,.34,coat=.6);D2=M('2B4060',.4);GEM=M('B0C4DD',.08);(one if arg==1 else two)(False)
        base=[o for o in bpy.data.objects if o.type in('MESH','CURVE')]
        for o in base:o.is_holdout=True
        for o in base:
            if 'flag' in o.name or w in (54,65,67) and False:o.hide_render=True
        deco(w,arg);stage_(620,.95,620/PPU,32);snap(f'{out}/x{arg}_{w}.png')
else:
    which=sys.argv[4:] or ['%d%d'%(r,c) for r in (0,1) for c in range(6)]+['ruin']
    stages=None
    for w in which:
        for o in list(bpy.data.objects):bpy.data.objects.remove(o)
        h=COL[int(w[1])] if w!='ruin' else COL[0];A=M(h,.34,coat=.6);v=[int(h[i:i+2],16) for i in (0,2,4)];D2=M('%02X%02X%02X'%tuple(int(x*.55) for x in v),.4,coat=.4);GEM=M('%02X%02X%02X'%tuple(int(x+(255-x)*.45) for x in v),.08,coat=1,emit=.55)
        ruin() if w=='ruin' else (one if arg==1 else two)(w[0]=='1')
        stage_(520,.75,520/PPU,32);g=obj('ground',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],M('6FA83C'));g.is_shadow_catcher=True
        snap(f'{out}/base{arg}_{w}.png')
