"""python3 render_household.py OUT popcorn|microwave|dryer|studio|forge [TIER ...]   (needs: pip install bpy pillow numpy)

Popcorn, microwave and hair dryer towers: one 5x4 sheet of 224px cells per level. Cells 0-15 turn clockwise on the map,
16 is the fixed base, 17 the ruin, 18 the assembled portrait. Five sculpts (tiers), three paint steps in each.
Workshops: one 480px picture per tier.
"""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from household_kit import *
import household_kit as K, numpy as np, colorsys
from PIL import Image
OUT,kind=sys.argv[1],sys.argv[2];BASE='--base' in sys.argv;tiers=[int(a) for a in sys.argv[3:] if a!='--base']
CELL=224;PPU=64;FOCUS=1.05;SS=1.5
lit=lambda h,e:M(h,emit=e)

def octo(step=stone2):
    lathe([(.98,0),(1.0,.04),(1.0,.14),(.94,.18)],step,seg=8,rot=(0,0,pi/8))
def spikes(r,z,n,h,mat,tilt=.5,off=0):
    for i in range(n):
        a=tau*(i+off)/n
        with G((r*C(a),r*S(a),z),(0,0,a)):
            with G((0,0,0),(0,tilt,0)):lathe([(.06,0),(.045,.4*h),(.004,h)],mat,seg=14)

def popcorn(t,head):
    main=[red,M('F2701F'),M('D3244F'),M('8B3FD0'),M('2F52C8')][t]
    alt=[white,white,M('FFE9B0'),M('FFD45C'),M('FFC83A')][t]
    if not head:
        octo();stones(.83,.16,.24,16);cyl((0,0,.30),.74,.26,stone2);ring((0,0,.43),.80,.05,gold)
        n=20;r0,r1,h=.62,.86,1.02;v=[];f=[];m=[]
        for j in range(7):
            q=j/6
            for i in range(n*4):
                a=tau*i/(n*4);u=(i%4)/4;r=(r0+(r1-r0)*q)*(1+.035*S(pi*u));v.append((r*C(a),r*S(a),.44+h*q))
        for j in range(6):
            for i in range(n*4):
                k=n*4;f.append((j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i));m.append((i//4)%2)
        o=obj('tub',v,f,[main,alt],25)
        for p,x in zip(o.data.polygons,m):p.material_index=x
        for i in range(n):
            a=tau*(i+.5)/n;ball((.865*C(a),.865*S(a),1.47),(.055,.135,.10),alt if i%2 else main,(0,0,a))
        ring((0,0,.50),.66,.055,gold)
        if t>=1:ring((0,0,1.02),.775,.04,gold)
        if t>=2:spikes(.93,1.30,10,.26,gold,.95)
        if t>=3:
            ring((0,0,.76),.715,.04,gold);spikes(.86,.30,8,.22,steel,1.15,.5)
        if t>=4:
            for i in range(8):
                a=tau*(i+.5)/8;ball((.80*C(a),.80*S(a),1.15),.07,lit('FF9A2A',2.5))
        with G((0,0,.92),(0,0,.80)):
            with G((0,-.80,0),(.24,0,0),1+.06*t):
                cyl((0,0,0),.25,.07,gold,(pi/2,0,0));cyl((0,-.03,0),.20,.05,deepred,(pi/2,0,0));plate(star(.165),.05,M('FFE07A'),(0,-.07,0))
        cyl((0,0,1.34),.80,.12,M('E9B64A'))
        for i in range(170):
            a=R.uniform(0,tau);r=.80*math.sqrt(R.random());z=1.42+.14*(1-(r/.8)**2);pop((r*C(a),r*S(a),z+R.uniform(0,.04)),R.uniform(.09,.125))
        for a in (-.4,-1.3,-2.2):pop((.95*C(a),.95*S(a),.23),.08)
        return
    body=[copper,copper,M('C9553A',.28,.6),M('6E4BC0',.28,.5),M('3F5FB8',.28,.5)][t]
    def gun(sc,loud=True):
        with G((0,0,0),(.86,0,0),sc):
            lathe([(.02,-.42),(.16,-.40),(.28,-.30),(.335,-.14),(.34,.0),(.30,.14),(.255,.30),(.24,.55),(.25,.68),(.33,.84),(.36,.90),(.355,.95),(.31,.95),(.25,.86),(.21,.70),(.20,.5)],body)
            for z,r in ((-.02,.345),(.28,.268),(.56,.25)):cyl((0,0,z),r+.02,.085,gold)
            ring((0,0,.93),.335,.045,gold);ball((0,0,-.44),.09,gold)
            for i in range(10):
                a=tau*i/10;ball((.365*C(a),.365*S(a),-.02),.026,iron)
            for i in range(20):
                a=R.uniform(0,tau);r=.26*math.sqrt(R.random());pop((r*C(a),r*S(a),.89+.10*(1-r/.26)),.095)
    with G((0,.06,1.60)):
        wide=[.40,.40,.52,.52,.56][t]
        for s in (-1,1):
            plate([(-.24,-.25),(.24,-.25),(.15,.28),(0,.36),(-.15,.28)],.09,iron,(s*wide,0,.10),(0,0,pi/2));cyl((s*(wide+.06),0,.28),.12,.08,gold,(0,pi/2,0))
            if t>=3:
                with G((s*(wide+.10),0,.28),(0,s*pi/2,0)):lathe([(.07,0),(.004,.22)],gold,seg=14)
        if t<2:
            with G((0,0,.28)):gun(.94+.06*t)
        else:
            for x in (-.235,.235):
                with G((x,0,.24)):gun(.74)
            if t==4:
                with G((0,.06,.60)):gun(.74)
    def cap():
        cyl((0,-.04,.86),.20,.06,white);lathe([(.185,0),(.20,.10),(.215,.2),(.2,.23)],main,(0,-.03,.88),seg=24)
        for i in range(6):
            a=tau*i/6;box((.197*C(a),-.03+.197*S(a),.99),(.03,.10,.2),alt,.01,(0,0,a))
    with G((.66 if t<2 else .70,.10,1.46)):duck((0,0,0),0,.72,cap,'up')

def microwave(t,head):
    shell=M(['22B3B0','2E86DE','8A4FE0','EE5A2E','3B4C78'][t],.3,coat=.6);dark=M(['0F5E6B','1C4A86','4B2590','8E2A16','202C50'][t],.35,coat=.4)
    if not head:
        box((0,0,.07),(1.92,1.92,.14),stone2,.06)
        for a in range(4):
            with G(rot=(0,0,a*pi/2)):
                for i in range(5):box((-.84+i*.36,-.84,.21),(.35 if i else .25,.24,.20+.02*(i%2)),stone if i%2 else stone2,.05)
        box((0,0,.25),(1.5,1.5,.2),M(['2D4A66','2B4070','3C2E6E','5A2E30','28345A'][t],.5),.04)
        if t>=1:
            for x in (-1,1):
                for y in (-1,1):
                    box((x*.83,y*.83,.33),(.24,.24,.09),gold,.03)
                    if t>=2:ball((x*.83,y*.83,.41),.085,lit('7FE9FF',2) if t<4 else lit('FF9A2A',2.4))
                    if t>=3:
                        with G((x*.83,y*.83,.36)):lathe([(.10,0),(.06,.18),(.004,.36)],gold,seg=14)
        cyl((0,0,.40),.66,.16,iron);ring((0,0,.47),.62,.055,gold);cyl((0,0,.53),.50,.16,steel);return
    glow=lit('FF7A1C',3.2);hot=lit('FFE08A',5);spark=lit('7FE9FF',2.2) if t<4 else lit('FFB84A',2.6)
    with G((0,0,.62),(0,0,0),.96):
        for sx in (-1,1):
            for sy in (-1,1):box((sx*.56,sy*.36,.06),(.22,.22,.18),gold,.05)
        box((0,0,.60),(1.56,1.06,.98),shell,.13);box((0,-.50,.60),(1.46,.10,.88),cream if t<4 else gold,.06)
        box((-.22,-.56,.60),(.96,.08,.78),dark,.07);box((-.22,-.595,.60),(.80,.05,.62),M('7B1E08'),.06)
        with G((-.22,0,.60),(0,0,0),(1+.05*t,1,1+.05*t)):
            cyl((0,-.60,0),.335,.10,gold,(pi/2,0,0));cyl((0,-.64,0),.285,.06,ink,(pi/2,0,0))
            for k,r in enumerate((.245,.175,.105)):ring((0,-.68-.05*k,0),r,.028,glow,(pi/2,0,0))
            with G((0,-.66,0),(pi/2,0,0)):
                lathe([(.27,0),(.23,.05),(.15,.18),(.12,.34),(.135,.40),(.16,.44),(.15,.47),(.09,.46)],steel);ring((0,0,.43),.145,.03,gold);ball((0,0,.47),.095,hot)
                for z in (.12,.22,.31):ring((0,0,z),.205-z*.22,.022,glow)
        for x in (-.60,.16):
            for z in (.30,.90):cyl((x,-.61,z),.04,.05,gold,(pi/2,0,0))
        box((.52,-.56,.60),(.36,.07,.78),M('2B3550'),.05);box((.52,-.60,.87),(.28,.03,.13),lit('3CFFB0',1.6),.02)
        for k,z in enumerate((.64,.40)):
            cyl((.52,-.63,z),.095,.09,[red,gold][k],(pi/2,0,0));box((.52,-.685,z+.03),(.025,.02,.09),white,.005)
        for k in range(3):ball((.43+k*.09,-.61,.265),.027,[red,yellow,teal][k])
        for s in (-1,1):box((-.22+s*.27,-.66,.985),(.40,.14,.10),gold,.035,(0,s*.30,0))
        for q in (-1,1):
            for k in range(5):box((q*.785,.02,.36+k*.11),(.04,.55,.05),dark,.015,(0,q*.35,0))
            for y in (-.38,.40):
                for z in (.22,.98):ball((q*.78,y,z),.03,gold)
            if t>=2:
                for y in (-.22,.22):box((q*.81,y,.60),(.08,.10,.90),gold,.03)
            if t>=3:
                with G((q*.80,0,.80),(0,q*1.1,0)):lathe([(.12,0),(.07,.2),(.004,.42)],gold,seg=16)
        # back of the case, seen whenever it turns away
        box((0,.545,.60),(1.2,.05,.70),dark,.03)
        for k in range(4):box((0,.58,.40+k*.14),(.9,.03,.05),steel,.01)
        coils=[[(0,.12)],[(-.48,.12),(.48,.12)],[(-.48,.12),(.48,.12)],[(-.50,.12),(0,.24),(.50,.12)],[(-.50,-.18),(.50,-.18),(-.50,.34),(.50,.34)]][t]
        for x,y in coils:
            big=1.0 if t<4 else .86
            with G((x,y,1.09),(0,0,0),big):
                cyl((0,0,.04),.17,.10,iron)
                for k in range(5):ring((0,0,.11+k*.075),.115-k*.009,.034,copper)
                cyl((0,0,.27),.06,.42,iron);ball((0,0,.57),.135,spark);ring((0,0,.48),.10,.03,gold)
        if t!=0:
            box((0,.08,1.14),(.46,.5,.07),dark,.03)
            if t in (1,2):lathe([(.0,0),(.20,.02),(.24,.10),(.2,.2),(.1,.25)],gold,(0,.08,1.18),seg=32)
            if t==4:
                for k in range(5):
                    a=tau*k/5
                    with G((.17*C(a),.08+.17*S(a),1.18),(0,0,a)):
                        with G((0,0,0),(0,.35,0)):lathe([(.06,0),(.004,.34)],gold,seg=12)
                ball((0,.08,1.26),.13,red)
        pipe([(.2,.53,.3),(.5,.66,.1),(.7,.55,-.05),(.72,.3,-.20)],.04,ink)
    def cap():
        y=M('FFD24A',.35,coat=.6);lathe([(.235,0),(.24,.05),(.20,.16),(.10,.22),(.01,.235)],y,(0,0,.80),seg=32);box((0,-.24,.85),(.28,.14,.03),y,.015);cyl((0,-.22,.93),.06,.06,lit('BFF6FF',2),(pi/2-.4,0,0))
    with G((-.80,-.38,.31)):duck((0,0,0),-.1,.74,cap,'up')

def dryer(t,head):
    pk=M(['F0569A','FF6F61','A04BE6','17B3A6','E23B3B'][t],.3,coat=.6);mg=M(['B52A78','C23A3A','5E2AA8','0E6E78','8E1B2E'][t],.35,coat=.5)
    if not head:
        octo();stones(.82,.16,.22,14);cyl((0,0,.30),.74,.24,M(['7C2C63','8A3630','47297E','15525E','5E1F2C'][t],.45));ring((0,0,.43),.72,.055,gold)
        for i in range(12):
            a=tau*i/12;ball((.72*C(a),.72*S(a),.44),.05,lit('FFE9A8',1.5))
        if t>=2:spikes(.88,.30,8,.24,gold if t<4 else steel,1.0,.5)
        pipe([(.30,.42,.58),(.72,.40,.50),(.84,.0,.47),(.70,-.42,.46),(.42,-.70,.45),(.20,-.78,.46)],.04,ink)
        with G((.10,-.80,.47),(0,0,-1.45)):box((0,0,.02),(.20,.24,.17),white,.06);[box((x,-.16,.02),(.035,.13,.06),gold,.008) for x in (-.05,.05)]
        cyl((0,0,.49),.50,.14,gold);cyl((0,0,.60),.36,.16,iron);return
    with G((0,0,.62)):
        with G((0,.10,0),(-.14,0,0)):
            lathe([(.22,0),(.235,.1),(.20,.3),(.20,.6),(.25,.80)],mg,sx=.95,sy=1.2)
            for k in range(4):box((0,-.235,.16+k*.10),(.22,.05,.05),ink,.02)
            box((0,-.25,.60),(.17,.09,.17),gold,.04);box((0,-.30,.62),(.09,.05,.08),red,.02)
        with G((0,0,1.08),(pi/2-.10,0,0)):
            lathe([(.30,-.66),(.44,-.60),(.52,-.46),(.555,-.22),(.54,.02),(.46,.26),(.37,.46),(.335,.60)],pk,seg=64)
            ring((0,0,-.18),.56,.045,white if t<4 else gold);ring((0,0,.02),.545,.03,gold);ring((0,0,.50),.36,.05,gold)
            w=1+.05*t
            with G((0,0,0),(0,0,0),(w,w,1)):
                lathe([(.335,.54),(.33,.70),(.37,.88),(.47,1.04),(.49,1.08),(.47,1.12),(.43,1.12),(.34,.98),(.27,.80),(.25,.62),(.02,.60)],M(['FFD6EA','FFE0D0','E6D4FF','CFF5EE','FFDDA0'][t],.2,.25,coat=.8),seg=64,smooth=50)
                ring((0,0,1.09),.46,.045,gold)
                if t>=3:
                    for i in range(8):
                        a=tau*i/8
                        with G((.50*C(a),.50*S(a),1.04),(0,0,a)):
                            with G((0,0,0),(0,.75,0)):lathe([(.05,0),(.004,.20)],gold,seg=12)
            lathe([(.24,.64),(.245,.66),(.02,.665)],lit('FF6A2A',3))
            for r in (.10,.18):ring((0,0,.70),r,.016,lit('FFC36B',4))
            for k in range(3):box((0,0,.80),(.54,.03,.03),gold,.01,(0,0,k*pi/3))
            cyl((0,0,-.66),.40,.08,gold);cyl((0,0,-.70),.33,.04,ink)
            for k in range(7):
                with G((0,0,-.725),(0,0,tau*k/7)):box((.17,0,0),(.28,.10,.02),white,.008,(.5,0,0))
            ball((0,0,-.74),.08,gold)
            for r in (.15,.26,.36):ring((0,0,-.78),r,.014,steel)
            for k in range(4):box((0,0,-.78),(.74,.02,.02),steel,.005,(0,0,k*pi/4))
            if t>=2:
                for s in (-1,1):
                    with G((s*.60,-.22,0)):
                        lathe([(.08,-.46),(.15,-.40),(.17,-.1),(.13,.22),(.10,.30)],mg,seg=32);ring((0,0,-.1),.17,.025,gold);ring((0,0,.28),.10,.03,gold);cyl((0,0,-.46),.11,.04,lit('FF8A2A',3))
        with G((0,0,1.08)):
            big=1 if t<3 else 1.12
            if t>=1:
                plate([(x*big,z*big) for x,z in [(-.02,.44),(.60,.40),(.74,.86),(.48,.82),(.24,.66)]],.10,gold,(0,0,0),(0,0,pi/2),.03);plate([(x*big,z*big) for x,z in [(.08,.5),(.52,.46),(.62,.74),(.46,.72),(.28,.6)]],.13,mg,(0,0,0),(0,0,pi/2),.02)
            if t>=4:
                for y,hh in ((-.16,.18),(.02,.24)):
                    with G((0,y,.50),(-.35,0,0)):lathe([(.09,0),(.05,hh*.6),(.004,hh+.1)],gold,seg=14)
            for s in (-1,1):
                with G((s*.36,-.10,.36),(-.55,0,s*.62),1.12):
                    cyl((0,0,0),.185,.10,gold,(pi/2,0,0));ball((0,-.04,0),(.155,.07,.155),white);ball((-s*.03,-.095,-.02),(.07,.035,.085),ink);ball((0,-.125,.02),.022,white)
                    box((0,-.09,.135),(.40,.15,.095),mg if t<4 else gold,.04,(0,-s*.36,0))
                if t<2:pipe([(s*.50,.42,-.10),(s*.64,.15,-.22),(s*.60,-.25,-.18),(s*.38,-.50,-.10)],.06,gold)
    def hat():
        for k,(x,z) in enumerate(((-.12,.86),(0,.92),(.12,.86))):cyl((x,-.05,z),.065,.20,[pink,teal,pink][k],(pi/2,0,0))
        ring((0,-.04,.80),.205,.03,white)
    with G((.74,.05,.44)):duck((0,0,0),0,.70,hat,'up')

def studio(rank):
    pads(2.05)
    wall=M('EFE0C2',.7,coat=0,var=.08,bump=.2)
    cyl((0,.08,.62),.78,.95,wall,seg=48)
    stones(.79,.15,.20,18,.16)
    for i in range(10):
        a=tau*(i+.25)/10
        box((.79*C(a),.08+.79*S(a),.66),(.10,.11,.96),wood,.025,(0,0,a))
    ring((0,.08,1.08),.83,.06,gold)
    # the roof is one giant army helmet
    hel=M(['356FC4','2F55C9'][rank],.32,coat=.55,var=.07)
    with G((0,.08,1.08),(0,0,0),.885):
        pr=[(1.02,.02),(1.06,.0),(1.07,.05),(1.0,.12),(.945,.20),(.93,.36),(.87,.60),(.74,.84),(.52,1.03),(.26,1.13),(.01,1.15)]
        lathe(pr,hel,seg=72,smooth=60)
        ring((0,0,.045),1.055,.04,gold,seg=72)
        for i in range(14):
            a=tau*(i+.5)/14;ball((.96*C(a),.96*S(a),.20),.038,gold)
        # centre ridge
        pts=[(r*1.0+.02,z) for r,z in pr[4:]]
        for a0 in (0,pi):
            pipe([((r+.015)*C(a0-pi/2),(r+.015)*S(a0-pi/2),z) for r,z in pr[4:]],.055,M('1E4A92',.35,coat=.5))
        # visor + star badge facing the door
        with G((0,0,0),(0,0,.42)):
            with G((0,-.98,.28),(-.12,0,0),.80):
                cyl((0,0,0),.30,.09,gold,(pi/2,0,0));cyl((0,-.035,0),.245,.06,red,(pi/2,0,0));plate(star(.215),.06,M('FFE388',.35,coat=.5),(0,-.085,0))
        # brass goggles pushed up on the crown
        with G((0,0,0),(0,0,.42)):
            lathe([(.885,.50),(.925,.52),(.885,.675),(.82,.69)],M('5A3320',.6,coat=.1),seg=64)
            for s in (-1,1):
                with G((0,0,0),(0,0,s*.34)):
                    with G((0,-.86,.62),(-.42,0,0)):
                        cyl((0,-.03,0),.285,.20,gold,(pi/2,0,0));cyl((0,-.12,0),.235,.06,ink,(pi/2,0,0));ball((0,-.125,0),(.215,.07,.215),M('7FE3FF',.08,coat=1,var=.02));ball((-.07,-.185,.08),(.05,.015,.03),white)
            box((0,-.94,.62),(.18,.14,.10),brass,.03)
        for k in range(8):
            t=tau*k/8+.1
            pipe([((r+.004)*C(t),(r+.004)*S(t),z) for r,z in pr[4:]],.014,M('234F9C',.4))
        # giant crossed fork and spoon
        with G((0,.02,1.10)):
            cyl((0,0,0),.26,.12,gold)
            for s in (-1,1):
                with G((0,0,.02),(0,s*.55,.42)):
                    rod((0,s*.05,-.0),(0,s*.05,.60),.045,steel)
                    if s>0:ball((0,.05,.76),(.15,.06,.20),steel);ball((0,.005,.77),(.11,.04,.155),M('6E8095',.3,.6))
                    else:
                        box((0,-.05,.66),(.26,.06,.12),steel,.03)
                        for x in (-.10,0,.10):box((x,-.05,.82),(.045,.05,.26),steel,.018)
            ball((0,0,.10),.10,gold)
    # arched door with awning
    with G((0,.08,0),(0,0,.30)):
        box((0,-.80,.48),(.60,.22,.82),M('CFC3B0',.75,coat=0,bump=.3),.06);box((0,-.90,.44),(.40,.08,.58),dwood,.05)
        for x in (-.10,.10):box((x,-.935,.43),(.18,.03,.54),M('C7442F'),.03);ball((x*.35,-.965,.42),.025,gold)
        for i in range(6):box((-.35+i*.14,-1.0,.96),(.14,.34,.05),white if i%2 else red,.02,(.35,0,0))
        box((0,-.98,.19),(.60,.30,.08),stone,.03)
    with G((0,.08,0),(0,0,1.15)):window((0,-.80,.70),.24,.32)
    with G((0,.08,0),(0,0,1.75)):window((0,-.80,.70),.24,.32)
    # armour stand: pot helmet, breastplate, shield
    with G((.70,-.74,.15),(0,0,.5),1.0):
        cyl((0,0,.03),.15,.06,wood);cyl((0,0,.22),.035,.4,wood)
        merge([ball((0,0,.42),(.15,.11,.17),steel),ball((0,0,.50),(.19,.10,.08),steel)],steel,.015,4);plate(star(.07),.03,gold,(0,-.115,.44))
        ball((0,0,.64),.085,oak);lathe([(.13,0),(.135,.02),(.125,.12),(.10,.15),(.01,.155)],blue,(0,0,.66),seg=28);ball((0,0,.83),.025,gold)
        for s in (-1,1):rod((s*.10,0,.70),(s*.20,0,.74),.018,gold)
    with G((.86,-.16,.15),(0,0,1.5)):
        # weapon rack
        for x in (-.26,.26):rod((x,.05,0),(x,.05,.52),.03,wood)
        rod((-.30,.05,.40),(.30,.05,.40),.025,wood);rod((-.30,.05,.14),(.30,.05,.14),.025,wood)
        for k,x in enumerate((-.16,0,.16)):
            rod((x,-.04,.0),(x,.02,.56),.018,[steel,oak,steel][k])
            if k!=1:
                box((x,.02,.60),(.12,.03,.05),steel,.01);[box((x+d,.02,.67),(.022,.025,.12),steel,.006) for d in (-.045,0,.045)]
            else:ball((x,.02,.63),(.075,.03,.10),M('39414F',.3,.5))
        cyl((.02,-.10,.20),.15,.04,red,(pi/2-.2,0,0));ring((.02,-.12,.20),.145,.022,gold,(pi/2-.2,0,0));ball((.02,-.13,.20),.045,gold)
    lamp((-.84,-.84,.14),.46)
    # tailoring drums
    with G((-.80,-.30,.15)):cyl((0,0,.15),.13,.30,blue);ring((0,0,.23),.13,.018,gold);ring((0,0,.08),.13,.018,gold);ball((0,0,.31),(.11,.11,.05),M('9BD2FF'))
    duck((.18,-.93+.06,.15),.25,.60,lambda:(lathe([(.27,0),(.265,.04),(.22,.16),(.12,.23),(.01,.24)],olive,(0,-.04,.74),seg=32),plate(star(.06),.03,gold,(0,-.26,.84),(-.3,0,0))),'up')

    if rank:
        # gilded rank: wings, a crest and banners
        with G((0,.08,1.08)):
            with G((0,0,0),(0,0,.42)):
                for s in (-1,1):
                    with G((s*.80,-.30,.42),(0,0,s*.55)):
                        for k in range(4):
                            with G((s*.05*k,0,.0),(0,s*(.55+.28*k),0)):ball((0,0,.30-.03*k),(.075,.04,.30-.035*k),gold)
                        ball((0,-.04,0),.10,red)
                for k in range(5):
                    with G((0,-.46+.23*k,.93+.055*(2-abs(k-2))),(-.5+.25*k,0,0)):ball((0,0,.07),(.05,.10,.14),red)
        for x,y in ((-.86,.80),(.86,.80)):
            rod((x,y,.14),(x,y,1.75),.03,gold);ball((x,y,1.80),.06,gold);plate([(0,0),(.36,-.06),(.28,-.17),(.36,-.30),(0,-.34)],.03,red,(x+.02,y,1.70),(0,0,-.5))

def forge(t):
    pads(2.05)
    tr=M(['D63A2E','C72B4E'][t],.32,coat=.5,var=.07);td=M('A3221F',.4,coat=.3)
    # the workshop is one huge red toolbox on a stone plinth
    for a,w,d in ((0,1.62,1.16),):
        for i in range(8):
            for s in (-1,1):box((-.71+i*.203,.12+s*.60,.23),(.195,.16,.18),stone if i%2 else stone2,.04)
        for i in range(5):
            for s in (-1,1):box((s*.82,-.34+i*.23,.23),(.16,.22,.18),stone2 if i%2 else stone,.04)
    box((0,.12,.62),(1.58,1.16,.80),tr,.07)
    for x in (-.76,.76):
        for y in (-.43,.67):box((x,y,.62),(.14,.14,.84),gold,.04)
    box((0,.12,.30),(1.64,1.22,.08),gold,.025);box((0,.12,1.02),(1.66,1.24,.09),gold,.03)
    # cantilever trays full of tools, stepping up and out
    with G((0,.12,1.06)):
        box((0,-.36,.16),(1.50,.50,.22),tr,.04);box((0,-.36,.255),(1.40,.40,.06),ink,.02);box((0,-.615,.16),(1.2,.03,.10),td,.01)
        box((0,.38,.36),(1.50,.50,.24),tr,.04);box((0,.38,.46),(1.40,.40,.06),ink,.02)
        for x in (-.79,.79):
            for a,b in (((x,-.36,.02),(x,.36,.30)),((x,.42,-.05),(x,-.30,.20)),((x,.50,.0),(x,.44,.40))):
                rod(a,b,.030,steel);ball(a,.045,gold);ball(b,.045,gold)
        for x in (-.45,0,.45):cyl((x,-.63,.16),.045,.05,gold,(pi/2,0,0))
        # tools
        with G((-.50,.40,.46),(0,-.22,.5)):
            rod((0,0,0),(0,0,.55),.05,oak);box((0,0,.62),(.44,.17,.19),iron,.04);box((.24,0,.62),(.06,.20,.22),steel,.02)
        with G((-.12,.48,.46),(0,.12,.6)):
            box((0,0,.28),(.12,.06,.56),steel,.025);q=[(.19*C(t),.19*S(t)) for t in [pi/2+.62+(tau-1.24)*i/18 for i in range(19)]];plate(q+[(.05,.0),(-.05,.0)][::-1],.08,steel,(0,0,.68),(0,0,0),.015)
        with G((.14,.30,.46),(.1,.10,0)):rod((0,0,0),(0,0,.28),.022,steel);lathe([(.05,.24),(.075,.30),(.07,.48),(.045,.52)],yellow,seg=16)
        for k,x in enumerate((-.52,-.30)):gear((x,-.36,.36+.02*k),.15-.03*k,[gold,copper][k],(-.35,0,.2),.06,8)
        cyl((.12,-.36,.34),.10,.24,teal);cyl((.34,-.36,.33),.085,.22,yellow);cyl((.52,-.40,.31),.07,.18,blue)
        for x,z in ((.12,.47),(.34,.45),(.52,.41)):cyl((x,-.36 if x<.5 else -.40,z),.05,.05,ink)

    # crane lifting a finished barrel
    with G((.60,.48,1.50)):
        cyl((0,0,.06),.19,.14,iron);cyl((0,0,.40),.075,.62,gold);cyl((0,0,.70),.11,.10,iron)
        with G((0,0,.74),(0,0,-.10)):
            for y in (-.05,.05):rod((-.20,y,-.02),(.0+.42,y-.0,.18),.030,gold);rod((-.2,y,.12),(.42,y,.20),.020,gold)
            for i in range(5):rod((-.12+i*.12,-.05,.02+i*.035),(-.06+i*.12,.05,.13+i*.02),.013,brass)
            box((-.27,0,.04),(.20,.22,.20),iron,.04);cyl((.44,0,.18),.075,.09,iron,(pi/2,0,0))
            pipe([(.50,0,.18),(.51,0,-.1),(.51,0,-.30)],.013,ink);ball((.51,0,-.32),.045,gold)
            with G((.51,0,-.50),(.25,1.2,.5)):
                lathe([(.02,-.27),(.10,-.25),(.135,-.15),(.12,.0),(.10,.22),(.135,.26),(.135,.31),(.09,.31),(.07,.2)],iron,seg=28)
                for z in (-.12,.05,.27):ring((0,0,z),.125 if z<.2 else .13,.022,gold)
    # forge mouth
    with G((0,.12,0),(0,0,0)):
        box((-.34,-.62,.50),(.66,.20,.68),M('BDB4A8',.75,coat=0,bump=.35),.06)
        box((-.34,-.70,.44),(.46,.10,.50),ink,.06);box((-.34,-.745,.35),(.40,.03,.26),M('FF6A12',emit=2.6),.04)
        for k in range(7):ball((-.50+k*.055,-.765,.25+.03*(k%2)),.05,M('FFC04A',emit=3) if k%2 else M('7A2410'))
        for i in range(7):
            a=pi*i/6;box((-.34+.29*C(a),-.73,.64+.16*S(a)),(.11,.12,.13),stone if i%2 else stone2,.03,(0,pi/2-a,0))
        for i in range(6):box((.17+i*.11,-.62,.93),(.11,.30,.045),gold if i%2 else white,.015,(.4,0,0))
        box((.44,-.48,.52),(.40,.06,.42),dwood,.02);gear((.44,-.53,.54),.19,gold,(0,0,0),.07,10)
    with G((.80,.14,.64),(0,0,pi/2)):
        box((0,-.0,0),(.62,.05,.42),td,.03);gear((-.11,-.05,.02),.185,gold,(0,0,0),.07,10);gear((.155,-.06,-.07),.115,steel,(0,0,.0),.06,8,gold)
    # anvil + tower part on the bench
    with G((-.38,-.82,.15),(0,0,.25)):
        cyl((0,0,.08),.13,.16,wood);box((0,0,.20),(.14,.12,.10),iron,.03);box((0,0,.285),(.36,.15,.09),iron,.03);lathe([(.065,0),(.05,.08),(.01,.17)],iron,(-.17,0,.29),(0,-pi/2,0),seg=20);box((.05,0,.345),(.17,.07,.035),M('FF8A2A',emit=2.4),.01)
    crate((.80,-.60,.15),.27,.15);crate((.83,-.86,.15),.20,.5,blue)
    with G((.80,-.60,.43),(0,0,.4)):gear((0,0,.06),.12,copper,(-pi/2+.25,0,0),.05,8)
    lamp((-.86,-.86,.14),.46)
    duck((.22,-.86,.15),.15,.62,lambda:(ring((0,-.04,.76),.215,.03,dwood),*[(cyl((s*.085,-.24,.84),.06,.05,gold,(pi/2-.3,0,0)),cyl((s*.085,-.262,.847),.043,.03,M('BFF6FF',.1),(pi/2-.3,0,0))) for s in (-1,1)]),'fwd')
    if t:
        for x in (-.76,.76):
            for y in (-.43,.67):
                with G((x,y,1.04)):lathe([(.09,0),(.10,.06),(.05,.14),(.07,.2),(.004,.32)],gold,seg=20)
        for x in (-.50,.0,.50):plate(star(.085),.04,gold,(x,-.50+.0,.80),(0,0,0))
        rod((-.86,.86,.14),(-.86,.86,1.66),.03,gold);ball((-.86,.86,1.71),.06,gold);plate([(0,0),(.40,-.06),(.31,-.18),(.40,-.32),(0,-.36)],.03,blue,(-.84,.86,1.62),(0,0,-.5))

def stage(px,span,focus,samples):
    s=bpy.context.scene;s.render.engine='CYCLES';cy=s.cycles;cy.samples=samples;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=3;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.05
    s.render.threads_mode='FIXED';s.render.threads=2;s.render.use_persistent_data=True
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.66,.80,1,1);bg.inputs[1].default_value=.82
    s.view_settings.view_transform='Standard';s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=px;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    f=Vector((0,0,focus));d=bpy.data.cameras.new('c');c=link(bpy.data.objects.new('c',d));c.location=f+Vector((5,-5,8.01784));c.rotation_euler=(f-c.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=span;s.camera=c
    for loc,e,ang,col in (((-3,-4,8.5),3.7,.10,(1,.93,.80)),((5,-1,3),.8,.5,(.75,.86,1)),((-1,5,3),1.1,.3,(1,.9,.75))):
        q=bpy.data.lights.new('sun','SUN');q.energy=e;q.angle=ang;q.color=col;o=link(bpy.data.objects.new('sun',q));o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def shot(size):
    p=f'/tmp/hh_{kind}_{os.getpid()}.png';bpy.context.scene.render.filepath=p;bpy.ops.render.render(write_still=True)
    return Image.open(p).convert('RGBA').resize((size,size),Image.LANCZOS)
def repaint(im,hexes,step):
    """colour moves a little at each level before the shape changes"""
    if not step:return im
    a=np.asarray(im).astype('f4')/255;rgb=a[...,:3];mx=rgb.max(2);mn=rgb.min(2);d=np.maximum(mx-mn,1e-5);r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6;s=d/np.maximum(mx,1e-5);w=np.zeros_like(h)
    for x in hexes:
        hh=colorsys.rgb_to_hsv(*[int(x[i:i+2],16)/255 for i in (0,2,4)])[0];dist=np.abs((h-hh+.5)%1-.5);w=np.maximum(w,np.clip((.055-dist)/.02,0,1))
    w*=np.clip((s-.30)/.2,0,1);h=(h-w*.045*step)%1;s=np.clip(s*(1+.06*step*w),0,1);v=np.clip(mx*(1+.03*step*w),0,1)
    i=np.floor(h*6);f=h*6-i;p=v*(1-s);q=v*(1-f*s);t=v*(1-(1-f)*s);i=i.astype(int)%6
    out=np.stack([np.choose(i,[v,q,p,p,t,v]),np.choose(i,[t,v,v,q,p,p]),np.choose(i,[p,p,t,v,v,q])],2);a[...,:3]=out;return Image.fromarray((a*255+.5).clip(0,255).astype('u1'),'RGBA')
MAIN={'popcorn':['D8332B','F2701F','D3244F','8B3FD0','2F52C8'],'microwave':['22B3B0','2E86DE','8A4FE0','EE5A2E','3B4C78'],'dryer':['F0569A','FF6F61','A04BE6','17B3A6','E23B3B']}
REST={'popcorn':5,'microwave':3,'dryer':4}
def wipe():
    for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
def tower(t):
    import time;T=time.time();fn=globals().get('tower_'+kind) or globals()[kind];sc=bpy.context.scene;wipe();K.R.seed(4)
    stage(round(CELL*SS),CELL/PPU,FOCUS,20);keep=set(sc.objects)
    fn(t,0);base=set(sc.objects)-keep;before=set(sc.objects);fn(t,1);head=set(sc.objects)-before
    pivot=link(bpy.data.objects.new('turn',None))
    for o in head:
        if o.parent is None:o.parent=pivot
    def turn(d):pivot.rotation_euler.z=pi/2-d*tau/16
    turn(REST[kind])
    # a third of the contact shadow: the same base serves every direction of the head
    for o in head:o.visible_camera=False
    dark=shot(CELL)
    for o in head:o.visible_camera=True;o.hide_render=True
    basep=Image.blend(shot(CELL),dark,.34)
    for o in head:o.hide_render=False
    if BASE: # refresh cells 16 and 18 of finished sheets
        for step in range(3):
            f=f'{OUT}/{kind}_{t*3+step+1:02}.webp';sheet=Image.open(f).convert('RGBA');q=repaint(basep,[MAIN[kind][t]],step);n=REST[kind]
            face=sheet.crop((n%5*CELL,n//5*CELL,n%5*CELL+CELL,n//5*CELL+CELL));sheet.paste(q,(CELL,3*CELL));sheet.paste(Image.alpha_composite(q,face),(3*CELL,3*CELL));sheet.save(f,quality=93,method=6)
        print(kind,'base',t,flush=True);return
    for o in base:o.is_holdout=True
    cells=[]
    for d in range(16):turn(d);cells.append(shot(CELL))
    for o in base:o.is_holdout=False
    # the ruin: the head lies toppled on a squashed base
    turn(3);pivot.rotation_euler.x=.5;pivot.rotation_euler.y=.35;pivot.location=(-.15,.25,-.50);pivot.scale=(.82,.82,.60)
    sq=link(bpy.data.objects.new('squash',None));bpy.context.view_layer.update()
    for o in base:
        if o.parent is None:o.parent=sq
    sq.scale=(1,1,.42)
    for i in range(9):
        a=tau*i/9+.3;r=K.R.uniform(.65,.92);box((r*C(a),r*S(a),.16),(.26,.16,.12),[stone,wood,iron][i%3],.03,(K.R.uniform(-.5,.5),K.R.uniform(-.4,.4),a))
    soil=obj('soil',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],stone);soil.is_holdout=True
    ruin=shot(CELL);a=np.asarray(ruin).astype('f4');a[...,:3]=a[...,:3]*.62+a[...,:3].mean(2,keepdims=True)*.12;ruin=Image.fromarray(a.clip(0,255).astype('u1'),'RGBA')
    for step in range(3):
        sheet=Image.new('RGBA',(CELL*5,CELL*4));put=lambda im,n:sheet.paste(im,(n%5*CELL,n//5*CELL))
        for d in range(16):put(cells[d],d)
        put(basep,16);put(ruin,17);put(Image.alpha_composite(basep,cells[REST[kind]]),18)
        repaint(sheet,[MAIN[kind][t]],step).save(f'{OUT}/{kind}_{t*3+step+1:02}.webp',quality=90,method=6)
    print(kind,'tier',t,round(time.time()-T),'s',flush=True)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    if kind in MAIN:
        for t in tiers or range(5):tower(t)
    else:
        for t in tiers or range(2):
            wipe();K.R.seed(4);stage(720,480/133,.796,48);globals()[kind](t);shot(480).save(f'{OUT}/nd_{kind}_{t+2}.webp',quality=92,method=6)
