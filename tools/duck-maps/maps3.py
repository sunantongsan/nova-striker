# Sixteen more maps. Same rules as maps2.py: H is the ground, WK where water is seen, PATH the roads, SHORES the landing places.
def lvl(h,d,z,w=.42): return h+(z-h)*SM(d,w)*(z>h)
def dig(h,d,z,w=.6): return h+(z-h)*SM(d,w)*(z<h)
def ramp(h,p,q,z0,z1,w=2):
    dx,dy=q[0]-p[0],q[1]-p[1];L=math.hypot(dx,dy);t=((X-p[0])*dx+(Y-p[1])*dy)/L;e=np.abs((X-p[0])*-dy+(Y-p[1])*dx)/L
    return mix(h,z0+(z1-z0)*np.clip(t/L,0,1),SM(w-e,.45)*SM(t+.2,.4)*SM(L-t+.2,.4))
def rect(cx,cy,w,h,rot=0,r=1.2):
    x=X-cx;y=Y-cy;c,s=math.cos(math.radians(rot)),math.sin(math.radians(rot));a=np.abs(x*c+y*s)-w/2+r;b=np.abs(-x*s+y*c)-h/2+r
    return r-(np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0))
def road(*ls,w=1.15): return U(*[line(l,w,True) for l in ls])
def emat(h,e):
    k=('e',h,e)
    if k not in M: m=bpy.data.materials.new(h);m.use_nodes=True;I=m.node_tree.nodes['Principled BSDF'].inputs;c=list(lin(h))+[1];I['Base Color'].default_value=c;I['Emission Color'].default_value=c;I['Emission Strength'].default_value=e;M[k]=m
    return M[k]
FLc=['#ff8fb0','#ffd84d','#ffffff','#b79bff'];FL=[flower(k) for k in FLc]
KEEPM=None;WK=None;BEACH=None;BRIDGES=[];fbm9=fbm(8,140);LAVAZ=0;ITEMS=[]
def sea(L,w=2.0,up=.05): return -3+SM(L,w)*3+np.clip(L-1.5,0,3)*up
def cliff(L): return -9+SM(L,.8)*9
WARM='#59d3d8','#2ba3d0'
# ---------------------------------------------------------------- 1  volcano island: a ring of black sand and grass round a burning mountain
if NAME=='volcano':
    MAIN_AT=(31,22);SHORES=[(-37,-16,6.5),(6,-29,6),(44,-10,5.5)]
    land=U(blob(0,2,43,27,5),blob(30,14,18,14,20),blob(-32,-10,15,13,0),blob(6,-22,17,9,0),blob(38,-10,11,10,0),blob(-34,18,12,10,0));H=sea(land)
    cone_=blob(-3,5,16,12.5,10);H=np.maximum(H,np.where(cone_>0,np.minimum(cone_*1.5,9.0),-9)+np.where(cone_>0,.2,0)*0)
    crater=blob(-3,5.5,5.6,4.2,10);H=dig(H,crater,6.3,.5)
    flow=U(line([(1,1.2),(4,-4),(3,-10),(8,-14)],1.5,True),line([(-9,9),(-15,13),(-20,20),(-19,30)],1.5,True));H=np.where(flow>-1.0,H-SM(flow,.7)*(.9+0*H),H)
    p1=U(blob(28,15,14,11,20));p2=blob(31,17,8.5,6.5,10);p3=blob(-31,-6,11,8,0);p4=blob(-32,18,9,7,0);p5=blob(20,-14,9,6,0)
    for q,z in((p1,3),(p2,6),(p3,3),(p4,3.4),(p5,2.6)): H=lvl(H,q,z)
    H=ramp(H,(15,3),(20,10),.2,3);H=ramp(H,(39,-3),(36,7),.2,3);H=ramp(H,(18,12.5),(28,16.5),3,6,2.1);H=ramp(H,(-21,-16),(-27,-10),.2,3);H=ramp(H,(-22,4),(-29,-1),.2,3);H=ramp(H,(-33,8),(-32.5,15),.2,3.4);H=ramp(H,(10,-22),(17,-16),.2,2.6);H=ramp(H,(27,-7),(22,-11.5),.2,2.6)
    LZ_=np.where(crater>-.6,6.75,np.maximum(H+.25,-.4));LAVAZ=LZ_+.5;NOSWIM=np.maximum(crater+.2,np.where(land>1.2,flow,-9))
    H=np.where((flow>-1.6)&(cone_<-.5)&(land>1),np.minimum(H,.12+0*H)-SM(flow,.7)*.4,H);LAVAZ=np.where(crater>-.6,6.9,H+.32)+.5
    BRIDGES=[(-1.5,-12,7.5,-9.3,3,.3),(-23.5,24.5,-14.5,22.5,3,.3)]
    PATH=np.where(flow>-1.2,-3,road([(-37,-16),(-24,-18),(-10,-15),(-1,-12),(8,-9),(14,1),(20,10),(27,15)],[(6,-29),(3,-20),(-6,-15)],[(8,-9),(22,-5),(34,-6),(44,-10)],[(-24,-18),(-22,-6),(-24,5),(-33,8),(-34,14)],[(-13,22.5),(0,22),(14,18)]))
    BEACH=np.where(H>1.3,-3,2.4-land);honey=[(12,24.5,2.4,1.5),(-15,-9.5,2.2,1.4),(33,-15,2.0,1.3)]
    MAPS_OUT=dict(g1='#86c35c',g2='#a9d56a',path='#d9b592',sand='#8c7f8b',r1='#9a7f7c',r2='#7c676c',water=WARM,lava=('#ff5a1e','#ffd23a'),glow=1.5,sunc=(1,.9,.76))
# ---------------------------------------------------------------- 2  broken ice sheet
elif NAME=='floe':
    MAIN_AT=(24,21);SHORES=[(-42,-1,7),(-8,-26,6.5),(42,-13,7)]
    F_=[(-37,0,12,11,10),(-22,17,13,10,-15),(-14,-7,12,9,20),(-8,-24,12,7,0),(3,10,12,9,10),(23,18,17,12,-10),(14,-9,11,8,-20),(34,-13,14,9,15),(42,8,9,8,0),(-38,21,7,6,0),(3,27,8,5,0),(17,-25,8,5,0)]
    land=U(*[blob(*q) for q in F_]);cr_=np.abs(np.sin(WX*.42+fbm(7,300)*9)*np.cos(WY*.5+fbm(7,310)*9));H=-3+SM(land,.7)*3+np.clip(land-1,0,3)*.04
    a=blob(24,19,11,7.5,-10);b=blob(-22,18,8,6,-15);c=blob(-37,2,6.5,6,0);d=blob(35,-13,7.5,5.4,15);
    for q,z in((a,3),(b,2.6),(c,2.4),(d,2.4)): H=lvl(H,q,z,.35)
    H=ramp(H,(11,12),(18,16.5),.1,3);H=ramp(H,(-12,12),(-18.5,16),.1,2.6);H=ramp(H,(-29,-4),(-34,0),.1,2.4,1.9);H=ramp(H,(26,-9.5),(31,-12),.1,2.4,1.9);H=ramp(H,(37,17),(29,20),.1,3,1.9)
    BRIDGES=[(-28.5,-3,-23.5,-6,3,.25),(-31,7,-29,12,3,.25),(-12.5,1,-15.5,9.5,3,.25),(-12,-15,-11.5,-19,3,.25),(-5.5,-4,-1,3.5,3,.25),(4.5,-7.5,-4,-7,3,.25),(6,2.5,10.5,-2.5,3,.25),(24.5,-11,20.5,-9.5,3,.25),(38,-5.5,40,1.5,3,.25),(36,11,34.5,13,3,.25),(3,19,3,22.5,2.8,.25),(1.5,-23.5,10.5,-24.5,2.8,.25),(16,-16,17,-20.5,2.8,.25),(-35,10,-36.5,15.5,2.6,.25)]
    PATH=road([(-42,-2),(-30,-4)],[(-20,-6),(-12,-6),(-6,-4)],[(0,5),(6,9),(13,13),(22,17)],[(12,-4),(16,-9),(24,-11)],[(34,-10),(39,-5)],w=.9);BEACH=None
    honey=[(-13,-10.5,2.0,1.3),(6,12.5,1.9,1.2),(12,-11.5,1.9,1.2)]
    MAPS_OUT=dict(g1='#eef6fb',g2='#ffffff',path='#cfe2ee',r1='#a9d8ee',r2='#7fc0e0',water=('#6fcbe4','#2c8ec4'),grain=.05,amb=(.66,.82,1),ambs=.55,sun=3.0,sunc=(1,.95,.88))
# ---------------------------------------------------------------- 3  snow village at dusk, round a lake that never froze
elif NAME=='snowtown':
    MAIN_AT=(27,25);SHORES=[(-43,-4,7.5),(4,-27,6),(44,-8,6)]
    land=U(blob(-18,6,32,24,5),blob(18,8,32,23,-8),blob(0,-14,34,14,0),blob(38,-8,12,12,0));H=cliff(land)
    lake=U(blob(-3,-3,12,7,15),line([(-3,-3),(-8,8),(-6,20),(-10,34)],2.2,True));H=dig(H,lake,-1.5,.7)
    a=blob(24,17,15,9.5,-8);b=blob(27,20,8,5.4,-8);c=blob(-28,17,12,8,15);d=blob(-30,20,6,4.4,10);e=blob(27,-13,9,5.6,10);f=blob(-24,-14,10,5.6,-8)
    for q,z in((a,3.2),(b,6.2),(c,3.2),(d,6.2),(e,3),(f,3)): H=lvl(H,q,z)
    H=ramp(H,(9,8),(15.5,13),.1,3.2);H=ramp(H,(37,3),(33,11),.1,3.2);H=ramp(H,(17,17),(24,20.5),3.2,6.2,1.9);H=ramp(H,(-17,7),(-23,13),.1,3.2);H=ramp(H,(-21,18.5),(-28,20.5),3.2,6.2,1.8);H=ramp(H,(16,-8),(22,-11.5),.1,3);H=ramp(H,(-13,-10),(-19,-13),.1,3)
    BRIDGES=[(-14,6.5,-2.5,8.6,3.4,.3)]
    PATH=np.where(lake>-1,-3,road([(-43,-4),(-30,0),(-18,6),(-14,6.5)],[(-2,8.6),(8,8),(14,12),(20,15)],[(-18,5),(-15,-7),(-3,-13),(10,-10),(24,-5),(44,-8)],[(4,-27),(2,-19),(-1,-13)],[(24,-5),(36,1),(34,9)]))
    KEEPM=1;WK=lake>-2;honey=[(-37,-9,2.2,1.4),(9,18.5,2.0,1.3),(14,-20,2.2,1.4)]
    MAPS_OUT=dict(g1='#dfe9f8',g2='#f3f8ff',path='#c9cfe6',r1='#a3a4c4',r2='#8587ae',water=('#7bb7e6','#4a7fc8'),sky='#a9b6e4',grain=.06,amb=(.56,.66,1),ambs=.8,sun=2.1,sunc=(1,.80,.66),soft=.2)
# ---------------------------------------------------------------- 4  rain forest: a river falls through three shelves
elif NAME=='jungle':
    MAIN_AT=(-28,25);SHORES=[(43,-4,7),(-10,-28,6.5),(-44,-10,6)]
    land=U(blob(-20,10,31,22,8),blob(20,8,31,22,-6),blob(0,-12,38,16,0),blob(-38,-8,12,11,0),blob(38,-6,12,11,0));H=cliff(land)
    a=U(blob(-24,16,18,10,8));b=blob(-28,20,10,6,5);c=U(blob(18,17,16,9,-8));d=blob(21,20,8.5,5.2,-5);e=blob(28,-11,9,6,10);f=blob(-23,-11,9,5.6,-10)
    for q,z in((a,3.2),(b,6.4),(c,3.4),(d,6.6),(e,3),(f,3)): H=lvl(H,q,z)
    riv=line([(-2,34),(-4,20),(1,9),(-3,0),(4,-9),(1,-20),(6,-36)],2.3,True);pool=blob(0,1,7,4.6,0);H=dig(H,U(riv,pool),-1.5,.7)
    H=ramp(H,(-9,4),(-15,10.5),.1,3.2);H=ramp(H,(-38,4),(-35,12),.1,3.2);H=ramp(H,(-18,17),(-25,20.5),3.2,6.4,1.8);H=ramp(H,(10,4),(15,11),.1,3.4);H=ramp(H,(36,4),(31,11.5),.1,3.4);H=ramp(H,(11,18),(18,20.5),3.4,6.6,1.8);H=ramp(H,(17,-7),(23,-10),.1,3);H=ramp(H,(-12,-7),(-18,-10),.1,3)
    BRIDGES=[(-8.5,-4.5,2.5,-5,3.4,.3),(-4,-16,7.5,-16.5,3.2,.3),(-9.5,17.5,3,17.5,3,3.5)]
    PATH=np.where(U(riv,pool)>-1,-3,road([(43,-4),(30,-3),(16,-4),(3,-5)],[(-8,-4.5),(-14,1),(-9,5)],[(-14,1),(-28,-1),(-44,-10)],[(-28,-1),(-38,4)],[(-10,-28),(-7,-20),(-5,-16)],[(8,-16),(14,-9)],[(14,-3),(10,4)]))
    KEEPM=1;WK=U(riv,pool)>-2;honey=[(-35,-15.5,2.1,1.3),(14,-20,2.2,1.4),(36,-14,1.9,1.2)]
    MAPS_OUT=dict(g1='#4fae4d',g2='#79c95a',path='#c9a06c',r1='#8c8a72',r2='#6d705c',water=('#6fdcc8','#2f9fae'),sky='#cdeee0',amb=(.72,.92,.88),ambs=.7,sun=2.9,sunc=(1,.95,.8),falls=1)
exec(open('maps3b.py').read()) if not 'H' in globals() else None
if KEEPM is 1: KEEPM=H>-8.6
gx=np.gradient(H,STEP);SL=np.hypot(*gx);F0=((H>-.05)&(SL<.45)&(PATH<-1.2)).astype('f')
for h_ in honey: KEEP.append((h_[0],h_[1],h_[2]+1.6))
RMAX,GAP=6.9,8.6
exec(open('camps.py').read())
F0=((H>-.05)&(SL<.45)&(PATH<-1.2)).astype('f')
wood=SM(fbm(7,120)-.03,.07);dn=lambda a:F0*a
exec(open('deco3.py').read())
