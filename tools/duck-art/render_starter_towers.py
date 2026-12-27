"""python3 render_starter_towers.py OUT sling|box|carrot [TIER ...] [--look]
The three starter towers, sculpted again. Same sheet as the household towers: 5x4 cells of 224px, 16 headings, base, ruin, portrait.
--look writes one large picture of each tier instead of the sheets."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
LOOK='--look' in sys.argv;sys.argv=[a for a in sys.argv if a!='--look']
KIND=sys.argv[2]
import render_household as H
from render_household import *
import household_kit as K
OAK=M('D9964F',.55,coat=.1,var=.14,bump=.25,scale=10);PALE=M('F0C27C',.6,coat=.1,var=.10,bump=.2,scale=10);BARK=M('A8683A',.6,coat=.05,var=.16,bump=.3,scale=10)
CARD=M('E3B06C',.72,coat=0,var=.07);CARD2=M('CF9550',.72,coat=0,var=.08);TAPE=M('F7E6B8',.35,coat=.4,var=.03);ROPE=M('E6CB8C',.7,coat=0,var=.12,bump=.3,scale=26)
LEAF=M('5FBE3A',.45,var=.12);LEAF2=M('3F9C35',.45,var=.12);GRASS=M('8CCB4F',.7,coat=0,var=.10)
def turf(edge,r=.98):
    """round lawn on a cut-stone kerb"""
    lathe([(r*.96,0),(r,.03),(r,.11),(r*.95,.15)],edge,seg=40);cyl((0,0,.15),r*.88,.06,GRASS,b=.03)
    for i in range(14):
        a=tau*(i+.3)/14;box((r*.93*C(a),r*.93*S(a),.10),(.17,.36,.16),[stone,pad,stone2][i%3],.05,(0,0,a))
def tuft(a,r,s=1):
    for k in (-1,0,1):
        with G((r*C(a+k*.05),r*S(a+k*.05),.16),(k*.25,k*.2,a)):lathe([(.025*s,0),(.02*s,.06*s),(.002,.15*s)],LEAF if k else LEAF2,seg=8)
def daisy(a,r):
    with G((r*C(a),r*S(a),.21)):
        for k in range(5):ball((.035*C(tau*k/5),.035*S(tau*k/5),0),(.026,.026,.012),white,seg=12)
        ball((0,0,.01),.02,yellow,seg=12)
def wrap(p,r,mat,n=3,rot=(0,0,0),step=.045):
    with G(p,rot):
        for k in range(n):ring((0,0,(k-(n-1)/2)*step),r,.024,mat,seg=28,k=8)

# ---- giant slingshot --------------------------------------------------------------------------------------------
# tip half-width, tip height, per tier; the game stretches the rubber between them
TIPS=[(.50,1.62),(.54,1.70),(.58,1.80),(.62,1.88),(.66,1.98)]
def sling(t,head):
    paint=[OAK,OAK,M('E2483A',.35,coat=.5,var=.05),M('8B55DA',.33,coat=.5,var=.05),M('2F6FE0',.33,coat=.6,var=.05)][t]
    trim=[ROPE,brass,gold,gold,gold][t]
    if not head:
        turf(pad)
        for a,r in ((.5,.80),(2.2,.82),(3.6,.80),(5.2,.80)):tuft(a,r)
        daisy(1.1,.82);daisy(4.4,.80);daisy(5.6,.84)
        if t>=1:
            for a in (.785,2.356,3.927,5.498):ball((.80*C(a),.80*S(a),.22),.085,gold if t>=2 else stone)
        cyl((0,0,.24),.66,.16,[BARK,BARK,cream,cream,cream][t],b=.04);ring((0,0,.31),.64,.04,trim)
        for i in range(12):
            a=tau*i/12;box((.655*C(a),.655*S(a),.235),(.04,.20,.13),[PALE,OAK,paint,paint,paint][t] if i%2 else [BARK,BARK,gold,gold,gold][t],.015,(0,0,a))
        cyl((0,0,.35),.54,.07,[PALE,PALE,OAK,OAK,OAK][t])
        if t>=3:spikes(.90,.20,8,.26,gold,.85,.5)
        # a little heap of round stones ready to shoot
        for x,y,z in ((.0,0,0),(.13,.03,0),(.05,.12,0),(.06,.05,.10)):ball((.60+x,-.62+y,.23+z),.075,stone if t<4 else lit('FF9A3A',1.2))
        return
    w,h=TIPS[t];r=.088+.011*t
    with G((0,0,.38)):
        box((0,.06,.05),(.74,1.02,.10),[PALE,PALE,cream,cream,cream][t],.04);box((0,.06,.105),(.62,.90,.03),OAK,.01)
        for s in (-1,1):box((s*.38,.06,.10),(.07,1.06,.13),paint,.03)
    # one forked trunk, welded into a single smooth piece
    F=(0,-.26,0);top=h
    limbs=[rod((0,-.26,.42),(0,-.26,.98),r*1.28,paint,r2=r*1.2),ball((0,-.26,1.0),r*1.45,paint)]
    for s in (-1,1):
        pts=[(0,-.26,.96),(s*w*.52,-.26,1.12),(s*w*.94,-.26,1.36),(s*w,-.26,top)]
        limbs+=[pipe(pts,r,paint)]
    merge(limbs,paint,.022,6)
    for s in (-1,1):
        ball((s*w,-.26,top+.01),(r*1.28,r*1.28,r*1.0),trim if t else BARK)
        wrap((s*w,-.26,top-.14),r*1.02,[ROPE,ROPE,cream,cream,cream][t],3 if t<2 else 2)
        if t>=2:
            with G((s*w,-.26,top+.05)):lathe([(.07,0),(.075,.04),(.045,.12),(.004,.24+.05*(t-2))],gold,seg=20)
        if t>=3: # second, shorter prong outside
            with G((s*w*.86,-.26,1.24),(0,s*1.0,0)):lathe([(.085,0),(.07,.10),(.045,.22),(.004,.36)],gold if t==3 else paint,seg=20)
        if t>=4: # golden wings
            for k in range(3):
                with G((s*(w+.05),-.24,1.50-k*.11),(0,-s*(.55-.35*k),0)):ball((s*(.17-.02*k),0,0),(.20-.03*k,.035,.055),gold)
    wrap((0,-.26,.74),r*1.32,[ROPE,ROPE,gold,gold,gold][t],4 if t<2 else 2)
    if t>=1:
        with G((0,-.26-r*1.45,1.02)):plate(star(.13+.012*t),.05,gold,(0,0,0));ball((0,-.03,0),.035,M('FFF3B0'))
    for s in (-1,1):rod((s*.24,.18,.48),(0,-.24,.80),.045,BARK if t<2 else paint)
    def hat():
        if t==0:
            merge([ball((0,-.03,.82),(.235,.22,.13),OAK)],OAK,.02,3);ring((0,-.03,.79),.225,.03,ROPE)
        elif t<3:
            cyl((0,-.04,.80),.225,.05,paint);lathe([(.21,0),(.21,.07),(.15,.17),(.01,.21)],paint,(0,-.03,.80),seg=28);ball((0,-.24,.86),.045,gold)
        else:
            lathe([(.235,0),(.24,.06),(.20,.16),(.10,.23),(.01,.24)],paint,(0,-.03,.77),seg=28);ring((0,-.03,.79),.235,.028,gold)
            for s in (-1,1):
                with G((s*.21,-.03,.90),(0,s*.7,0)):lathe([(.05,0),(.035,.09),(.003,.20)],cream,seg=14)
            plate(star(.075),.03,gold,(0,-.255,.88))
    with G((0,.40,.47)):duck((0,0,0),0,.86,hat,'fwd')

# ---- cardboard lookout ------------------------------------------------------------------------------------------
HIGH=[.98,1.10,1.22,1.30,1.38];BARREL=[.62,.70,.76,.82,.88]
def carton(z,s,h,rot,mat=CARD,band=TAPE,face=None):
    with G((0,0,z),(0,0,rot)):
        box((0,0,h/2),(s,s,h),mat,.03);box((0,0,h/2),(s*.16,s+.012,h+.012),band,.006)
        for a in range(4):
            with G(rot=(0,0,a*pi/2)):
                for x in (-1,1):box((x*(s/2-.03),-s/2-.002,h/2),(.05,.02,h*.96),CARD2,.006)
                if a==0 and face:face(s,h)
                elif a in (1,3): # arrows and a corrugated edge
                    for x in (-.22,.22):plate([(-.055,0),(-.02,0),(-.02,-.10),(.02,-.10),(.02,0),(.055,0),(0,.08)],.012,CARD2,(x*s,-s/2-.006,h*.52),bevel=.002)
def ducky(s,h):
    k=h*.30
    with G((0,-s/2-.012,h*.5)):
        cyl((0,0,0),k*1.25,.02,cream,(pi/2,0,0));ball((0,-.01,-.01),(k*.8,.02,k*.7),yellow);ball((0,-.012,k*.45),(k*.5,.02,k*.48),yellow);ball((k*.05,-.03,k*.35),(k*.28,.02,k*.12),beak)
        for x in (-1,1):ball((x*k*.2,-.03,k*.6),(.018,.01,.024),ink)
def box_(t,head):
    paint=[M('3FA7E0',.4,coat=.3),M('2FB79A',.4,coat=.3),M('F08A2E',.4,coat=.3),M('E2476F',.38,coat=.4),M('3E63D8',.35,coat=.5)][t]
    top=HIGH[t]
    if not head:
        turf(pad)
        for a,r in ((.4,.82),(1.9,.82),(3.4,.82),(4.6,.84)):tuft(a,r)
        daisy(2.6,.82);daisy(5.3,.84)
        low=.52+.03*t
        carton(.17,1.18,low,.10,CARD,TAPE if t<2 else paint,ducky)
        carton(.17+low,.98,top-.17-low,-.12,M('EBC083',.72,coat=0,var=.06),paint)
        crate((.72,-.62,.17),.25,.3) if t else carton_small((.72,-.60,.17))
        if t>=1:
            for x in (-1,1):
                for y in (-1,1):rod((x*.60,y*.60,.16),(x*.53,y*.53,top+.02),.045,OAK if t<4 else gold)
        if t>=2:
            for z in (.62,top-.14):
                for a in range(4):
                    with G(rot=(0,0,a*pi/2)):box((0,-.575,z),(1.16,.05,.08),paint,.015)
        cyl((0,0,top+.03),.60,.07,OAK);ring((0,0,top+.07),.57,.035,gold if t>=3 else BARK)
        # a paper parapet, taller and pointed later on
        n=10
        for i in range(n):
            a=tau*(i+.5)/n;hh=.17+.02*t
            box((.565*C(a),.565*S(a),top+.06+hh/2),(.06,.25,hh),paint if i%2 else cream,.02,(0,0,a))
            if t>=3 and i%2==0:
                with G((.565*C(a),.565*S(a),top+.06+hh)):lathe([(.05,0),(.004,.16)],gold,seg=12)
        # ladder
        with G((.0,-.70,.17),(-.10,0,.0)):
            for x in (-.11,.11):rod((x+.33,0,0),(x+.33,0,top-.02),.022,BARK)
            for k in range(6):rod((.22,0,.10+k*.155),(.44,0,.10+k*.155),.017,PALE)
        return
    z=top+.10;L=BARREL[t]
    # a long spyglass gun on a swivel
    with G((0,-.10,z+.50),(pi/2-.05,0,0)):
        body=[CARD,CARD,OAK,paint,paint][t]
        lathe([(.075,-.42),(.085,-.40),(.085,L*.35),(.10,L*.36),(.10,L*.72),(.118,L*.73),(.118,L),(.135,L+.01),(.135,L+.07),(.10,L+.07),(.09,L-.06)],body,seg=32,smooth=50)
        for q,rr in ((-.30,.092),(L*.36,.108),(L*.73,.126),(L+.04,.142)):cyl((0,0,q),rr,.045,gold if t else TAPE)
        cyl((0,0,L+.078),.108,.02,M('8FE8FF',.08,coat=1,emit=.55));ball((0,0,-.45),.06,gold)
        if t>=2:
            with G((0,.17,0)):lathe([(.04,-.16),(.05,-.15),(.05,.10),(.065,.12),(.065,.20),(.05,.20)],gold,seg=20)
        if t>=4:
            for s in (-1,1):
                with G((s*.14,-.02,.02)):lathe([(.05,-.2),(.055,L*.5),(.07,L*.52),(.07,L*.62),(.05,L*.62)],gold,seg=20)
    rod((0,-.16,z-.02),(0,-.16,z+.42),.05,BARK if t<2 else gold);cyl((0,-.16,z+.02),.12,.05,gold)
    def hat():
        if t<2:
            lathe([(.30,0),(.31,.02),(.22,.05),(.19,.06),(.17,.17),(.10,.20),(.01,.20)],[M('F2D08A',.7,coat=0),paint][t],(0,-.03,.79),seg=32);ring((0,-.03,.85),.195,.022,paint if t==0 else gold)
        else:
            cyl((0,-.05,.80),.225,.05,gold);lathe([(.215,0),(.225,.09),(.20,.17),(.01,.20)],paint,(0,-.03,.81),seg=28);box((0,-.25,.80),(.26,.14,.025),ink if t<3 else gold,.01,(.2,0,0));plate(star(.07),.03,gold,(0,-.265,.90))
            if t>=3:
                for k in range(3):ball((.10,.10+.05*k,1.03+.05*k),(.035,.07,.06),white if k%2 else M('FF6B5E'),(.7,0,0))
    with G((0,.24,z)):duck((0,0,0),0,.84,hat,'fwd')
def carton_small(p):
    with G(p,(0,0,.3)):
        box((0,0,.10),(.24,.24,.20),CARD,.012);box((0,0,.10),(.05,.246,.206),TAPE,.004)

# ---- bouncing carrots -------------------------------------------------------------------------------------------
def carrot(t,head):
    paint=[M('F0C27C',.55),M('58B7E8',.38,coat=.4),M('F2C230',.38,coat=.4),M('E2476F',.38,coat=.5),M('7A52D6',.36,coat=.5)][t]
    root=[M('F68B2A',.4,coat=.35,var=.06),M('F68B2A',.4,coat=.35,var=.06),M('F5751F',.36,coat=.5,var=.05),M('F2601D',.34,coat=.5,var=.05),M('EE4B22',.32,coat=.6,var=.05)][t];crease=M('CF5A14',.5,var=.05)
    if not head:
        # a raised vegetable bed
        box((0,0,.07),(1.86,1.86,.14),pad,.06);box((0,0,.20),(1.62,1.62,.20),M('8A5533',.9,coat=0,var=.18,bump=.6,scale=14),.05)
        for a in range(4):
            with G(rot=(0,0,a*pi/2)):
                for z in (.17,.29):box((0,-.80,z),(1.66,.10,.105),OAK if z<.2 else PALE,.03)
                box((-.80,-.80,.27),(.17,.17,.34),paint if t else BARK,.04);ball((-.80,-.80,.47),.085,gold if t>=2 else (paint if t else BARK))
        for x,y in ((-.56,-.58),(-.58,.05),(-.52,.56),(.10,.60),(.58,.50),(.60,-.10)):
            ball((x,y,.31),(.09,.09,.045),root)
            for k in range(5):
                a=tau*k/5
                with G((x,y,.33),(.55*C(a),.55*S(a),0)):ball((0,0,.09),(.022,.03,.10),LEAF if k%2 else LEAF2,seg=12)
        cyl((0,0,.37),.50,.18,[BARK,cream,cream,cream,cream][t],b=.04);ring((0,0,.45),.47,.045,brass if t<2 else gold);cyl((0,0,.48),.36,.06,OAK)
        if t>=3:spikes(.70,.30,8,.24,gold,.8,.5)
        with G((.55,-.60,.30),(0,0,.4)):
            box((0,0,.08),(.30,.24,.16),OAK,.02);box((0,0,.17),(.26,.20,.02),BARK)
            for x in (-.08,0,.08):
                with G((x,0,.19),(1.2,0,x*3)):lathe([(.035,-.08),(.045,-.06),(.03,.04),(.004,.12)],root,seg=14)
        return
    sc=.94+.035*t
    with G((0,0,.50)):
        cyl((0,0,.05),.33,.08,paint if t else OAK);ring((0,0,.09),.31,.03,gold)
        for s in (-1,1):
            plate([(-.27,0),(.27,0),(.15,.42),(0,.52),(-.15,.42)],.10,paint if t else PALE,(s*.37,0,.05),(0,0,pi/2));cyl((s*.43,0,.42),.115,.07,gold,(0,pi/2,0));plate(star(.06),.03,cream,(s*.475,0,.42),(0,0,s*pi/2),bevel=.004)
    def gun(sc):
        with G((0,0,0),(pi/2-.30,0,0),sc):
            # hollow carrot: the broad end is the muzzle
            lathe([(.01,-.74),(.05,-.70),(.12,-.52),(.20,-.26),(.27,.02),(.315,.32),(.335,.55),(.345,.62),(.325,.66),(.25,.66),(.22,.58),(.20,.30)],root,seg=44,smooth=60);cyl((0,0,.42),.212,.02,M('3A1A10',.8,coat=0))
            for z,r in ((-.40,.158),(-.12,.236),(.20,.298)):
                with G((0,0,z)):
                    for a0,a1 in ((.3,1.9),(2.5,3.6),(4.3,5.7)):pipe([(r*C(a0+(a1-a0)*k/4),r*S(a0+(a1-a0)*k/4),.012*S(k*2)) for k in range(5)],.012,crease,4)
            cyl((0,0,.06),.303,.07,paint if t else brass);lathe([(.33,.46),(.358,.47),(.36,.53),(.34,.54)],paint if t else brass,seg=44)
            ring((0,0,.64),.318,.038,gold if t else brass)
            for a in range(8):ball(((.302+.012)*C(tau*a/8),(.302+.012)*S(tau*a/8),.06),.022,gold)
            for k in range(9): # leafy top at the breech
                a=tau*k/9;q=.35+.30*(k%3)
                with G((0,0,-.68),(q*C(a),q*S(a),0)):pipe([(0,0,0),(.02,0,-.16),(.05,0,-.36-.05*(k%2))],.018,LEAF2,5);[ball((.02+.012*j,((-1)**j)*.03,-.14-.07*j),(.045,.035,.06),LEAF if (j+k)%2 else LEAF2,seg=12) for j in range(4)]
    with G((0,0,.94)):
        if t<3:gun(sc)
        else:
            for x in (-.235,.235):
                with G((x,0,-.02)):gun(.74)
            if t==4:
                with G((0,.05,.36)):gun(.74)
FN={'sling':sling,'box':box_,'carrot':carrot};H.kind=KIND;H.__dict__['tower_'+KIND]=FN[KIND]
if KIND!='box':setattr(H,KIND,FN[KIND])
H.MAIN[KIND]={'sling':['D9964F','D9964F','E2483A','8B55DA','2F6FE0'],'box':['3FA7E0','2FB79A','F08A2E','E2476F','3E63D8'],'carrot':['F68B2A','58B7E8','F2C230','E2476F','7A52D6']}[KIND];H.REST[KIND]=2 if KIND!='carrot' else 3
def spots(t):
    """where the game attaches things, in sheet pixels"""
    def px(p,d):
        a=pi/2-d*tau/16;x=p[0]*C(a)-p[1]*S(a);y=p[0]*S(a)+p[1]*C(a);q=math.sqrt(.5);return [round(112+64*(x+y)*q,2),round(156.4+48*(x-y)*q-64*.6614*p[2],2)]
    if KIND=='sling':
        w,h=TIPS[t];return [{'tips':[px((-w,-.26,h-.02),d),px((w,-.26,h-.02),d)],'R':px((0,-.24,h-.62-.03*t),d),'P':px((0,.14,h-.80-.05*t),d)} for d in range(16)]
    if KIND=='box':
        z=HIGH[t]+.60;return [px((0,-.10-BARREL[t]-.06,z+.04),d) for d in range(16)]
if __name__=="__main__":
    import json;os.makedirs(OUT,exist_ok=True)
    if LOOK:
        for t in tiers or range(5):
            wipe();K.R.seed(4);stage(520,CELL/PPU*.92,1.05,24);FN[KIND](t,0);b=set(bpy.context.scene.objects);FN[KIND](t,1);e=link(bpy.data.objects.new('turn',None))
            for o in set(bpy.context.scene.objects)-b-{e}:
                if o.parent is None:o.parent=e
            e.rotation_euler.z=pi/2-H.REST[KIND]*tau/16;bpy.context.scene.render.filepath=f'{OUT}/look_{KIND}_{t}.png';bpy.ops.render.render(write_still=True)
    else:
        for t in tiers or range(5):tower(t)
        if KIND!='carrot':json.dump([spots(t) for t in range(5)],open(f'{OUT}/{KIND}.json','w'))
