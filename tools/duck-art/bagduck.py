import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from household_kit import *
pose,size,samples,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
Y=M('FFC91F',.42,coat=.25,var=.04);Y2=M('FFE06A',.5,var=.04);OR=M('FB7D18',.33,coat=.4,var=.04);ORD=M('D9560F',.4,var=.04);MOUTH=M('8E1F2A',.5);TNG=M('F2727A',.4)
POT=M('D3DDE8',.22,.40,coat=.8,var=.03);POTD=M('9FACBC',.25,.45);WOK=M('343A48',.28,.35,coat=.7,var=.05);WOODH=M('8A4B25',.5,coat=.3);STRAP=M('7A4322',.6);BROW=M('5A2F16',.55);BLUE=M('2D8BE8',.25,coat=.8)
def bag(p,sc=1,yaw=0,lean=0):
    """a market carrier bag blown up like a pillow: sealed edge with two corner ears, gathered mouth, knotted handles"""
    with G(p,(lean,0,yaw),sc):
        n=240;m=90;v=[];f=[];mi=[];rnd=random.Random(5);ph=[rnd.uniform(0,tau) for _ in range(14)]
        ease=lambda x:x*x*(3-2*x)
        for j in range(m+1):
            q=j/m;mouth=ease(min(1,q/.34));seal=ease(max(0,(q-.60)/.40))
            hx=.07+.56*mouth*(1+.13*S(pi*min(1,q*1.1)))+.05*seal;hy=.065+.54*mouth*(1-seal)*(1+.06*S(pi*q))+.0*seal+.012*seal
            for i in range(n):
                a=tau*i/n;e=2.25;c,si=C(a),S(a);x=hx*abs(c)**(2/e)*(1 if c>=0 else -1);y=hy*abs(si)**(2/e)*(1 if si>=0 else -1)
                u=x/max(hx,1e-4);z=1.30*q
                # the sealed edge dips in the middle, so the corners stand up like ears
                z+=seal*(.17*abs(u)**2.2-.055+.018*S(9*u+ph[0]))
                pull=1-mouth;fold=.10*pull*S(0+11*a+ph[1])+.05*pull*S(19*a+ph[2])
                tense=.036*S(6*u+5*q+ph[3])+.032*S(-9*u+9*q+ph[4])+.024*S(14*u+6*q+ph[5])+.017*S(21*u-17*q+ph[6])+.05*seal*S(17*u+ph[7])
                k=1+fold;side=1 if si>=0 else -1
                v.append((x*k,y*k+side*tense*mouth*(1-seal*.75)*abs(si)**.5,z))
        for j in range(m):
            for i in range(n):
                f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i));q=(j+.5)/m
                hx=.07+.60*ease(min(1,q/.34));u=C(tau*(i+.5)/n);u=abs(u)**.8*(1 if u>=0 else -1)
                mi.append(1 if math.floor((u*1.0+1)*4.5)%2 else 0)
                if q>.955:mi[-1]=1
        f.append(tuple(range(m*n,(m+1)*n)));mi.append(1)
        def film(h):
            mt=M(h,.20,coat=.9,var=.05);b=mt.node_tree.nodes.get('Principled BSDF');b.inputs['Transmission Weight'].default_value=.12;b.inputs['IOR'].default_value=1.08;return mt
        o=obj('bag',v,f,[film('FFFDF8'),film('EA3440')],180)
        for pp,x in zip(o.data.polygons,mi):pp.material_index=x
        with G((0,-.715,.66),(-.04,0,0),1.12):
            cyl((0,0,0),.215,.05,M('FFD23A',.35,coat=.5),(pi/2,0,0));cyl((0,-.02,0),.18,.04,M('FFFDF2',.4),(pi/2,0,0))
            ball((-.015,-.045,-.03),(.10,.02,.07),Y);ball((.055,-.05,.05),(.058,.02,.058),Y);ball((.12,-.052,.04),(.042,.016,.02),OR);ball((.068,-.07,.065),.011,ink)
        wh=M('FFFDF8',.28,coat=.6);rd=M('EA3440',.28,coat=.6)
        ring((0,0,-.01),.085,.034,wh);ring((0,0,-.055),.075,.030,rd)
        # floppy handles tied in a bow: they stick out past the bag so they read from above
        for s in (-1,1):
            for w,mm in ((0,wh if s<0 else rd),(.022,wh if s<0 else rd)):
                pipe([(s*.04,-.03,-.05),(s*.25,-.22,.05+w),(s*.50,-.36,-.03+w),(s*.50,-.34,-.22-w),(s*.26,-.20,-.22-w),(s*.04,-.03,-.10)],.040,mm)
        ball((0,-.03,-.085),(.095,.09,.07),wh)
def foot(p,rot,sc=1):
    with G(p,rot,sc):
        toes=[rod((0,0,0),(x,-.20,-.03),.028,OR,r2=.030) for x in (-.10,0,.10)]
        merge([ball((0,-.10,-.02),(.095,.11,.020),OR),ball((0,0,0),(.045,.05,.04),OR)]+[ball((x,-.195,-.028),(.036,.045,.026),OR) for x in (-.10,0,.10)]+toes,OR,.011,4)
def wing(side,up,fwd,grip=None):
    """shoulder at the origin; three finger feathers"""
    with G((side*.27,.0,.40),(fwd,0,0)):
        with G((0,0,0),(0,-side*up,0)):
            b=[ball((side*.16,0,0),(.19,.065,.095),Y)]
            for k,a in enumerate((-.42,0,.42)):b.append(ball((side*(.36-.03*abs(k-1)),0,.07*(k-1)*1.1),(.115,.042,.045),Y,(0,-side*a*.8,0)))
            merge(b,Y,.015,5)
            if grip:
                with G((side*.40,-.06,0)):grip()
def crackers(lit_=True):
    r=M('E22B2B',.35,coat=.4)
    for k,(x,y) in enumerate(((-.055,0),(.055,0),(0,.09),(0,-.09))):
        cyl((x,y,0),.055,.30,r);cyl((x,y,.135),.058,.04,gold);cyl((x,y,-.135),.058,.04,gold)
    ring((0,0,0),.115,.018,STRAP)
    pipe([(0,0,.15),(.02,0,.24),(.08,0,.28)],.012,STRAP)
    if lit_:
        ball((.09,0,.30),.045,M('FFF2B0',emit=7))
        for i in range(8):
            a=tau*i/8;rod((.09+.05*C(a),0,.30+.05*S(a)),(.09+.115*C(a),.0,.30+.115*S(a)),.012,M('FFB52E',emit=5),r2=.003)
def body(eyes='wide',beakopen=.5,wl=(.9,0),wr=(.5,0),grip=None,kick=.9):
    merge([ball((0,.03,.30),(.285,.30,.285),Y),ball((0,.30,.40),(.12,.18,.09),Y,(.75,0,0)),ball((.04,.40,.50),(.05,.10,.05),Y,(1.0,0,0)),ball((0,-.02,.55),(.17,.17,.18),Y)],Y,.017,8)
    ball((0,-.13,.28),(.225,.17,.22),Y2)
    # head
    with G((0,-.05,.80)):
        merge([ball((0,0,0),(.275,.255,.25),Y),ball((-.15,-.10,-.06),(.11,.11,.09),Y),ball((.15,-.10,-.06),(.11,.11,.09),Y)],Y,.015,6)
        for s in (-1,1):
            ball((s*.118,-.20,.065),(.108,.075,.118),white);ball((s*.098,-.258,.060),(.062,.030,.070),BLUE);ball((s*.093,-.279,.060),(.036,.018,.044),ink);ball((s*.093+.022,-.293,.088),.016,white)
            box((s*.128,-.262,.178),(.185,.055,.050),BROW,.022,(0,s*(.36 if eyes!='panic' else -.30),0))
        # wide open bill
        o=beakopen
        with G((0,-.20,-.055)):
            merge([ball((0,-.10,.015),(.165,.165,.050),OR,(-.16,0,0)),ball((0,-.22,.030),(.135,.070,.042),OR,(-.42,0,0)),ball((0,0,.02),(.15,.09,.07),OR)],OR,.012,5)
            with G((0,0,-.03),(o,0,0)):
                merge([ball((0,-.10,-.035),(.135,.145,.040),ORD),ball((0,0,-.02),(.12,.08,.05),ORD)],ORD,.012,4);ball((0,-.095,-.012),(.105,.115,.026),MOUTH);ball((0,-.10,.006),(.060,.085,.024),TNG)
            for s in (-1,1):ball((s*.045,-.10,.066),(.014,.022,.010),ORD)
        # stock pot worn as a helmet
        with G((.015,.03,.150),(-.10,.07,0)):
            lathe([(.262,-.02),(.278,-.02),(.286,.0),(.278,.02),(.268,.025),(.272,.22),(.262,.262),(.235,.285),(.01,.29)],POT,seg=64,smooth=50)
            ring((0,0,.0),.278,.020,POT,seg=64);ring((0,0,.245),.262,.012,POTD,seg=64);cyl((0,0,.29),.17,.012,POTD)
            for s in (-1,1):
                pipe([(s*.268,-.08,.13),(s*.36,-.07,.14),(s*.385,0,.145),(s*.36,.07,.14),(s*.268,.08,.13)],.024,WOK)
                for y in (-.08,.08):ball((s*.272,y,.13),.028,gold)
            # a dent and a patch: it has seen a battle
            with G((.10,-.262,.15),(0,0,.38)):
                box((0,0,0),(.12,.018,.09),gold,.012,(0,.2,0));[ball((x,-.012,z),.011,iron) for x in (-.042,.042) for z in (-.028,.028)]
        for s in (-1,1):pipe([(s*.272,-.02,.13),(s*.285,-.06,-.04),(s*.20,-.09,-.20),(s*.05,-.12,-.245)],.018,STRAP)
        box((0,-.125,-.247),(.07,.03,.05),gold,.012)
    # wok breastplate, strapped on
    with G((0,-.285,.31),(pi/2-.16,0,.05)):
        lathe([(.01,.105),(.10,.10),(.19,.068),(.255,.020),(.272,-.02),(.262,-.03),(.18,.02),(.01,.05)],WOK,seg=56,smooth=60)
        ring((0,0,-.02),.268,.015,POTD,seg=56)
        with G((0,0,0),(0,0,-.5)):
            rod((-.26,0,-.01),(-.36,0,.0),.024,iron);rod((-.35,0,0),(-.56,0,.02),.032,WOODH,r2=.038);ball((-.565,0,.02),.040,WOODH)
        with G((0,0,.105)):plate(star(.085),.022,gold,(0,0,0),(-pi/2,0,0),.006)
    for s in (-1,1):
        pipe([(s*.18,-.24,.46),(s*.22,-.08,.565),(s*.17,.14,.55)],.022,STRAP);pipe([(s*.235,-.20,.20),(s*.315,.0,.24),(s*.24,.22,.28)],.022,STRAP)
    wing(-1,wl[0],wl[1]);wing(1,wr[0],wr[1],grip)
    # the free leg kicks
    rod((-.12,0,.08),(-.16,-.10*kick-.04,-.10),.032,OR);foot((-.165,-.10*kick-.05,-.12),(.9*kick,.25,-.35),1.05)
    # the tied leg is stretched straight
    rod((.12,.02,.10),(.12,.02,-.26),.034,OR);foot((.12,.02,-.28),(1.15,0,.2),1.0)
    for z,c in ((-.17,'FFFDF8'),(-.135,'E8323C'),(-.20,'FFFDF8')):ring((.12,.02,z),.048,.022,M(c,.3,coat=.5))
P={'hang':dict(roll=.22,tilt=-.62,yaw=.60,lean=.06,sway=.10,kw=dict(eyes='angry',beakopen=.62,wl=(.75,-.2),wr=(-.15,.3),grip=lambda:crackers(),kick=1.0)),
   'panic':dict(roll=-.34,tilt=-.46,yaw=1.12,lean=-.08,sway=-.16,kw=dict(eyes='panic',beakopen=.85,wl=(1.05,.5),wr=(.95,-.5),kick=1.5)),
   'drop':dict(roll=.10,tilt=-.80,yaw=.30,lean=.04,sway=.02,kw=dict(eyes='angry',beakopen=.50,wl=(.35,.5),wr=(-.65,.9),kick=.5)),
   'back':dict(roll=.12,tilt=-.40,yaw=3.4,lean=.03,sway=.05,kw=dict(eyes='angry',beakopen=.5,wl=(.7,.1),wr=(.4,-.2),kick=.8))}[pose]
top=Vector((0,0,2.05))
with G(tuple(top),(P['tilt'] if 0 else 0,0,P['yaw'])):
    with G((0,0,0),(P['tilt'],0,0)):
        with G((0,0,0),(0,pi+P['roll'],0)):
            with G((-.12*1.28,-.02,.24),(0,0,0),1.28):body(**P['kw'])
    pipe([(0,0,-.02),(.03,0,.10),(-.02,.0,.20),(P['sway']*.5,0,.46)],.022,M('FFFDF8',.3,coat=.5))
    bag((P['sway']*.5,0,.60),1.0,-.10,P['lean'])
if pose=='drop':
    with G((.66,-.72,.55),(.2,-.9,.3),1.1):crackers()
    for k in range(3):ball((.62-.02*k,-.66+.02*k,.95+.15*k),.05-.012*k,M('FFE9B0',emit=2))
render(out,size,1.72,4.25,samples)
