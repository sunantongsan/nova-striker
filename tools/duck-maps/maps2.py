def lvl(h,d,z,w=.42): return h+(z-h)*SM(d,w)*(z>h)
def ramp(h,p,q,z0,z1,w):
    dx,dy=q[0]-p[0],q[1]-p[1];L=math.hypot(dx,dy);t=((X-p[0])*dx+(Y-p[1])*dy)/L;e=np.abs((X-p[0])*-dy+(Y-p[1])*dx)/L
    return mix(h,z0+(z1-z0)*np.clip(t/L,0,1),SM(w-e,.45)*SM(t+.2,.4)*SM(L-t+.2,.4))
FLc=['#ff8fb0','#ffd84d','#ffffff','#b79bff'];FL=[flower(k) for k in FLc]
def fork(c,r): return ('u_fork_pot',180,192,21,c,r,1.7)
def slg(c,r): return ('u_sling_pot',180,192,21,c,r,1.7)
COL=('home_colonel',78,108,16,0,5,2.6)
def base(L):
    for n,x,y in L: ITEMS.append((n,x,y)); KEEP.append((x,y,3.0 if n in('hq','camp','nest') else 2.5))
def squad(L):
    for n,x,y in L: ITEMS.append((n,x,y)); KEEP.append((x,y,1.5))
ITEMS=[];KEEPM=None;WK=None;BEACH=None
if NAME=='bay':
    BRIDGES=[(1.5,-19.5,21,-13.5,3,.35),(-26,-14,-9,-19.5,3,.35),(-7.5,-24.5,-15,-28.3,2.8,.35)]
    MAIN_AT=(30,16);SHORES=[(-33,-17,6.5),(-19,-30,5.5)]
    land=U(blob(-22,14,21,15,20),blob(4,24,20,11,-5),blob(27,8,17,17,60),blob(30,-14,12,13,0),blob(-32,-8,11,14,10),blob(-3,-20,11,9,0),blob(-20,-30,8,6,0),blob(47,28,6,5,0),blob(-48,24,5,4,0))
    H=-3+SM(land,2.0)*3+np.clip(land-1.5,0,3)*.05
    p1=U(blob(27,8,13,11,50),blob(15,25,10,7,0));p2=blob(31,12,8,7,40);p3=U(blob(-24,18,11,8.5,15));p4=blob(-34,-4,7,8.5,0)
    H=lvl(H,p1,3);H=lvl(H,p2,5.6);H=lvl(H,p3,2.8);H=lvl(H,p4,2.4)
    H=ramp(H,(3,22),(11,24),0.2,3,2.0);H=ramp(H,(32,-7),(30,2),.2,3,2.1);H=ramp(H,(19,11),(25,11),3,5.6,1.8);H=ramp(H,(-10,12),(-17,16),.2,2.8,2);H=ramp(H,(-20.5,2),(-29,-1),.2,2.4,2.2)
    PATH=U(line([(-27,-17),(-21.5,-9),(-19,2),(-11,10),(0,20),(11,24),(18,17),(21,11),(30,3),(32,-8),(30,-16)],1.1),line([(-12,11),(-20,17)],1),line([(-19,2),(-29,-1)],1),line([(-10,-19.5),(-4,-18.2),(2.5,-19.3)],1.2),line([(-8,-24.5),(-5.5,-19)],1.1),line([(19,-13.8),(26,-15),(31,-9)],1.1));BEACH=2.2-land;BEACH=np.where(H>1.3,-3,BEACH)
    MAPS_OUT=dict(g1='#7cc558',g2='#9bd667',path='#ecd09a',sand='#f8e3ae',r1='#c9a889',r2='#a98668',water=('#59d3d8','#2ba3d0'))
    honey=[(-3,24.5,2.6,1.7),(-29,8.5,2.4,1.6),(33,-18,2.4,1.7),(-30,-20,2.0,1.3)]
    f=dict(land=land)
elif NAME=='pass':
    BRIDGES=[(-13,3,-2.6,3.2,3.4,None),(-3.4,-12.6,6.2,-12,3.2,None)]
    MAIN_AT=(27.5,23.5);SHORES=[(-42,2,8),(-16,-28,6)]
    land=U(blob(-24,10,24,18,15),blob(12,16,27,15,-10),blob(24,-10,20,15,10),blob(-14,-16,22,13,-10),blob(2,-6,16,14,0),blob(38,10,10,12,0));H=-9+SM(land,.8)*9
    riv=line([(-9,30),(-7,18),(-12,8),(-3,-2),(3,-10),(-2,-20),(4,-36)],2.0,True)
    a=U(blob(23,14,15,9,-12),blob(36,8,8,8,0));b=blob(27,17,8,5.5,-10);c=U(blob(-30,16,12,8,20),blob(-18,24,8,6,0));d=blob(-33,19,6,4.5,0);e=U(blob(22,-14,11,6,15));g=blob(-22,-15,10,5.5,-12)
    H=lvl(H,a,3.4);H=lvl(H,b,6.8);H=lvl(H,c,3.6);H=lvl(H,d,7);H=lvl(H,e,3);H=lvl(H,g,3)
    H=mix(H,-1.5,SM(riv,.7)*SM(land-.1,.6))
    H=ramp(H,(5,4),(13,9),.1,3.4,2.1);H=ramp(H,(39,-6),(37,2),.1,3.4,2);H=ramp(H,(14.5,14.5),(23.5,17),3.4,6.8,1.9);H=ramp(H,(-12.5,6.5),(-23,14.5),.1,3.6,2.1);H=ramp(H,(-21,18.5),(-30,19),3.6,7,1.8);H=ramp(H,(9,-10),(15,-13),.1,3,1.9);H=ramp(H,(-9,-10),(-15,-13),.1,3,1.9)
    PATH=np.where(riv>-.6,-3,U(line([(-44,2),(-30,-1),(-18,3),(-8,3),(4,3),(16,-1),(30,-3),(44,-4)],1.3,True),line([(3,3),(13,9),(18,16)],1.1),line([(-15,7),(-22,13),(-25,19)],1),line([(30,-3),(38,-5),(37,3)],1),line([(-18,2),(-9,-10),(-16,-14)],1),line([(4,3),(9,-10),(16,-13)],1)))
    KEEPM=land>-1.6;WK=(riv>-1.8)&(land>-.15)
    MAPS_OUT=dict(g1='#6fbd5b',g2='#93cf62',g3='#c9e58a',hi=5.4,path='#e2c48f',r1='#b9a99a',r2='#8f8791',water=('#7fdcf0','#4bb6e2'),sky='#cfeaf7')
    honey=[(-37,-3,2.5,1.6),(16,-5.3,2.3,1.3),(-7.5,-22.5,2.0,1.3),(31,-20.5,2.2,1.4)]
elif NAME=='canyon':
    BRIDGES=[]
    MAIN_AT=(-31,24);SHORES=[(43,-7,8),(-4,-27,6)]
    land=U(blob(-20,8,28,20,10),blob(18,6,28,20,-15),blob(0,-16,30,13,5),blob(36,-10,12,10,0));H=-9+SM(land,.8)*9
    a=U(blob(-29,15,14,9.5,15),blob(-22,9,6,6,0));b=blob(-30,17,9.5,6.4,15);c=blob(-2,19,8,5,0);d=U(blob(24,15,11,6,-25),blob(35,4,6,8,0));e=blob(26,16.5,6,3.6,-20);f=blob(-19,-12,8,5,-20);g=blob(5,-19,9,4.5,10);h=blob(27,-9,6.5,4.6,20);k=blob(5,2.5,2.2,3,0);l=blob(-40,-3,4,4,0)
    for q,z in((a,3.6),(b,6.8),(c,5.2),(d,3.6),(e,6.6),(f,4.4),(g,3.2),(h,4.6),(k,6),(l,5.4)): H=lvl(H,q,z)
    oas=blob(13,-4.5,5.6,3.6,10);H=mix(H,-1.4,SM(oas,.8))
    H=ramp(H,(-12,1),(-19,6.5),.1,3.6,2);H=ramp(H,(-20.5,9),(-28,16.5),3.6,6.8,1.8);H=ramp(H,(12,8),(18,13),.1,3.6,2);H=ramp(H,(40,-7),(37,1),.1,3.6,1.9);H=ramp(H,(-4,-13),(3,-18),.1,3.2,1.9);H=ramp(H,(10.5,8.5),(1,18),.1,5.2,2);H=ramp(H,(-9,-5),(-19,-11.5),.1,4.4,2);H=ramp(H,(16.5,-12.5),(27,-9),.1,4.6,2)
    PATH=np.where(oas>-1,-3,U(line([(-46,6),(-34,4),(-26,-1),(-12,0),(0,8),(12,8),(20,2),(32,-3),(44,-6)],1.4,True),line([(-12,0),(-8,-10),(-3,-14),(14,-12),(22,-3)],1.1,True),line([(-12,1),(-20,7),(-25,12)],1)))
    KEEPM=land>-1.6;WK=oas>-2;BEACH=np.where(H<1,oas+3.0,-3)
    MAPS_OUT=dict(g1='#f3cf8e',g2='#f9dfa6',g3='#f6c98a',hi=5,path='#fbeac2',sand='#a5d36c',r1='#e29a62',r2='#c97648',water=('#6fe0d8','#36b5cf'),sky='#fbe7c8')
    honey=[(-29,-5.5,2.4,1.5),(10,16.5,2.2,1.4),(20,-15,2.4,1.5),(33,-15.5,2.2,1.3)]
fbm9=fbm(8,140)
if NAME=='paddy':
    BRIDGES=[(-8.2,-3.8,-.5,1.2,3.4,None),(5.4,-14,11.4,-7.6,3.2,None)]
    MAIN_AT=(20,20);SHORES=[(-42,-6,8),(4,-27,6)]
    hill=U(blob(16,12,30,20,-10)*.95,blob(-26,6,18,18,20)*.8,blob(28,-10,14,12,0)*.7);land=U(blob(-14,4,32,22,5),blob(20,4,28,22,-8),blob(4,-18,28,11,0),blob(33,-13,13,11,0));H0=-9+SM(land,.8)*9
    tz=np.clip(hill*.62+fbm(14,90)*2.2,0,6.9);q=2.3;k=np.floor(tz/q);fr=tz/q-k;H=H0+np.where(land>-1,(k+SM(fr-.93,.07)),0)*q*SM(land-1.5,1.2)
    riv=line([(-34,28),(-20,14),(-10,2),(-2,-6),(8,-10),(18,-20),(24,-36)],2.3,True);H=np.where(riv>-6,np.minimum(H,np.maximum(0,(-riv-1.2)*.9)*1.0+0),H);H=mix(H,-1.5,SM(riv,.7)*SM(land-.1,.6))
    for (a,b,c_,d_,e_) in [(-28,8,9,6.5,4.6),(33,2,9,6.5,2.3),(-3,13,8,6,2.3),(19,13.5,11,7.5,6.9)]: H=mix(H,e_,SM(blob(a,b,c_,d_),.35)*SM(-riv-2.2,.4))
    H=ramp(H,(1,3.2),(-3,10),.1,2.3,1.9)
    for (p,r,z0,z1) in [((2,2),(15,11),.1,None),((-15,-1),(-27,7.5),.1,None),((29,-12),(32,-2),.1,None)]:
        z1=float(H[int((r[1]-ys[0])/STEP),int((r[0]-xs[0])/STEP)]);H=ramp(H,p,r,z0,z1,1.8)
    PATH=np.where(riv>-.6,-3,U(line([(-6,0) ,(2,2),(12,10),(18,13)],1.1),line([(-44,-6),(-30,-6),(-16,0),(-8,-1.5)],1.2,True),line([(4,-3),(14,-6),(27,-13),(32,-2)],1.1),line([(-15,-1),(-27,7.5)],1.1),line([(-10,-12),(-2,-14),(4,-16)],1)))
    KEEPM=land>-1.6;WK=(riv>-1.8)&(land>-.15)
    MAPS_OUT=dict(g1='#8fd06a',g2='#aede74',path='#e8c98e',r1='#b98a55',r2='#96693d',water=('#7fd8cf','#48b0b5'),sky='#d8f0e4')
    honey=[(-34,-10,2.4,1.5),(38,-13,2.3,1.4),(-6,-17,2.4,1.5)]
gx=np.gradient(H,STEP);SL=np.hypot(*gx);F0=((H>-.05)&(SL<.45)&(PATH<-1.2)).astype('f')
for h_ in honey: KEEP.append((h_[0],h_[1],h_[2]+1.6))
RMAX,GAP=6.9,8.6
exec(open('camps.py').read())
F0=((H>-.05)&(SL<.45)&(PATH<-1.2)).astype('f')
wood=SM(fbm(7,120)-.03,.07);dn=lambda a:F0*a
def rocks(h,n,s0=.35,s1=.9): scatter([rock(h,i) for i in range(4)],dn(np.ones(X.shape)),n,s0,s1,2,tall=1)
def clouds(n,c='#ffffff'):
    pf=mk([(mat(c,.9,0,.2),ico(r_,x_,y_,z_,(1.2,1,.6),3)) for x_,y_,z_,r_ in((0,0,0,2.2),(2.3,.3,-.2,1.7),(-2.3,.2,-.2,1.6),(1,1,.5,1.6),(-1,-.6,.2,1.7),(3.9,0,-.4,1),(-3.8,.1,-.4,.9))])
    k=0
    while k<n:
        x=R.uniform(-58,58);y=R.uniform(-44,48)
        if at(land,x,y)<-3.0: put(pf,x,y,R.uniform(.7,1.7),R.uniform(-.3,.3),-8.5+R.uniform(-1,1),tag=0);k+=1
    g=bpy.data.meshes.new('f');g.from_pydata([(-200,-200,-14),(200,-200,-14),(200,200,-14),(-200,200,-14)],[],[(0,1,2,3)]);g.materials.append(mat(MAPS_OUT['sky'],1,0));o=bpy.data.objects.new('f',g);C.objects.link(o)
if NAME=='bay':
    scatter([palm()],dn(np.where((H<1)&(land<6),1.0,np.maximum(wood*.8,.12))),120,.6,.95,1.6,tall=5);scatter([tree('#5cb24b','#77c653',i) for i in range(3)],dn(np.where(land>3,np.maximum(wood,.3),0)),130,.65,1.05,1.5,tall=3.6);rocks('#c4ab92',22);scatter(FL,dn(np.where(land>3,.6,0)),130,.8,1.3,.6,tag=0)
    for x,y,s in((-46,2,3.4),(-49,-.5,2.2),(10,-30,3),(13,-32,1.9),(46,-28,2.6),(8,3,2.2),(10,1.5,1.4),(-10,38,2.4),(52,8,2.2)): put(rock('#b99a80',int(x)),x,y,s,z=-.4)
    for b_ in BRIDGES: bridge(*b_)
    put(boat(['#ff6b57','#ffd84d','#7cc84a']),1,4,1.6,.4,-.45);put(boat(['#ffd84d','#ff9130']),-7,-6,1.6,-.5,-.45);put(boat(['#7cc84a','#ff6b57']),-46,-26,1.7,.6,-.45)
elif NAME=='pass':
    scatter([pine('#3f9a58','#53ad62'),pine('#4aa55a','#63ba63')],dn(np.where(wood>.35,1,.22)),260,.65,1.05,1.4,tall=4.4);rocks('#a9a3a6',45,.4,1.2);scatter(FL,dn(np.ones(X.shape)),110,.8,1.3,.6,tag=0)
    [bridge(*b_) for b_ in BRIDGES];clouds(48)
    fm=mat('#e9fbff',.3,.3);
elif NAME=='canyon':
    scatter([cactus()],dn(np.where(oas<-5,.8,0)),110,.6,1.1,1.7,tall=2.9);scatter([palm()],dn(np.where((oas>-4.2)&(oas<-.8),1,0)),34,.6,.95,1.2,tall=5);rocks('#d9935f',60,.35,1.3);scatter(FL,dn(np.where((oas>-3.5)&(oas<-.6),1,0)),40,.9,1.3,.6,tag=0);clouds(42,'#fff6e6')
else:
    rice=mk([(mat('#6cc04a' if i%2 else '#a6dc5a',.7,0),cone(.10,.01,.75,.24*math.cos(i*1.1)*(i>0),.24*math.sin(i*1.1)*(i>0),0,5,Matrix.Rotation(.18*(i%3-1),4,'X'))) for i in range(6)])
    n_=0
    for yy in np.arange(-30,34,1.0):
        for xx in np.arange(-46,46,1.0):
            x=xx+(.5 if int(yy)%2 else 0);y=float(yy)
            if at(F0,x,y)>.5 and at(fbm9,x,y)>-.04 and at(hill,x,y)>.8 and all((x-a)**2+(y-b)**2>c*c*.8 for a,b,c in KEEP) and not busy(x,y+HT(x,y)*K) and not busy(x,y+HT(x,y)*K+.8): put(rice,x,y,1.0,tag=0);n_+=1
    scatter([palm(True)],dn(np.where(fbm9<-.02,1,.2)),40,.75,1.1,2.3,tall=6);scatter([tree('#5cb24b','#7ccb58',i) for i in range(3)],dn(np.where(fbm9<-.03,1,.25)),110,.7,1.05,1.6,tall=3.6);scatter(FL,dn(np.where(fbm9<0,1,0)),90,.9,1.3,.6,tag=0)
    for x,y,rf,rz in((-13.8,5.5,'#e2683f',.7),(-17.5,9.5,'#3f9fa8',.7),(5.2,-7.2,'#e2683f',-.3),(16.5,-18.2,'#d94f56',-.7),(-5,-9.8,'#3f9fa8',-.6),(-22,18.8,'#e2683f',.8)): busy(x,y) or put(house(rf),x,y,1.05,rz,-.6)
    for x,y,rz,cc in((-9.2,1.8,-.9,['#ff6b57','#ffd84d']),(1.2,-7.8,-.4,['#7cc84a','#ff9130']),(-19,13.2,-.8,['#ffd84d','#ff8fb0']),(20,-23,-.9,['#ff9130','#7cc84a'])): put(boat(cc),x,y,.95,rz,-.45)
    [bridge(*b_) for b_ in BRIDGES];clouds(44)
