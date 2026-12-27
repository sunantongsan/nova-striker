# What stands on the sixteen maps: everything is built from the small mesh kit of land2.py.
RX=lambda a:Matrix.Rotation(a,4,'X');RY=lambda a:Matrix.Rotation(a,4,'Y');RZ=lambda a:Matrix.Rotation(a,4,'Z')
one=np.ones(X.shape)
def torus(R0,r,x,y,z,rot=None,n=20,k=8):
    def f(b):
        vs=[];mx=T((x,y,z))@(rot or Matrix())
        for i in range(n):
            a=2*math.pi*i/n;vs.append([b.verts.new(mx@Vector(((R0+r*math.cos(2*math.pi*j/k))*math.cos(a),(R0+r*math.cos(2*math.pi*j/k))*math.sin(a),r*math.sin(2*math.pi*j/k)))) for j in range(k)])
        for i in range(n):
            for j in range(k): b.faces.new((vs[i][j],vs[(i+1)%n][j],vs[(i+1)%n][(j+1)%k],vs[i][(j+1)%k]))
    return f
def rocks(cs,n,s0=.35,s1=.9,where=None):
    cs=[cs] if isinstance(cs,str) else cs;scatter([rock(h,i+j*5) for j,h in enumerate(cs) for i in range(3)],dn(one if where is None else where),n,s0,s1,2,tall=1)
def clouds(n,c='#ffffff',lo=-9.5,void=-3.0):
    pf=mk([(mat(c,.9,0,.2),ico(r_,x_,y_,z_,(1.2,1,.6),3)) for x_,y_,z_,r_ in((0,0,0,2.2),(2.3,.3,-.2,1.7),(-2.3,.2,-.2,1.6),(1,1,.5,1.6),(-1,-.6,.2,1.7),(3.9,0,-.4,1),(-3.8,.1,-.4,.9))])
    k=t=0
    while k<n and t<4000:
        t+=1;x=R.uniform(-58,58);y=R.uniform(-44,48)
        if at(land,x,y)<void: put(pf,x,y,R.uniform(.7,1.7),R.uniform(-.3,.3),lo+1+R.uniform(-1,1),tag=0);k+=1
    ground_far(MAPS_OUT['sky'])
def ground_far(c,z=-14):
    g=bpy.data.meshes.new('f');g.from_pydata([(-200,-200,z),(200,-200,z),(200,200,z),(-200,200,z)],[],[(0,1,2,3)]);g.materials.append(mat(c,1,0));o=bpy.data.objects.new('f',g);C.objects.link(o)
def place(me,L,s=1,rz=None,z=None,tag=3,chk=True,dz=0):
    for q in L:
        x,y=q[:2];
        if chk and any(busy(x+dx,y+dy+HT(x,y)*K) for dx in(-2,-1,0,1,2) for dy in(0,1.6)): continue
        put(me if not isinstance(me,(list,tuple)) else me[int(abs(x*7+y*3))%len(me)],x,y,q[2] if len(q)>2 else s,q[3] if len(q)>3 else rz,z,dz,tag)
def floaters(me,mask,n,s0,s1,gap,z=-.5,tag=0,mn=.5):
    pts=[];t=0
    while len(pts)<n and t<n*200:
        t+=1;x=R.uniform(-54,54);y=R.uniform(-36,36)
        if at(mask,x,y)<mn or any((x-a)**2+(y-b)**2<gap*gap for a,b in pts) or any(seg((b_[0],b_[1]),(b_[2],b_[3]),x,y)<b_[4]*.6+s1 for b_ in BRIDGES): continue
        pts.append((x,y));put(R.choice(me),x,y,R.uniform(s0,s1),None,z,tag=tag)
# --- plants
def snowpine():
    P=[(mat('#8a6a5a',.8,0),cone(.25,.18,1.2,0,0,-.1))]
    for rr,z,h in((1.35,.8,1.9),(1.08,1.75,1.7),(.75,2.7,1.6)): P+=[(mat('#5b9aa0',.75,0),cone(rr,.05,h,0,0,z,11)),(mat('#ffffff',.7,.1,.2),cone(rr*.86,.03,h*.86,0,0,z+h*.17,11))]
    return mk(P)
def jungle(seed,c1='#2f8f45',c2='#4fb356'):
    r=random.Random(seed);P=[(mat('#8b6a4c',.85,0),cone(.42,.24,3.4,0,0,-.1))]+[(mat('#8b6a4c',.85,0),cone(.2,.05,1.3,.3*math.cos(a),.3*math.sin(a),-.1,6,Matrix.Rotation(-.7,4,'Y') if 0 else RZ(a)@RY(.8))) for a in(0,2.1,4.2)]
    for i in range(9): a=i*2.4;P.append((mat((c1,c2,'#6cc65a')[i%3],.75,0,.05),ico(r.uniform(.75,1.05),1.25*math.cos(a)*(i%4)/3,1.25*math.sin(a)*(i%4)/3,3.3+r.uniform(0,1.2),(1.15,1.15,.62),3)))
    for i in range(3): a=i*2.1+seed;P.append((mat('#7fc25a',.8,0),cone(.04,.03,1.6,.9*math.cos(a),.9*math.sin(a),1.6,5)))
    return mk(P)
def fern(c='#58b84c',n=9,l=1.1):
    P=[]
    for i in range(n):
        a=i*2.4
        for k in range(3): P.append((mat(c if i%2 else '#7ed061',.7,.05),ico(.36*l,(.25+k*.36)*l*math.cos(a),(.25+k*.36)*l*math.sin(a),.35+.28*k-.16*k*k,(1,.42,.12),2,RZ(a)@RY(-.5+.55*k))))
    return mk(P)
def bamboo(seed):
    r=random.Random(seed);P=[]
    for i in range(8):
        a=r.uniform(0,6.28);d=r.uniform(.1,.9);h=r.uniform(3.8,6);x,y=d*math.cos(a),d*math.sin(a);tl=RZ(a)@RY(r.uniform(.02,.12));g=('#8fc95a','#a9d86a','#74b84e')[i%3]
        for k in range(int(h/.75)): p=tl@Vector((0,0,k*.75));P+=[(mat(g,.45,.3),cone(.1,.095,.74,x+p.x,y+p.y,p.z,8,tl)),(mat('#e9f0a8',.5,.2),cone(.115,.115,.06,x+p.x,y+p.y,p.z+.7,8,tl))]
        for k in range(7): p=tl@Vector((0,0,h*(.55+.07*k)));b=k*2.4;P.append((mat('#5fae45' if k%2 else '#86cf58',.7,0),ico(.42,x+p.x+.42*math.cos(b),y+p.y+.42*math.sin(b),p.z,(1,.24,.08),1,RZ(b)@RY(.35))))
    return mk(P)
def mangrove(seed):
    r=random.Random(seed);b=mat('#a5795a',.85,0);P=[(b,cone(.26,.2,1.5,0,0,1.0))]
    for i in range(8): a=i*.785;P.append((b,cone(.075,.09,1.75,1.0*math.cos(a),1.0*math.sin(a),-.5,6,RZ(a)@RY(-.52))))
    for i in range(8): a=i*2.4;P.append((mat(('#4f9c4e','#6fb95a','#8fcb62')[i%3],.75,0,.05),ico(r.uniform(.65,.9),1.05*math.cos(a)*(i>0),1.05*math.sin(a)*(i>0),2.7+r.uniform(0,.8),(1.1,1.1,.68),3)))
    return mk(P)
def maple(c1,c2,s): return tree(c1,c2,s)
def acacia(seed):
    r=random.Random(seed);b=mat('#9b6f49',.85,0);P=[(b,cone(.22,.16,1.7,0,0,-.1)),(b,cone(.13,.08,1.7,.05,0,1.4,7,RY(.75))),(b,cone(.13,.08,1.7,-.05,0,1.4,7,RY(-.75))),(b,cone(.12,.08,1.5,0,.05,1.4,7,RX(-.7)))]
    for x,y,z,q in((1.3,0,2.7,1.25),(-1.3,.1,2.75,1.2),(0,1.0,2.6,1.15),(0,-.3,3.05,1.35)): P.append((mat('#8fae45' if q>1.2 else '#a9c456',.8,0,.05),ico(q,x,y,z,(1.15,1.15,.26),3)))
    return mk(P)
def lotusf(c='#ff8fc0'):
    P=[(mat('#6cbf5b'),cone(.05,.05,.7,0,0,-.3,6))]
    for k,(n,l,t,cc) in enumerate(((8,.5,.45,c),(6,.38,.95,'#ffc3de'))):
        for i in range(n): a=6.283*i/n+k*.3;P.append((mat(cc,.45,.1,.1),ico(l,l*.75*math.cos(a)*math.sin(1.35-t*.7),l*.75*math.sin(a)*math.sin(1.35-t*.7),.42+l*.5*t,(1,.5,.16),2,RZ(a)@RY(-t))))
    return mk(P+[(mat('#ffd84d'),ico(.17,0,0,.6,(1,1,.7),2))])
def pad(c='#5fb866'): return mk([(mat(c,.6,.15),cone(1,1.02,.07,0,0,0,20)),(mat('#8ed67f',.6,.15),cone(.9,.9,.03,0,0,.06,20))])
def reed(): return mk([(mat('#7fb04e' if i%2 else '#a3c95f',.7,0),cone(.06,.01,1.5+.3*(i%3),.18*math.cos(i*2.4),.18*math.sin(i*2.4),-.1,5,RZ(i*2.4)@RY(.13))) for i in range(7)]+[(mat('#a36a3f',.8,0),ico(.1,.1*i,.12*(-1)**i,1.35+.15*i,(1,1,2.6),2)) for i in range(2)])
def coralp(seed,c):
    r=random.Random(seed);P=[]
    for i in range(9): a=i*2.4;h=r.uniform(.6,1.3);P+=[(mat(c,.6,.2,.1),cone(.13,.1,h,.1*math.cos(a),.1*math.sin(a),-.1,7,RZ(a)@RY(.2+.07*i))),(mat(c,.6,.2,.1),ico(.16,*(Vector((.1*math.cos(a),.1*math.sin(a),-.1))+RZ(a)@RY(.2+.07*i)@Vector((0,0,h))),(1,1,1),2))]
    return mk(P)
def brain(c): return mk([(mat(c,.7,.1,.1),ico(.8,0,0,0,(1,1,.62),3))]+[(mat('#ffffff',.7,.1),torus(.2+.18*i,.03,0,0,.42-.09*i*i*.6)) for i in range(3)])
def daisy(c='#ffffff',h=4.4):
    P=[(mat('#4fa83f',.6,.1),cone(.16,.12,h,0,0,0,9)),(mat('#62bd4a',.6,.1),ico(.9,.7,0,1.5,(1,.45,.1),2,RY(-.5))),(mat('#62bd4a',.6,.1),ico(.8,-.6,.1,2.2,(1,.45,.1),2,RY(.5)))]
    t=T((0,0,h))@RX(.62)
    for i in range(12): a=i*.5236;p=t@Vector((1.05*math.cos(a),1.05*math.sin(a),0));P.append((mat(c,.5,.1,.1),ico(.62,p.x,p.y,p.z,(1,.38,.12),2,RX(.62)@RZ(a))))
    p=t@Vector((0,0,.1));return mk(P+[(mat('#ffc62e',.7,0),ico(.55,p.x,p.y,p.z,(1,1,.5),3,RX(.62)))])
def shroom(c='#f0524f'): return mk([(mat('#fff3dc',.6,.1),cone(.4,.3,1.3,0,0,-.05,14)),(mat(c,.4,.4),ico(1.1,0,0,1.35,(1,1,.62),3))]+[(mat('#ffffff',.6,.1),ico(.2,.72*math.cos(a)*q,.72*math.sin(a)*q,1.35+.62*math.sqrt(max(0,1-(.72*q/1.1*1.0)**2))*1.03,(1,1,.4),2)) for a,q in((0,1),(1.3,1.1),(2.5,.9),(3.8,1.1),(5,1),(0,0))])
# --- built things
def cottage(roof='#ffffff',wall='#c98f63',lit=True):
    P=[(mat(wall,.8,0),cube(2.6,2.1,1.5,0,0,.75)),(mat('#7a5138',.8,0),cube(2.75,2.25,.16,0,0,.05)),(emat('#ffd27a',2.2 if lit else .2),cube(.5,.06,.5,-.7,-1.06,.85)),(emat('#ffd27a',2.2 if lit else .2),cube(.5,.06,.5,.7,-1.06,.85)),(mat('#6d4632',.8,0),cube(.5,.08,.95,0,-1.06,.5)),(mat('#9a8f98',.9,0),cube(.4,.4,1.2,.8,.35,2.4)),(mat('#ffffff',.7,.1),cube(.5,.5,.14,.8,.35,3.02))]
    for s in(-1,1): P.append((mat(roof,.7,.1,.1),cube(3.1,1.6,.24,0,s*.6,1.98,RX(-s*.72))))
    return mk(P)
def lantern(c='#ffcf6e'): return mk([(mat('#6a5a78',.7,.1),cone(.07,.06,1.9,0,0,0,8)),(mat('#6a5a78',.7,.1),cube(.7,.07,.07,.28,0,1.85)),(emat(c,4),ico(.2,.55,0,1.55,(1,1,1.2),2)),(mat('#6a5a78',.7,.1),cone(.2,.05,.16,.55,0,1.76,8))])
def snowman(): return mk([(mat('#ffffff',.6,.1,.2),ico(.7,0,0,.55,sub=3)),(mat('#ffffff',.6,.1,.2),ico(.5,0,0,1.45,sub=3)),(mat('#ff8a2e'),cone(.09,.01,.45,0,-.45,1.45,8,RX(1.57))),(mat('#2c3448'),ico(.06,.16,-.45,1.6)),(mat('#2c3448'),ico(.06,-.16,-.45,1.6)),(mat('#e8424a'),torus(.42,.1,0,0,1.1)),(mat('#e8424a'),cone(.36,.3,.4,0,0,1.85,12))])
def icechunk(seed): return rock('#cfeaf6',seed)
def stall(c1,c2):
    w=mat('#a8703f',.8,0);P=[(w,cube(2.6,1.5,.7,0,0,.45))]+[(w,cube(.1,.1,2.1,a,b,1)) for a in(-1.2,1.2) for b in(-.7,.7)]
    for i in range(6): P.append((mat(c1 if i%2 else c2,.7,.1),cube(.5,2.1,.1,-1.25+i*.5,0,2.15+.05*(i%2),RX(.12))))
    for i in range(12): P.append((mat(('#ff6b57','#ffd84d','#7cc84a','#ff9130','#b36be0')[i%5],.4,.3),ico(.19,-1.05+(i%6)*.42,-.35+.5*(i//6),.9,sub=2)))
    return mk(P)
def stilt(roof): return house(roof)
def parasol(c1,c2,h=2.3): return mk([(mat('#f4e6c8',.7,0),cone(.06,.05,h,0,0,0,8))]+[(mat(c1 if i%2 else c2,.7,.1),lambda b,i=i:b.faces.new([b.verts.new(Vector(v)) for v in((0,0,h+.25),(1.35*math.cos(i*.785),1.35*math.sin(i*.785),h-.35),(1.35*math.cos(i*.785+.785),1.35*math.sin(i*.785+.785),h-.35))])) for i in range(8)])
def pavilion(roof='#e2683f'):
    w=mat('#b5573a',.7,.1);P=[(mat('#d9cdb4',.9,0),cube(3.4,3.4,.3,0,0,.12))]+[(w,cone(.14,.13,2,a,b,.2,10)) for a in(-1.2,1.2) for b in(-1.2,1.2)]
    for r_,z,h in((2.5,2.1,.9),(1.6,2.9,.9)): P+=[(mat(roof,.6,.15),cone(r_,r_*.45,h*.7,0,0,z,4,RZ(.785))),(mat('#ffd98a',.5,.3),cone(r_*1.03,r_*1.03,.09,0,0,z-.02,4,RZ(.785)))]
    return mk(P+[(mat('#ffcf52',.3,.5),ico(.24,0,0,3.75,(1,1,1.4),2))])
def stonelamp(): g=mat('#b9b6ab',.9,0);return mk([(g,cone(.4,.34,.2,0,0,0,6)),(g,cone(.16,.14,.8,0,0,.15,8)),(emat('#ffd98a',1.6),cube(.42,.42,.36,0,0,1.15)),(g,cone(.62,.12,.35,0,0,1.33,6)),(g,cone(.4,.4,.1,0,0,.92,6))])
def column(h,top=True,c='#d9d2bd'):
    P=[(mat(c,.9,0),cube(1.1,1.1,.25,0,0,.1))]+[(mat(c,.9,0),cone(.38,.36,h/4-.03,0,0,.2+k*h/4,12)) for k in range(4)]
    if top: P.append((mat(c,.9,0),cube(1.05,1.05,.28,0,0,h+.3)))
    return mk(P+[(mat('#5fae4e',.8,0),ico(.24,.32*math.cos(k*1.3),.32*math.sin(k*1.3),.4+k*h/9,(1,1,.7),2)) for k in range(8)])
def arch(c='#d9d2bd'):
    P=[(mat(c,.9,0),cube(.9,.9,3,x,0,1.5)) for x in(-1.6,1.6)]
    for i in range(9): a=math.pi*i/8;P.append((mat(c,.9,0),cube(.95,.9,.62,1.6*math.cos(a),0,3+1.35*math.sin(a),RY(-a+1.57))))
    return mk(P+[(mat('#5fae4e',.8,0),ico(.34,1.7*math.cos(a),-.35,3.1+1.7*math.sin(a),(1.2,.7,.8),2)) for a in(.3,.9,1.6,2.3)]+[(mat('#74c05a',.8,0),cone(.05,.02,1.4,x,-.5,1.9,5)) for x in(-.9,-.3,.6)])
def duckstatue(c='#cfc7b0'):
    m_=mat(c,.9,0);return mk([(m_,cube(2.4,2.4,.7,0,0,.3)),(m_,ico(1.05,0,.1,1.5,(1,1.12,.92),3)),(m_,ico(.72,0,-.35,2.75,sub=3)),(m_,ico(.4,0,-1.05,2.65,(1,1.1,.42),3)),(m_,ico(.5,.95,.1,1.6,(.4,1.1,.8),2)),(m_,ico(.5,-.95,.1,1.6,(.4,1.1,.8),2)),(mat('#5fae4e',.8,0),ico(.5,.3,.2,3.35,(1.3,1,.4),2)),(mat('#5fae4e',.8,0),ico(.45,-.8,-.4,.85,(1.2,1,.5),2))])
def tent(c1,c2):
    P=[(mat('#8a5a34',.8,0),cone(.07,.06,3.4,0,0,0,8))]
    for i in range(8):
        def f(b,i=i):
            a,e=i*.785,i*.785+.785;q=[(0,0,3.1),(1.0*math.cos(a),1.0*math.sin(a),1.9),(1.0*math.cos(e),1.0*math.sin(e),1.9)];b.faces.new([b.verts.new(Vector(v)) for v in q]);b.faces.new([b.verts.new(Vector(v)) for v in(q[1],(1.7*math.cos(a),1.7*math.sin(a),0),(1.7*math.cos(e),1.7*math.sin(e),0),q[2])])
        if i!=5: P.append((mat(c1 if i%2 else c2,.75,.05),f))
    return mk(P+[(mat('#ffcf52',.3,.4),ico(.14,0,0,3.4))])
def pot(c='#c8643a'): return mk([(mat(c,.6,.2),cone(.5,.85,1.3,0,0,0,18)),(mat(c,.6,.2),torus(.86,.13,0,0,1.3)),(mat('#6d4730',.9,0),cone(.78,.78,.08,0,0,1.2,18))]+[(mat('#5cb24b',.7,0),ico(.5,.3*math.cos(i*1.57),.3*math.sin(i*1.57),1.8,sub=2)) for i in range(4)]+[(mat(FLc[i],.5,.1),ico(.24,.55*math.cos(i*1.57+.5),.55*math.sin(i*1.57+.5),2.15,sub=2)) for i in range(4)])
def cup(c='#ff8fa3'): return mk([(mat('#ffffff',.25,.6),cone(1.7,1.7,.12,0,0,0,28)),(mat(c,.25,.6),cone(.75,1.15,1.5,0,0,.1,28)),(mat('#ffffff',.25,.6),torus(1.15,.08,0,0,1.6,n=28)),(mat('#8a4b2a',.2,.4),cone(1.05,1.05,.04,0,0,1.52,28)),(mat(c,.25,.6),torus(.42,.12,1.3,0,.95,RX(1.57)))])
def fruit(k):
    if k==0: return mk([(mat('#ef3f3f',.3,.5),ico(1.1,0,0,1,(1,1,.92),3)),(mat('#6b4226'),cone(.07,.05,.6,0,0,1.8,6,RY(.3))),(mat('#63b84a',.6,.1),ico(.34,.35,0,2.2,(1,.5,.14),2,RY(-.4)))])
    if k==1: return mk([(mat('#ffa22e',.5,.3),ico(1.05,0,0,.95,sub=3)),(mat('#4f9a3c'),ico(.16,0,0,1.95,(1,1,.5),2))])
    if k==2: return mk([(mat('#ffd640',.4,.4),ico(.36,1.35*math.cos(a),1.35*math.sin(a)-.5,.38,(1,1,1),3)) for a in np.linspace(.35,2.8,12)])
    return mk([(mat('#8b4fc6',.3,.5),ico(.38,.5*math.cos(i*2.4)*(i%4)/2,.5*math.sin(i*2.4)*(i%4)/2,.35+.33*(i//4),sub=2)) for i in range(16)])
def spoon(): return mk([(mat('#d7dfe8',.15,.8),ico(1,0,0,.2,(1.0,.7,.16),3)),(mat('#d7dfe8',.15,.8),cube(4.6,.26,.14,3,0,.25)),(mat('#e8575a',.4,.4),cube(1.9,.4,.24,4.9,0,.25))])
def shaker(c): return mk([(mat('#ffffff',.2,.6),cone(.62,.5,1.7,0,0,0,16)),(mat(c,.3,.5),cone(.52,.36,.5,0,0,1.7,16)),(mat(c,.3,.5),cone(.64,.62,.3,0,0,.4,16))])
def ball_(c1,c2): return mk([(mat(c1 if i%2 else c2,.3,.5),lambda b,i=i:bmesh.ops.create_uvsphere(b,u_segments=6,v_segments=10,radius=1.2,matrix=T((0,0,1.2))) if i==0 else None) for i in range(1)])
def can(): return mk([(mat('#4fb3d9',.35,.5),cone(1.0,.9,1.7,0,0,0,20)),(mat('#4fb3d9',.35,.5),cone(.22,.14,2.0,.8,0,.6,10,RY(.9))),(mat('#ffd84d',.35,.5),cone(.2,.5,.45,2.3,0,1.75,12,RY(.9))),(mat('#ffd84d',.35,.5),torus(.8,.12,-.7,0,1.3,RX(1.57)))])
def arc_(r):
    def f(b):
        for i in range(40): a=math.pi*(i+.5)/40;bmesh.ops.create_icosphere(b,subdivisions=1,radius=.3,matrix=T((r*math.cos(a),0,r*math.sin(a)))@RY(1.57-a)@Matrix.Diagonal((1,1,2.0,1)))
    return f
def rainbow_():
    for i,c in enumerate(('#ff7d86','#ffb35e','#ffe36b','#8fe08a','#7cc6ff','#c0a0ff')): put(mk([(mat(c,.5,.2,.2),arc_(9.5-i*.55))]),5,33,1,0,-4,tag=0)
def bones(): return mk([(mat('#fbf1da',.7,.1),torus(1.0-.12*i,.09,0,i*.7,0,RX(1.57),20,6)) for i in range(4)]+[(mat('#fbf1da',.7,.1),ico(.75,0,-1.2,.35,(1,1.1,.75),3))])
def hay(): return mk([(mat('#e8c25a',.9,0),cone(1.1,.9,1.0,0,0,0,14)),(mat('#f3d475',.9,0),cone(1.0,.1,1.0,0,0,.95,14))])
def hut(): return mk([(mat('#c98f5a',.9,0),cone(1.25,1.2,1.4,0,0,0,14)),(mat('#e7c36b',.9,0),cone(1.85,.06,1.6,0,0,1.25,14)),(mat('#6d4327',.9,0),cube(.7,.2,1.0,0,-1.2,.5))])
greens=[tree('#5cb24b','#77c653',i) for i in range(3)]
[bridge(*b_) for b_ in BRIDGES]
n_=NAME
if n_=='volcano':
    scatter([palm()],dn(np.where((H<1)&(land<6),1,wood*.6)),95,.6,.95,1.7,tall=5);scatter(greens,dn(np.where((land>4)&(cone_<-2),np.maximum(wood,.3),0)),110,.65,1.0,1.6,tall=3.6);rocks(['#7a6a72','#94807e'],60,.4,1.3,np.where(cone_>-5,1,.25));scatter(FL,dn(np.where(land>3,.5,0)),90,.8,1.3,.6,tag=0)
    sm=[mat('#f3eef2',.9,0,.3),mat('#d9d0d8',.9,0,.3)]
    for i in range(16): a=i*2.4;put(mk([(sm[i%2],ico(1.2+.12*i,0,0,0,(1,1,.85),3))]),-3+.24*i+1.1*math.cos(a),6+.9*math.sin(a),.8,0,8.6+i*.55,tag=0)
    for x,y,s in((-51,8,3),(-49,5.5,2),(50,20,2.6),(20,-31,2.6),(-22,-30,2.4),(52,-22,3)): put(rock('#7f6f78',int(x)),x,y,s,z=-.4)
    place([boat(['#ff6b57','#ffd84d']),boat(['#7cc84a','#ff9130'])],[(-50,-22,1.7,.5),(18,-33,1.6,2.6),(54,-3,1.6,1.2)],z=-.45,chk=False)
elif n_=='floe':
    sea_=np.where((H<-1.2),1.,0);floaters([icechunk(i) for i in range(4)],sea_*(land<-1.2),46,.5,1.7,3.2,-.7);floaters([mk([(mat('#f4fbff',.6,.2,.2),cone(1.6,1.5,.4,0,0,0,7))])],sea_*(land<-1.4),46,.35,1.0,2.4,-.75)
    rocks(['#d6eef8','#bfe2f0'],46,.35,1.3);scatter([snowpine()],dn(one*.5),46,.5,.8,2,tall=4.4);place([snowman()],[(-30,18),(-9,-22),(31,13),(5,29),(18,-26)])
    for x,y,s in((50,24,3.6),(-52,14,3.4),(-28,-30,3),(52,-27,4)): put(rock('#cbe9f7',int(x)+3),x,y,s,z=-.3)
elif n_=='snowtown':
    scatter([snowpine()],dn(np.where(wood>.3,1,.22)),190,.6,1.0,1.5,tall=4.4);rocks(['#c6cdea','#b4b8dc'],26)
    place([cottage(),cottage('#ffffff','#b9789a'),cottage('#ffffff','#7f9cc9'),cottage('#ffffff','#d6a56a')],[(-39,6,1.1,.2),(-34,8.5,1,-.3),(-22,9.5,1,.3),(-9,-9.5,1.05,-.2),(9,-8,1,.4),(14,7,1.05,-.2),(40,5,1,.2),(8,13,1,.1),(-32,-9,1,.4),(35,-14,.95,-.3),(-15,21,1,.2),(12,-16,1,.2),(-30,-3.5,.95,0),(20,-19,1,-.4)])
    lm=lantern();pts=[(-36,-1.2),(-24,3.4),(-15,4.4),(1,10.4),(11,11.4),(-14,-9),(-1,-15),(10,-11.8),(25,-6.9),(35,-4),(33.5,4.5),(3,-23),(-21,4),(39,-9.4)]
    for x,y in pts: put(lm,x,y,1.15,R.choice([0,3.14]),tag=0)
    place([snowman()],[(-26,-5),(16,-12),(31,8),(-6,14),(2,15)]);floaters([mk([(mat('#eaf4ff',.5,.3,.2),cone(1.5,1.4,.2,0,0,0,7))])],np.where(lake>.8,1.,0),7,.5,1.1,3,-.6);clouds(44,'#e6e4ff')
elif n_=='jungle':
    scatter([jungle(i) for i in range(4)],dn(np.where(wood>.25,1,.2)),150,.6,1.0,2.0,tall=5);scatter([palm()],dn(np.where(U(riv,pool)>-5,.9,.05)),40,.6,.9,1.6,tall=5);scatter([fern(),fern('#3f9f52',11,1.3)],dn(one),120,.6,1.1,1.3,tall=.8);rocks(['#8f9180','#74786a'],36);scatter([flower(c) for c in('#ff5f7f','#ff9f43','#ffd84d')],dn(one),90,1,1.7,.7,tag=0)
    floaters([pad('#4fa860')],np.where(U(riv,pool)>.7,1.,0),16,.35,.7,1.6,-.5);place([shroom('#ff8a4a'),shroom()],[(-31,-6),(9,-24),(39,3),(-13,8),(12,-1),(-19,-22)],.7);clouds(46,'#f2fffb')
elif n_=='market':
    scatter(greens,dn(np.where(land>2,.5,0)),60,.6,.95,1.8,tall=3.6);scatter([palm()],dn(one*.5),46,.55,.85,1.8,tall=5);scatter(FL,dn(one),70,.9,1.3,.6,tag=0)
    st=[stall('#ff6b57','#fff4e0'),stall('#3fb2c8','#fff4e0'),stall('#ffb52e','#fff4e0'),stall('#7cc84a','#fff4e0')]
    for i,(x,y,rz) in enumerate(((-39,4.9,0),(-31,7.6,0),(-21,2.0,0),(5.5,6.6,0),(27,2.4,0),(41,4.4,0),(-38,-8.4,0),(-21.5,-10.6,0),(-5,-8.7,0),(8,-10.6,0),(20.5,-8.6,0),(37,-12.4,0),(-46,-18,.3),(47,-17,-.3),(-20,-29.5,.1),(22,-30,-.1),(-48,9.6,.2),(49,11,-.2),(-33,31,0),(28,33,0))): put(st[i%4],x,y,1.0,rz,-.75);put(mk([(mat('#b98a55',.85,0),cube(3.2,2.1,.3,0,0,0))]),x,y,1.0,rz,-.62)
    place(st,[(-37,-3,1,0),(-24,-6.3,1,0),(-9,-6.8,1,.1),(6,-7,1,-.1),(18,-6.5,1,0),(31,-9.5,1,.1),(38,-5,1,0),(-22,8.5,1,.1),(-36,13,.95,-.2),(6,8.8,.95,0),(-5,8,1,.1),(17,8.7,1,0),(41,-12,1,.1),(-24,-20.5,1,0),(-3,-21,1,0),(8,-22,1,.1),(22,-20,1,0),(-34,-15,1,.1)])
    place([parasol('#ff6b57','#fff4e0'),parasol('#ffd84d','#fff4e0'),parasol('#6fc3ff','#fff4e0')],[(-33,-7),(-13,-1.5),(4,-6),(24,-7.5),(35,-10),(-30,-19),(12.8,-20),(29,-20)],1.0)
    for x,y,rf,rz in((-47,3.6,'#e2683f',.1),(-6,3.6,'#3f9fa8',0),(47,3.2,'#e2683f',.1),(14,-26,'#d94f56',1.57),(-14.5,27,'#e2683f',1.57),(-44,-14.6,'#3f9fa8',0),(43,-16.6,'#d94f56',0)): put(house(rf),x,y,1.0,rz,-.7)
    B_=[boat(c) for c in(['#ff6b57','#ffd84d'],['#7cc84a','#ff9130'],['#ffd84d','#ff8fb0'],['#b36be0','#7cc84a'],['#ff9130','#ffffff'])]
    for i,(x,y,rz) in enumerate(((-36,6.6,.1),(-21,4.8,-.1),(-3,3.6,0),(8,5.4,.1),(28,5.0,.1),(-1,-3.6,.4),(-4.5,-2,-.5),(2.5,-1.6,1.2),(-34,-11.7,0),(-20,-12,.1),(-6,-12.8,0),(18,-11.8,-.1),(36,-13.6,0),(-14,10,1.5),(11.4,15,1.5),(-14.4,-25,1.6),(12.4,-15,1.5),(-52,-22,.5),(53,16,1),(-15.6,21,1.6),(11.2,24,1.5))): put(B_[i%5],x,y,1.05,rz,-.5)
elif n_=='lotus':
    wmask=np.where((H<-1.4)&(land<-1.1),1.,0);floaters([pad(),pad('#4fae6d')],wmask,120,.5,1.7,1.9,-.55);floaters([lotusf(),lotusf('#ffb0d4'),lotusf('#fff0a8')],wmask,56,.9,2.3,2.4,-.35);floaters([lotusf(),lotusf('#ffd0e6')],np.where((H<-1.4)&(land<-2.2),1.,0),9,3.6,5,7,-.4)
    scatter([lotusf(),lotusf('#fff0a8')],dn(one*.6),34,.8,1.3,1.6,tag=0);scatter([reed()],dn(np.where(land<2.2,1,0)),60,.8,1.2,1.2,tall=1.4);scatter([shroom('#ff8fb0'),shroom('#8fc6ff')],dn(one),16,.4,.65,2.5,tall=1.4)
    place([boat(['#ff8fb0','#ffd84d']),boat(['#7cc84a','#ffffff'])],[(-48,14,1.5,.4),(30,-24,1.5,2.4),(51,-16,1.5,.8),(-2,27,1.4,.1)],z=-.5,chk=False)
elif n_=='bamboo':
    scatter([bamboo(i) for i in range(4)],dn(np.where(fbm9>-.03,1,.3)),240,.65,1.0,1.4,tall=5.6);scatter([tree('#ff9fc0','#ffc3d8',i) for i in range(2)],dn(one*.35),22,.7,1.0,3,tall=3.6);rocks(['#b5b3a4','#98978a'],36);scatter([fern()],dn(one),60,.5,.8,1.4,tall=.7);scatter(FL,dn(one),70,.8,1.2,.6,tag=0)
    place([pavilion(),pavilion('#3f9fa8')],[(-20,14.5,1,0),(17,-4.2,1,.2),(-40,1,1,.1),(33,-17,1,0),(10,8.5,1,.1)]);place([stonelamp()],[(-29,-4.6),(-18,-3.6),(-7,-9.6),(5,-9),(12,3.6),(24,-1),(34,-2),(-10,13.6),(-6,-20),(12,-23.6)],1.0,tag=0);floaters([pad(),pad('#4fae6d')],np.where(riv>.6,1.,0),16,.3,.6,1.6,-.5);clouds(44)
elif n_=='mangrove':
    edge=np.where((H>-1.3)&(H<.3)&(SL<.9)&(PATH<-1),1.,0)
    pts=0;t=0
    while pts<150 and t<9000:
        t+=1;x=R.uniform(-54,54);y=R.uniform(-34,34)
        if at(edge,x,y)>.5 and not any(busy(x+dx,y+h) for dx in(-.9,0,.9) for h in(-.6,.3,1.4,2.6)) and not any(seg((b_[0],b_[1]),(b_[2],b_[3]),x,y)<3 for b_ in BRIDGES): put([mangrove(i) for i in range(3)][t%3] if pts<3 else M['mg'][t%3],x,y,R.uniform(.6,.95),None,max(HT(x,y),-.55));pts+=1
        if pts==0 or 'mg' not in M: M['mg']=[mangrove(i) for i in range(3)]
    scatter(M['mg'],dn(np.where(wood>.3,1,.15)),70,.6,.9,1.8,tall=3.6);scatter([reed()],dn(one),90,.7,1.1,1.1,tall=1.3);rocks(['#a08f78'],24);place([house('#8fb04a'),house('#c98f4a')],[(-12,-14.8,1,.1),(15,-14.5,1,.1),(27,3,1,0),(-34,1.4,1,.1),(8.4,20,1,1.57)],z=-.6,chk=False)
    place([boat(['#7cc84a','#ffd84d']),boat(['#ff9130','#ff6b57'])],[(-25,2.6,1,.1),(-15,9,1,1.3),(9,-3,1,1.4),(48,6.4,1.1,.2),(-16,26,1.1,1.5),(-50,-20,1.4,.6),(24,-29,1.4,.3)],z=-.5,chk=False)
elif n_=='table':
    ck_=[(-12,24.5,1.35),(43,-19,1.25),(-46,-23,1.2)];place([cup(),cup('#7cc4ee')],ck_);place([fruit(i) for i in range(4)],[(-46,17),(9,-12),(16,-22),(-34,-22.5),(-8,-17.5),(46,-2),(-21,3.2),(13,10.5),(42,20.5),(6,-20),(-37,2),(24,-23)],.95)
    place([shaker('#e8575a'),shaker('#4f9fd9'),shaker('#ffc83a')],[(-18,-20),(-9,20.5),(47,15),(12,-15.5),(-44,-14),(19,7.8)],1.1);put(spoon(),-34,-25.5,1.0,.25);put(spoon(),33,-24,1.0,-.2,tag=3) if not busy(33,-24) else None
    crumb=[mk([(mat(c,.9,0),ico(.3,0,0,.1,(1,.8,.7),1))]) for c in('#d69a55','#f0c583','#b9743c')];scatter(crumb,dn(one),120,.4,1.1,.8,tag=0);scatter([mk([(mat('#6cc04a',.6,.1),ico(.5,.5*math.cos(i*1.57),.5*math.sin(i*1.57),.8,sub=2)) for i in range(4)]+[(mat('#a7d977',.6,.1),cone(.24,.2,.8,0,0,0,10))])],dn(one*.4),34,.6,1.0,2.4,tall=1.2);scatter([mk([(mat('#fff3d6',.5,.2),ico(.55,0,0,.4,(1,.7,.7),2)),(mat('#ff9fb4',.5,.2),ico(.5,.55,.2,.45,(1,.7,.7),2))])],dn(one*.3),20,.6,.9,3,tall=.6)
    ground_far(MAPS_OUT['sky'])
elif n_=='garden':
    gr=mk([(mat('#5fb64a' if i%2 else '#86d25c',.7,0),cone(.12,.01,1.5+.3*(i%3),.3*math.cos(i*2.4),.3*math.sin(i*2.4),-.05,5,RZ(i*2.4)@RY(.22))) for i in range(8)]);scatter([gr],dn(np.where(H<1.2,1,.1)),230,.6,1.15,.95,tall=1.3)
    scatter([daisy(),daisy('#ffd0e2',3.8),daisy('#ffe36b',4)],dn(np.where((H<1.2)&(wood>.2),1,.12)),44,.7,1.0,2.6,tall=5);scatter([shroom(),shroom('#ffb03a')],dn(np.where(H<1.2,1,0)),22,.5,.9,2.6,tall=1.6);rocks(['#c5c1b6','#a9a69d'],26,.4,1.1);place([pot(),pot('#5fa7d6')],[(-43,5,1.2),(-15,20.5,1.1),(12,11,1.2),(44,-16,1.3),(-9,-20,1.2),(23,3.6,1.1),(-36,-4,1.1)])
    put(can(),36,-19.5,1.25,.6) if not busy(36,-19.5) else None;place([shroom()],[(18,23)],1.4);hose=[(-46,-24),(-36,-25),(-26,-22.5),(-16,-25.5),(-7,-24)];q_=cr(hose,8)
    for a_,b_ in zip(q_,q_[1:]): put(mk([(mat('#3fbf6b',.35,.5),cone(.26,.26,math.dist(a_,b_)+.12,0,0,0,10,RY(1.57)))]),a_[0],a_[1],1,math.atan2(b_[1]-a_[1],b_[0]-a_[0]),HT(*a_)+.24,tag=0)
    clouds(30)
elif n_=='sky':
    scatter([tree('#ffb3d0','#ffd3e4',i) for i in range(2)]+greens[:1],dn(np.where(wood>.1,1,.25)),70,.6,.95,1.8,tall=3.6);rocks(['#d8c9ea','#bfaed8'],28,.4,1.0);scatter(FL,dn(one),120,.9,1.5,.6,tag=0);place([pavilion('#8f7be0')],[(4,22,1,0),(-35,4,1,.1),(30,8.5,1,0)])
    for q in F_:                                                     # roots of the islands
        for i in range(7): a=i*.9;put(rock('#c3aad3',i),q[0]+q[2]*.55*math.cos(a),q[1]+q[3]*.5*math.sin(a)-.5,R.uniform(1.6,3),None,-5.5-R.uniform(0,2.5),tag=0)
    rainbow_();clouds(70,'#ffffff',-10,-1.2)
elif n_=='ruins':
    vin=np.where(H>1.5,.35,1);scatter([jungle(i) for i in range(3)],dn(np.where(wood>.3,1,.1)*vin),70,.55,.85,2.1,tall=5);scatter(greens,dn(vin*.6),60,.6,.95,1.8,tall=3.6);scatter([fern()],dn(one),90,.5,.9,1.3,tall=.7);scatter(FL,dn(one),70,.8,1.3,.6,tag=0);rocks(['#d2cab3','#b5ad95'],70,.3,.9)
    cl=[column(3.2),column(2.2,False),column(1.3,False)];place(cl,[(-15.5,9,1,0),(-7.5,9,1,0),(7.5,9,1,0),(15.5,9,1,0),(-37.5,7,1,0),(-25,17.4,1,0),(37.5,7,1,0),(25,17.4,1,0),(-31,-18.4,1,0),(31,-18.4,1,0),(-15.2,-18,1,0),(15.2,-18,1,0),(-5.4,-17,1,0),(5.4,-17,1,0),(-5.6,-9,1,0),(5.6,-9,1,0)],1.05)
    place([arch()],[(0,-20.8,1.1,0),(-24.5,-6.4,1.05,1.57),(24.5,-6.4,1.05,1.57)],chk=False,tag=0);place([duckstatue()],[(-6.6,5.2,.95,.4),(6.6,5.2,.95,-.4),(-39,-9.5,1,.6),(39,-9.5,1,-.6)]);floaters([pad(),pad('#4fae6d'),lotusf()],np.where(moat>.6,1.,0),22,.4,.8,1.7,-.45);clouds(44)
elif n_=='coral':
    scatter([palm()],dn(np.where(land>1.2,.9,0)),95,.6,.95,1.8,tall=5);scatter(FL,dn(np.where(land>3,1,0)),70,.9,1.3,.6,tag=0);rocks(['#f2d8c4','#ffc9b8'],24)
    cs=[coralp(1,'#ff7f8f'),coralp(2,'#ffb04d'),coralp(3,'#c58cff'),coralp(4,'#ff9fd0'),brain('#ffd0a8'),brain('#a8e0c8'),brain('#ffb3c8')];floaters(cs,np.where((H<-.9)&(L2>-7),1.,0),120,.55,1.5,1.7,-.95,mn=.5)
    shell=mk([(mat('#ffd8e2',.4,.4),ico(.5,.12*i,0,.12+.03*i,(1,.18,.6),2,RZ(-.6+.3*i))) for i in range(5)]);scatter([shell],dn(np.where(H<.8,1,0)),40,.5,.8,1.5,tag=0);place([boat(['#ffffff','#5fd0ff']),boat(['#ff8fb0','#ffffff'])],[(-10,2,1.4,.5),(12,7,1.3,2),(-50,-14,1.6,.7),(50,-16,1.6,2.5),(2,-14,1.2,.1)],z=-.5,chk=False)
elif n_=='dunes':
    scatter([cactus()],dn(np.where(oas<-6,.7,0)),70,.6,1.05,2.2,tall=2.9);scatter([palm()],dn(np.where((oas>-4.5)&(oas<-.8),1,0)),44,.6,.95,1.3,tall=5);rocks(['#e8a868','#d8915a'],46,.35,1.3);scatter(FL,dn(np.where((oas>-3.5)&(oas<-.6),1,0)),40,.9,1.3,.6,tag=0);scatter([bones()],dn(np.where(oas<-6,.5,0)),9,.8,1.1,6,tall=1)
    place([tent('#ff8a5c','#fff2d8'),tent('#5fb8c8','#fff2d8'),tent('#c98be0','#fff2d8')],[(-22,-1.8),(-33,4.4),(5,-10.5),(20,-1),(36,-13),(-4,-15.5),(16,-22),(-38,-6.6),(32,-.4)],1.05);place([column(3,False,'#f0cf9a'),column(2,False,'#f0cf9a')],[(-13,-17),(2,-22.5),(22,-15.5),(-31,-3.6)],1);clouds(40,'#fff3df')
elif n_=='maple':
    A_=[('#e8543a','#ff8a4a'),('#f0a02e','#ffc84a'),('#d94a3a','#f27a50'),('#e8c23a','#ffe06b')];mp=[maple(a,b,i) for i,(a,b) in enumerate(A_)];scatter(mp,dn(np.where(wood>.25,1,.25)),210,.65,1.05,1.6,tall=3.6);scatter([pine('#6a9a55','#86b060')],dn(one*.3),26,.6,.9,2.4,tall=4.4);rocks(['#bfa595','#a58b7d'],34)
    lf=[mk([(mat(c,.8,0),ico(.22,0,0,.05,(1,.7,.2),1))]) for c in('#e8543a','#f0a02e','#ffd84d')];scatter(lf,dn(one),260,.7,1.3,.5,tag=0);place([house('#8a4a3a'),house('#b5623a')],[(1,1.8,1,.4),(19.6,8.6,1,-.4)],z=-.6,chk=False);place([pavilion('#b5473a')],[(-30,2,1,0),(33,-1,1,.1),(-3,-21.5,1,0)]);floaters([mk([(mat('#ff9a4a',.8,0),ico(.4,0,0,0,(1,.8,.15),1))])],np.where(lake>.5,1.,0),44,.5,1,1.2,-.48);place([boat(['#ffd84d','#ff6b57'])],[(10,8,1.1,.4),(4,4.6,1,-.5)],z=-.5,chk=False);clouds(44,'#fff4e6')
elif n_=='savanna':
    scatter([acacia(i) for i in range(3)],dn(np.where(wood>.35,1,.2)),64,.7,1.15,3.0,tall=3.4);gs=mk([(mat('#cfae4a' if i%2 else '#e8cf74',.8,0),cone(.07,.01,.9+.2*(i%3),.2*math.cos(i*2.4),.2*math.sin(i*2.4),0,5,RZ(i*2.4)@RY(.25))) for i in range(8)]);scatter([gs],dn(one),260,.7,1.3,.9,tag=0);rocks(['#c98f60','#b57a50','#dba878'],60,.4,1.5)
    place([hut()],[(-38,5.6,1.1,.2),(-34,3.4,1,.8),(-41,-4,1,.4),(14,-2.4,1,.3),(17,3.6,1.1,1),(24,-4,1,.1),(-9,-15,1,.4)]);scatter([reed()],dn(np.where((riv>-3)&(riv<-1),1,0)),40,.7,1,1.2,tall=1.3);scatter([mk([(mat('#c4855a',.95,0),cone(.6,.12,1.9,0,0,0,9)),(mat('#c4855a',.95,0),cone(.3,.08,1.0,.45,.1,0,8))])],dn(one*.4),20,.7,1.2,3,tall=2)
    for x,y in((27,19.5),(31.5,17.5),(29.5,20)): put(rock('#cc8f60',int(x)),x,y,1.5) if not busy(x,y+HT(x,y)*K) else None
    clouds(42,'#fffaf0')
