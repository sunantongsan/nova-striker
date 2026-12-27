W,HH=int(round(104*PX)),int(round(64*PX))
if len(sys.argv)<=5 or sys.argv[5]!='pic':                                  # what the camera sees at every tile, trees and houses included
    for o in SOFT: o.hide_viewport=True
    dg=bpy.context.evaluated_depsgraph_get();dg.update()
    G=TT.copy();hit3=np.zeros((N,N),int)
    for y in range(1,N-1):
        for x in range(1,N-1):
            if TT[y,x]==1 and not BRM[y,x] and NAME=='bay' and False: continue
            c4=0
            for dx,dy in((0,0),(.3,.3),(.3,-.3),(-.3,.3),(-.3,-.3)):
                o0=Vector((LX[y,x]+dx,LY[y,x]+dy,0))+D*60;ok,loc,nor,idx,ob,mm=S.ray_cast(dg,o0,-D)
                g=TAG.get(ob.name,-1) if ok else -1
                if g==4: c4+=1
                elif g>0: hit3[y,x]+=1
            if c4>=2 or BRM[y,x] and TT[y,x]: G[y,x]=4
            elif hit3[y,x]>=2 and G[y,x]==0: G[y,x]=3
            elif G[y,x]==0 and TT[y,x]==0: G[y,x]=0
    for o in SOFT: o.hide_viewport=False
    ok=(G==0)|(G==4);seen=mainland(ok);SHORE&=seen
    G[(G==4)&~seen]=1
    ZZ=np.where((G==0),ZONE,0);LAND=SHORE&seen&(G==0)&(ZZ==0)
    if not OLD:                                                              # the two smallest camps come last
        o_=sorted(range(2,len(CAMPS)+1),key=lambda k:-int((ZZ==k).sum()));Z2=np.where(ZZ==1,1,0)
        for i,k in enumerate(o_): Z2[ZZ==k]=i+2
        ZZ=Z2;CAMPS=[CAMPS[0]]+[CAMPS[k-1] for k in o_]
    HI=np.where(TZ>=5,2,np.where(TZ>=1.8,1,0))*(G==0)
    out_=walk(ok&(ZZ==0),SHORE)
    for k in range(1,10):
        e=ZZ==k;t_=sum((np.roll(out_,s_,ax)&e).sum() for s_ in(1,-1) for ax in(0,1))
        print(NAME,'camp',k,'tiles',int(e.sum()),'reached',int((e&seen).sum()),'open edge',int(t_))
    def rle(A,ch):
        s='';f=A.ravel();i=0
        d='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
        while i<len(f):
            j=i
            while j<len(f) and f[j]==f[i]: j+=1
            n=j-i;b=''
            while n: b=d[n%36]+b;n//=36
            s+=ch[f[i]]+b;i=j
        return s
    poles=[]
    for k,c in enumerate(CAMPS[1:]):                                          # the lamp stands behind its camp, never where a building could go
        best=None
        for y in range(2,N-2):
            for x in range(2,N-2):
                if G[y,x]!=0 or ZZ[y,x]: continue
                e=math.hypot(x+.5-(c[1]-2.6),y+.5-(c[0]-2.6))+(3 if LAND[y,x] or ROAD[y,x] or CUT[y,x] else 0)
                if best is None or e<best[0]: best=(e,[x+.5,y+.5])
        poles.append(best[1])
    posts=[];road=np.argwhere((G==0)&(ZZ==0)&out_&~LAND)
    m0=CAMPS[0];dist=walk_d=np.full((N,N),-1);q=deque(map(tuple,np.argwhere(LAND)));
    for p in q: dist[p]=0
    while q:
        y,x=q.popleft()
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            if ok[y+a,x+b] and dist[y+a,x+b]<0: dist[y+a,x+b]=dist[y,x]+1;q.append((y+a,x+b))
    far=dist.max();order=sorted(map(tuple,road),key=lambda p:abs(math.hypot(p[0]-m0[0],p[1]-m0[1])-9)+(0 if ROAD[p] else 4))
    for far_,gap_ in((14,6),(9,4.5),(6,3)):                                   # default guard squads: on the roads that lead to the house
      for p in order:
        if len(posts)==5: break
        if dist[p]>far_ and all(G[p[0]+a,p[1]+b]==0 for a in(-1,0,1) for b in(-1,0,1)) and all(math.hypot(p[0]-a[0],p[1]-a[1])>gap_ for a in posts): posts.append(p)
    mn=CAMPS[0]
    VO=((G==1)&(TZ<-2.5)&(KEEPM is not None)).astype(int)                      # thin air beyond the cliffs: drawn like water in the grid, but nothing swims there
    js=dict(name=NAME,size=N,main=dict(x=int(mn[1])+.5,y=int(mn[0])+.5,half=4),points=[[int(c[1])+.5,int(c[0])+.5] for c in CAMPS[1:]],poles=poles,
        posts=[[int(p[1])+.5,int(p[0])+.5] for p in posts],ground=rle(G,'abcde'),camps=rle(np.where(LAND,10,ZZ),'abcdefghijz'),high=rle(HI,'abc'),void=rle(VO,'ab') if VO.any() else '',land=int(LAND.sum()))
    json.dump(js,open('out_'+NAME+'.json','w'));TT_=G;picture(G,'grid_'+NAME+'.png');print('bytes',len(js['ground'])+len(js['camps'])+len(js['high']),'land',js['land'],'posts',len(posts))
c=bpy.data.cameras.new('c');c.type='ORTHO';c.clip_end=600;cam=bpy.data.objects.new('c',c);C.objects.link(cam);S.camera=cam;cam.location=D*200;cam.rotation_euler=(-D).to_track_quat('-Z','Y').to_euler();c.ortho_scale=104
r=S.render;r.engine='CYCLES';r.resolution_x=W;r.resolution_y=HH;S.cycles.samples=SP;S.cycles.use_denoising=True;S.cycles.max_bounces=4;S.view_settings.view_transform='Standard';r.image_settings.file_format='PNG';r.use_persistent_data=True;S.cycles.use_auto_tile=True;S.cycles.tile_size=2048;S.cycles.adaptive_threshold=.05;S.cycles.use_adaptive_sampling=True;r.filepath=OUT;bpy.ops.render.render(write_still=True)
