# Which tiles of the game's 90x90 grid are open ground, and where duck camps can stand. A tile's place is where it appears on
# screen, so high ground needs no special drawing: K shifts a point up the picture by its height.
N=90;K=.661/.75;Q=math.sqrt(.5)
ty,tx=np.mgrid[0:N,0:N];LX=(tx-ty)*Q;LY=-(tx+ty+1-N)*Q          # tile centres in picture-plane units
def march(x,y):                                                   # height of the surface the camera sees at (x, y)
    z=np.full(np.shape(x),-9.0);done=np.zeros(np.shape(x),bool)
    for h in np.arange(9.5,-2.05,-.08):
        i=np.clip(np.round((x-xs[0])/STEP).astype(int),0,len(xs)-1);j=np.clip(np.round((y-h*K-ys[0])/STEP).astype(int),0,len(ys)-1)
        hit=~done&(H[j,i]>=h-.05);z[hit]=H[j[hit],i[hit]];done|=hit
    return z
def look(F,x,y,z):
    i=np.clip(np.round((x-xs[0])/STEP).astype(int),0,len(xs)-1);j=np.clip(np.round((y-z*K-ys[0])/STEP).astype(int),0,len(ys)-1);return F[j,i]
def survey(inner=.33):
    zs=[];sl=[]
    for dx,dy in((0,0),(inner,0),(-inner,0),(0,inner),(0,-inner)):
        x=LX+dx*Q*1.4;y=LY+dy*Q*1.4;z=march(x,y);zs.append(z);sl.append(look(SL,x,y,z))
    z=zs[0];bad=sum(((a<-.3)|(b>.72)).astype(int) for a,b in zip(zs,sl))
    t=np.where((z<-.3),1,np.where((bad>=2)|(sl[0]>.72),2,0))
    spread=np.max(zs,0)-np.min(zs,0);t[(t==0)&(spread>1.0)]=2
    return z,t
TZ,TT=survey()
def cliffs(T,Z):                                                  # neighbours at different heights with no visible cliff between them
    A=T.copy()
    for a,b in((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
        o=np.roll(np.roll(Z,-a,0),-b,1);p=np.roll(np.roll(T,-a,0),-b,1);A[(T==0)&(p%4==0)&(o-Z>.95)]=2
    return A
TT=cliffs(TT,TZ)
if NOSWIM is not None: TT[(look(NOSWIM,LX,LY,TZ)>-.5)]=2
TT[0,:]=TT[-1,:]=TT[:,0]=TT[:,-1]=np.where(TT[0,:]==0,2,TT[0,:])
ROAD=look(np.maximum(PATH,-9),LX,LY,TZ)>.05
RAMP=look(SL,LX,LY,TZ)>.22
HON=np.zeros((N,N),bool)
for a in honey: HON|=np.hypot((LX-a[0])/(a[2]+.8),(LY-a[1]-look(H,np.array(a[0]),np.array(a[1]),0)*0)/(a[3]+.8))<1
for a in honey: TT[(np.hypot((LX-a[0])/(a[2]+.1),(LY-a[1])/(a[3]+.1))<1)&(TT==0)]=1
SHORE=np.zeros((N,N),bool)
for a in SHORES: SHORE|=np.hypot(LX-a[0],LY-a[1])<a[2]
near=np.zeros((N,N),bool)
for a in SHORES: near|=np.hypot(LX-a[0],LY-a[1])<a[2]+3
BRM=np.zeros((N,N),bool)
for a in BRIDGES:
    za=HT(a[0],a[1]) if a[5] is None else a[5];zb=HT(a[2],a[3]) if a[5] is None else a[5]
    BRM|=seg((a[0],a[1]+za*K),(a[2],a[3]+zb*K),LX,LY)<a[4]*.42
def walk(ok,start):
    seen=start&ok;q=deque(map(tuple,np.argwhere(seen)))
    while q:
        y,x=q.popleft()
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            Y,X_=y+a,x+b
            if 0<=Y<N and 0<=X_<N and ok[Y,X_] and not seen[Y,X_]: seen[Y,X_]=True;q.append((Y,X_))
    return seen
def mainland(ok):                                                  # the one stretch of land that holds the most beach
    left=SHORE&ok;best=None
    while left.any():
        p=np.zeros((N,N),bool);p[tuple(np.argwhere(left)[0])]=True;w_=walk(ok,p);left&=~w_
        if best is None or w_.sum()>best.sum(): best=w_
    return best
SHORE&=TZ<1.1
REACH=mainland((TT==0)|BRM);SHORE&=REACH
FREE=(TT==0)&REACH&~ROAD&~RAMP&~HON&~near
if not OLD: FREE&=~(BRM|np.roll(BRM,1,0)|np.roll(BRM,-1,0)|np.roll(BRM,1,1)|np.roll(BRM,-1,1))        # the ends of a bridge reach a little over the bank
WOB=1+look(fbm(5,200,2),LX,LY,TZ)*1.1
def spread_from(c,free,rmax):                                     # tiles reached on foot from c on the same level
    d=np.full((N,N),99.0);d[c]=0;q=deque([c])
    while q:
        y,x=q.popleft()
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            Y,X_=y+a,x+b
            if 0<=Y<N and 0<=X_<N and free[Y,X_] and d[Y,X_]>90 and abs(TZ[Y,X_]-TZ[c])<.9:
                e=math.hypot(Y-c[0],X_-c[1])*WOB[Y,X_]
                if e<=rmax: d[Y,X_]=e;q.append((Y,X_))
    return d
def pick(center=None,taken=[],rmax=RMAX):
    best=None
    cand=[(y,x) for y in range(4,N-5) for x in range(4,N-5) if FREE2[y,x]]
    for c in cand:
        if center is not None and math.hypot(LX[c]-center[0],LY[c]-center[1])>4.5: continue
        if any(math.hypot(c[0]-a[0],c[1]-a[1])<GAP for a in taken): continue
        if not FREE2[c[0]-1:c[0]+2,c[1]-1:c[1]+2].all(): continue
        d=spread_from(c,FREE2,rmax);s=(d<=rmax);n=s.sum()-.18*(d[s]).sum()
        if best is None or n>best[0]: best=(n,c,d)
    return best
def picture(T,name):
    im=np.zeros((N,N,3),'u1');pal=[(150,205,120),(90,180,220),(140,130,120),(50,110,50),(190,130,70)]
    for k,p in enumerate(pal): im[T==k]=p
    im[(T==0)&~REACH]=(70,90,70);im[(T==0)&ROAD]=(225,205,150);im[BRM]=(190,130,70);im[(T==0)&SHORE]=(240,120,110)
    rr=np.random.RandomState(3)
    for k in range(1,10): im[(ZONE==k)&(T==0)]=(255,215,60) if k==1 else tuple(rr.randint(120,255,3))
    for c in CAMPS: im[c]=(0,0,0)
    from PIL import Image
    Image.fromarray(im).resize((720,720),0).rotate(-45,expand=True,fillcolor=(20,20,20)).resize((1018,764)).save(name)
CUT=np.zeros((N,N),bool);LANES=[]
for turn in range(12):
    FREE2=FREE&~CUT;ZONE=np.zeros((N,N),int);CAMPS=[]
    b=pick(MAIN_AT)
    if b is None: ZONE[FREE2]=2;picture(TT,'plan_'+NAME+'.png');print('!! no main camp',NAME);sys.exit()
    CAMPS.append(b[1]);ZONE[b[2]<=RMAX]=1;FREE2&=ZONE==0
    for k in range(8):
        b=pick(taken=CAMPS)
        if b is None: break
        CAMPS.append(b[1]);ZONE[b[2]<=RMAX]=k+2;FREE2&=ZONE==0
    GO=(TT==0)|BRM;OUT_=walk(GO&(ZONE==0),SHORE);bad=None                    # every camp can be attacked from ground nobody can build on
    for k in range(1,len(CAMPS)+1):
        e=ZONE==k;touch=sum((np.roll(OUT_,s,ax)&e).sum() for s in(1,-1) for ax in(0,1))
        if touch<(9 if OLD or NAME in('sky','coral','ruins') else 13): bad=k;break
    if bad is None: break
    c0=CAMPS[bad-1];prev={};q=deque(map(tuple,np.argwhere(OUT_)));[prev.setdefault(p,None) for p in q];end=None
    while q and end is None:                                                 # open a lane to it and choose the camps again
        y,x=q.popleft()
        for a,b_ in((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
            p=(y+a,x+b_)
            if p in prev or not(0<=p[0]<N and 0<=p[1]<N) or not GO[p] or (a and b_ and not(GO[y+a,x] and GO[y,x+b_])): continue
            prev[p]=(y,x);q.append(p)
            if math.hypot(p[0]-c0[0],p[1]-c0[1])<3.6 and ZONE[p]==bad: end=p;break
    if end is None: print('!! no way to',bad,c0);break
    p=end
    while p is not None and (not OUT_[p] or p==end):
        LANES.append((float(LX[p]),float(LY[p]-TZ[p]*K)));CUT[p]=True
        for a,b_ in((1,0),(0,1),(1,1)): CUT[min(N-1,p[0]+a),min(N-1,p[1]+b_)]=True
        p=prev[p]
else: print('!!',NAME,'camps still cut off')
for a in LANES: PATH=np.maximum(PATH,1.0-np.hypot(X-a[0]-.3,Y-a[1]))
WAY=np.zeros((N,N),bool);prev={};q=deque()                                # keep trees off the shortest walk from every beach to every camp
for a in SHORES:
    s0=(np.hypot(LX-a[0],LY-a[1])<a[2])&GO;prev={tuple(p):None for p in np.argwhere(s0)};q=deque(prev)
    while q:
        y,x=q.popleft()
        for i_,j_ in((1,0),(-1,0),(0,1),(0,-1)):
            p=(y+i_,x+j_)
            if p not in prev and 0<=p[0]<N and 0<=p[1]<N and GO[p] and (ZONE[p]==0 or ZONE[p]>0 and False or p in CAMPS or True): prev[p]=(y,x);q.append(p)
    for p in CAMPS:
        while p in prev and prev[p] is not None:
            for i_ in(0,1):
                for j_ in(0,1): WAY[np.clip(p[0]+i_,0,N-1),np.clip(p[1]+j_,0,N-1)]=True
            p=prev[p]
for i_ in(-2,-1,0,1,2):
    for j_ in(-2,-1,0,1,2): WAY|=np.roll(np.roll(BRM,i_,0),j_,1)
def busy(x,y):                                                    # is this picture-plane point inside a camp (or a road)?
    u,v=x/Q,-y/Q+N;a=int((v+u)/2);b=int((v-u)/2)
    return 0<=a<N and 0<=b<N and (ZONE[b,a]>0 or ROAD[b,a] or RAMP[b,a] or BRM[b,a] or CUT[b,a] or WAY[b,a] or SHORE[b,a])
la=((-(Y+H*K)/Q+N)+X/Q)/2;lb=((-(Y+H*K)/Q+N)-X/Q)/2                    # the camps on the terrain mesh, for its colours
ZW=ZONE[np.clip(lb,0,N-1).astype(int),np.clip(la,0,N-1).astype(int)]>0
print('camps',NAME,[(round(float(LX[c]),1),round(float(LY[c]),1),int((ZONE==i+1).sum()),round(float(TZ[c]),1)) for i,c in enumerate(CAMPS)],'open',int((TT==0).sum()))
if len(sys.argv)>5 and sys.argv[5]=='plan': picture(TT,'plan_'+NAME+'.png');sys.exit()
