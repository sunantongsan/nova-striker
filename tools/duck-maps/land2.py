import bpy,bmesh,math,random,sys,numpy as np
from mathutils import Vector,Matrix
import json
from collections import deque
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;C=S.collection
NAME=sys.argv[1];PX=float(sys.argv[2]);SP=int(sys.argv[3]);OUT=sys.argv[4]
R=random.Random(11);rs=np.random.RandomState(5)
def lin(h):
    c=np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]);return np.where(c>.04,((c+.055)/1.055)**2.4,c/12.92)
STEP=.12;xs=np.arange(-66,66,STEP);ys=np.arange(-52,52,STEP);X,Y=np.meshgrid(xs,ys)
def vnoise(x,y,seed):
    g=np.random.RandomState(seed).rand(64,64);xi=np.floor(x).astype(int);yi=np.floor(y).astype(int);fx=x-xi;fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
    G=lambda a,b:g[b%64,a%64];return (G(xi,yi)*(1-fx)+G(xi+1,yi)*fx)*(1-fy)+(G(xi,yi+1)*(1-fx)+G(xi+1,yi+1)*fx)*fy
def fbm(s,seed,o=4): return sum(vnoise(X/s*2**i,Y/s*2**i,seed+i)*.5**i for i in range(o))/sum(.5**i for i in range(o))-.5
WX=X+fbm(9,1)*7+fbm(2.2,8,2)*1.1;WY=Y+fbm(9,21)*7+fbm(2.2,28,2)*1.1
def blob(cx,cy,rx,ry,rot=0,w=True):
    x=(WX if w else X)-cx;y=(WY if w else Y)-cy;c,s=math.cos(math.radians(rot)),math.sin(math.radians(rot));a=(x*c+y*s)/rx;b=(-x*s+y*c)/ry;return (1-np.sqrt(a*a+b*b))*min(rx,ry)
def seg(p,q,x,y):
    dx,dy=q[0]-p[0],q[1]-p[1];t=np.clip(((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy),0,1);return np.hypot(x-p[0]-t*dx,y-p[1]-t*dy)
def cr(pts,n=8):
    p=[pts[0]]+list(pts)+[pts[-1]];o=[]
    for i in range(1,len(p)-2):
        for k in range(n):
            t=k/n;o.append(tuple(.5*(2*p[i][j]+(p[i+1][j]-p[i-1][j])*t+(2*p[i-1][j]-5*p[i][j]+4*p[i+1][j]-p[i+2][j])*t*t+(3*p[i][j]-p[i-1][j]-3*p[i+1][j]+p[i+2][j])*t**3) for j in(0,1)))
    return o+[tuple(pts[-1])]
def line(pts,r,w=False,n=6):
    q=cr(pts,n);d=np.full(X.shape,1e9);x,y=(X+fbm(5,40)*2,Y+fbm(5,50)*2) if w else (X,Y)
    for a,b in zip(q,q[1:]): d=np.minimum(d,seg(a,b,x,y))
    return r-d
def U(*a): return np.maximum.reduce(a)
def SM(d,w): t=np.clip((d+w)/(2*w),0,1);return t*t*(3-2*t)
def mix(a,b,t): return a*(1-t)+b*t
# ---------- meshes ----------
M={}
def mat(h,rough=.6,coat=.1,sss=0):
    k=(h,rough,coat,sss)
    if k not in M:
        m=bpy.data.materials.new(h);m.use_nodes=True;I=m.node_tree.nodes['Principled BSDF'].inputs;I['Base Color'].default_value=list(lin(h))+[1];I['Roughness'].default_value=rough;I['Coat Weight'].default_value=coat;I['Subsurface Weight'].default_value=sss;M[k]=m
    return M[k]
def vcmat(rough,coat,bump=0):
    m=bpy.data.materials.new('v');m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];a=n.nodes.new('ShaderNodeVertexColor');a.layer_name='c';n.links.new(a.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=rough;b.inputs['Coat Weight'].default_value=coat
    if bump:
        t=n.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=bump;c=n.nodes.new('ShaderNodeTexCoord');n.links.new(c.outputs['Object'],t.inputs['Vector']);u=n.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.25;u.inputs['Distance'].default_value=.3;n.links.new(t.outputs[0],u.inputs['Height']);n.links.new(u.outputs[0],b.inputs['Normal'])
    return m
def gridmesh(Z,col,m,keep=None):
    h,w=Z.shape;v=np.stack([X,Y,Z],-1).reshape(-1,3);i=np.arange(h*w).reshape(h,w);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    if keep is not None:
        k=(keep[:-1,:-1]&keep[1:,1:]&keep[:-1,1:]&keep[1:,:-1]).reshape(-1);f=f[k]
    me=bpy.data.meshes.new('g');me.vertices.add(len(v));me.vertices.foreach_set('co',v.ravel().astype('f'));me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel().astype('i'));me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype='i'));me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth',np.ones(len(f),bool));a=me.color_attributes.new('c','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.concatenate([col.reshape(-1,3),np.ones((h*w,1))],1).ravel().astype('f'));me.materials.append(m);o=bpy.data.objects.new('g',me);C.objects.link(o);return o
def mk(parts):
    me=bpy.data.meshes.new('p');b=bmesh.new();ms=[]
    for m,fn in parts:
        if m not in ms: ms.append(m)
        fn(b)
        for f in b.faces:
            if not f.tag: f.tag=True;f.material_index=ms.index(m);f.smooth=True
    b.to_mesh(me);b.free();[me.materials.append(m) for m in ms];return me
T=Matrix.Translation
def ico(r,x,y,z,sc=(1,1,1),sub=2,rot=None): return lambda b:bmesh.ops.create_icosphere(b,subdivisions=sub,radius=r,matrix=T((x,y,z))@(rot or Matrix())@Matrix.Diagonal((*sc,1)))
def cone(r1,r2,h,x,y,z,n=14,rot=None): return lambda b:bmesh.ops.create_cone(b,cap_ends=True,segments=n,radius1=r1,radius2=r2,depth=h,matrix=T((x,y,z))@(rot or Matrix())@T((0,0,h/2)))
def cube(w,d,h,x,y,z,rot=None): return lambda b:bmesh.ops.create_cube(b,size=1,matrix=T((x,y,z))@(rot or Matrix())@Matrix.Diagonal((w,d,h,1)))
def rock(h,seed):
    r=random.Random(seed)
    def f(b):
        g=bmesh.ops.create_icosphere(b,subdivisions=3,radius=1)
        for v in g['verts']:
            v.co*=1+.16*math.sin(v.co.x*3+seed)+.14*math.sin(v.co.y*4+seed*2)+.1*math.sin(v.co.z*5);v.co.z*=.8;v.co=Vector((round(v.co.x*2.6)/2.6*.35+v.co.x*.65,round(v.co.y*2.6)/2.6*.35+v.co.y*.65,round(v.co.z*3)/3*.4+v.co.z*.6))
    return mk([(mat(h,.85,0),f)])
def tree(c1,c2,seed):
    r=random.Random(seed);P=[(mat('#9a6a42',.8,0),cone(.28,.2,1.5,0,0,-.1))]
    P.append((mat(c1,.75,0,.05),ico(1.15,0,0,2.2,(1,1,.9),3)))
    for i in range(7): a=i*.9;P.append((mat(c2 if i%2 else c1,.75,0,.05),ico(r.uniform(.6,.8),.8*math.cos(a),.8*math.sin(a),1.8+r.uniform(0,1.1),(1,1,.9),3)))
    return mk(P)
def pine(c1,c2):
    P=[(mat('#8a5d3b',.8,0),cone(.25,.18,1.2,0,0,-.1))]
    for i,(rr,z,h) in enumerate(((1.35,.8,1.9),(1.08,1.75,1.7),(.75,2.7,1.6))): P.append((mat((c1,c2,c1)[i],.75,0),cone(rr,.05,h,0,0,z,11)))
    return mk(P)
def palm(big=False):
    P=[];x=z=0
    for i in range(8): P.append((mat('#b98a5a' if not big else '#7d6a58',.8,0),cone(.24-.012*i,.2-.012*i,.62,x,0,z,10,Matrix.Rotation(.05*i if not big else 0,4,'Y'))));x+=(.035*i if not big else 0);z+=.58
    for i in range(11 if not big else 18):
        a=i*2.4;
        if big: 
            e=(i%3)*.5-.2;P.append((mat('#5fa04a' if i%2 else '#4c8f42',.7,0),ico(.85,x+.75*math.cos(a)*math.cos(e),.75*math.sin(a)*math.cos(e),z+.3+.7*math.sin(e),(1,.75,.1),2,Matrix.Rotation(a,4,'Z')@Matrix.Rotation(-e,4,'Y'))))
        else:
            for k in range(4): P.append((mat('#62b84e' if i%2 else '#4aa348',.65,.1),ico(.42,x+(.3+k*.5)*math.cos(a),(.3+k*.5)*math.sin(a),z+.25-.1*k*k*.9,(1,.5-.08*k,.13),2,Matrix.Rotation(a,4,'Z')@Matrix.Rotation(.25+.25*k,4,'Y'))))
    return mk(P)
def cactus():
    m=mat('#5fae5e',.7,.1);return mk([(m,ico(.45,0,0,1.3,(1,1,3),3)),(m,ico(.3,.7,0,1.5,(1,1,2),3)),(m,ico(.28,.4,0,1.05,(1.6,1,.9),3)),(m,ico(.28,-.62,0,1.8,(1,1,1.7),3)),(m,ico(.26,-.35,0,1.45,(1.5,1,.9),3)),(mat('#ff7fae'),ico(.2,0,0,2.7))])
def flower(c): return mk([(mat('#5cae45'),cone(.05,.04,.5,0,0,0,6))]+[(mat(c,.5),ico(.14,.15*math.cos(i*1.257),.15*math.sin(i*1.257),.52,(1,1,.5),1)) for i in range(5)]+[(mat('#fff3a0'),ico(.1,0,0,.57,(1,1,.6),1))])
def house(roof):
    w=mat('#b87b48',.8,0);r=mat(roof,.7,.1);P=[(w,cube(.18,.18,1.5,a,b,.75)) for a in(-1.2,0,1.2) for b in(-.9,.9)]+[(w,cube(3.2,2.5,.16,0,0,1.5)),(mat('#e3b27a',.8,0),cube(2.4,1.7,1.2,.1,0,2.15)),(mat('#6a4328'),cube(.6,.05,.85,-.3,-.87,2))]
    for s in(-1,1): P.append((r,cube(3.1,1.65,.14,.1,s*.62,3.15,Matrix.Rotation(-s*.85,4,'X'))));P.append((mat('#f5d9a0'),cube(.1,1.75,.22,.1+1.55*s,.62,3.17,Matrix.Rotation(-.85,4,'X'))));P.append((mat('#f5d9a0'),cube(.1,1.75,.22,.1+1.55*s,-.62,3.17,Matrix.Rotation(.85,4,'X'))))
    return mk(P)
def boat(c):
    P=[(mat('#9b6237',.7,.2),ico(1,0,0,0,(1.9,.55,.32),3)),(mat('#6d4224',.8,0),ico(1,0,0,.2,(1.6,.4,.18),3))]
    for i in range(6): P.append((mat(c[i%len(c)],.4,.4),ico(.22,-.9+i*.36,.06*(-1)**i,.42)))
    return mk(P)
SOFT=[];TAG={}
def put(me,x,y,s=1,rz=None,z=None,dz=0,tag=3):
    o=bpy.data.objects.new('o',me);C.objects.link(o);o.location=(x,y,(HT(x,y) if z is None else z)+dz);o.scale=(s,)*3;o.rotation_euler=(0,0,R.random()*6.28 if rz is None else rz);TAG[o.name]=tag
    if tag==0: SOFT.append(o)
    return o
def HT(x,y): i=int(round((x-xs[0])/STEP));j=int(round((y-ys[0])/STEP));return float(H[j,i])
def at(F,x,y): return float(F[int(round((y-ys[0])/STEP)),int(round((x-xs[0])/STEP))])
el=math.asin(.75);D=Vector((0,-math.cos(el),math.sin(el)));UP=Vector((0,math.sin(el),math.cos(el)))
def scatter(me,mask,n,smin,smax,gap,avoid=(),tall=0,tag=3):
    pts=[];tries=0
    while len(pts)<n and tries<n*70:
        tries+=1;x=R.uniform(-58,58);y=R.uniform(-44,44)
        if at(mask,x,y)<R.random()*.9+.05 or at(SL,x,y)>.55 or any((x-a)**2+(y-b)**2<gap*gap for a,b in pts): continue
        s_=R.uniform(smin,smax)
        if any((x-a)**2+(y-b)**2<c*c for a,b,c in KEEP): continue
        z=HT(x,y);yl=y+z*K
        if tag and any(busy(x+dx,yl+h) for h in np.arange(-1.0,tall*s_*K+1.1,.8) for dx in(-.75,0,.75)): continue
        pts.append((x,y));put(R.choice(me),x,y,s_,tag=tag)
def bridge(x0,y0,x1,y1,w=3.4,z=None):
    p=Vector((x0,y0,0));q=Vector((x1,y1,0));L=(q-p).length;d=(q-p)/L;a=math.atan2(d.y,d.x);z0=HT(x0,y0) if z is None else z;z1=HT(x1,y1) if z is None else z;n=int(L/.62);wd=[mat(c,.8,0) for c in('#d9a566','#c98f50','#e3b57a')]
    for i in range(n+1):
        t=i/n;c=p+(q-p)*t;h=z0+(z1-z0)*t+.35*math.sin(math.pi*t)*.8+.14;o=put(mk([(wd[i%3],cube(.52,w,.2,0,0,0))]),c.x,c.y,1,a,h,tag=4)
        if i%4==0:
            for s in(-1,1): e=Vector((-d.y,d.x,0))*s*w*.48;put(mk([(mat('#8a5a34',.8,0),cone(.14,.12,3.4,0,0,-2.4,8))]),c.x+e.x,c.y+e.y,1,0,h,tag=4)
# ---------- maps ----------
KEEP=[];honey=[];OLD=NAME in('bay','pass','canyon','paddy');PAINT=[];NOSWIM=None;exec(open('maps2.py' if OLD else 'maps3.py').read())
gx=np.gradient(H,STEP);SL=np.hypot(*gx)
m=MAPS_OUT
if KEEPM is not None: KEEPM=H>-8.6
if NAME=='paddy': pass
# terrain colours
n1=fbm(6,60);n2=fbm(1.4,70,3);col=mix(lin(m['g1'])[None,None],lin(m['g2'])[None,None],SM(n1*1.2+n2*.5,.18)[...,None])
if NAME=='paddy': col=mix(col,lin('#79cdbb')[None,None],(SM(hill-1.2,.4)*SM(fbm9+.03,.02)*(PATH<-.4)*(~ZW)*.75)[...,None])
hi=SM(H-m.get('hi',99),1.2)[...,None];col=mix(col,lin(m.get('g3','#ffffff'))[None,None],hi*.8)
col=mix(col,lin(m['path'])[None,None],(SM(PATH+n2*1.4,.5)*.9)[...,None])
col=mix(col,lin(m['path'])[None,None],(ZW*(.2+.1*(n2>.05)))[...,None])
if BEACH is not None: col=mix(col,lin(m['sand'])[None,None],SM(BEACH+n2*1.6,.6)[...,None])
band=.5+.5*np.sin(H*4.2+n1*1.6+n2*.8);rk=mix(lin(m['r1'])[None,None],lin(m['r2'])[None,None],band[...,None]);col=mix(col,rk,np.maximum(SM(SL-1.05+n2*.4,.25),SM(-H-1.9,.3)*(m.get('sky') is not None))[...,None])
if NAME in('pass','paddy'): col=mix(col,mix(lin('#8fdcf0')[None,None],np.ones(3)[None,None],SM(np.sin(X*5+n2*6),.7)[...,None]),(SM(riv+.1,.4)*SM(-H-.7,.3)*(Y<0))[...,None])
if not OLD and KEEPM is not None and WK is not None:
    WF=SM(WK*1.-.5,.3)*SM(-H-.7,.3)*(Y<2);col=mix(col,mix(lin(m['water'][0])[None,None],np.ones(3)[None,None],SM(np.sin(X*5+n2*6),.7)[...,None]),WF[...,None]);WK=WK&(land>-.25)
for mk_,hx_,st_ in PAINT: col=mix(col,lin(hx_)[None,None],(mk_*st_)[...,None])
col*=(1+n2*m.get('grain',.16))[...,None]
top=SM(-(H-np.roll(np.roll(H,10,0),0,1))-1.1,.8);gridmesh(H+n2*.10*(SL<.6)+n2*.8*SM(SL-1.1,.4),np.clip(col,0,1),vcmat(.85,0,3),KEEPM).name='ground'
if m.get('water'):
    d=np.clip(-H,0,3)/3;w1,w2=lin(m['water'][0]),lin(m['water'][1]);wc=mix(w1[None,None],w2[None,None],SM(d-.55+n1*.3,.4)[...,None]);foam=np.exp(-((-H-.62-n2*.5)/.16)**2)*.85;rip=SM(np.sin(Y*1.9+n1*14+n2*6)*SM(n1+.02,.2)-.93,.05)*.35;wc=mix(wc,np.ones(3)[None,None],np.clip(foam+rip,0,1)[...,None])
    gridmesh(np.full(X.shape,m.get('wz',-.55))+n2*.05,wc,vcmat(.18,.5),WK).name='water'
for (x,y,rx,ry) in honey:
    bl=bpy.data.meshes.new('h');b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=4,radius=1)
    for v in b.verts: a=math.atan2(v.co.y,v.co.x);k=1+.14*math.sin(3*a+x)+.09*math.sin(5*a+y);v.co=Vector((v.co.x*rx*k,v.co.y*ry*k,v.co.z*.22))
    b.to_mesh(bl);b.free();bl.materials.append(mat('#ffb01f',.06,1,.1));[setattr(p,'use_smooth',True) for p in bl.polygons];put(bl,x,y,1,0,tag=1)
    for i in range(16): a=i*.393;put(FL[i%len(FL)],x+(rx+.55)*math.cos(a),y+(ry+.5)*math.sin(a),R.uniform(1,1.5),tag=0)
if NOSWIM is not None:
    lv_=lin(m['lava'][0]);l2_=lin(m['lava'][1]);t_=SM(np.sin(X*1.1+n1*16)+np.sin(Y*1.4+n2*9)+.2,.9)[...,None];lc=mix(lv_[None,None],l2_[None,None],t_)
    vm=vcmat(.5,0);b_=vm.node_tree.nodes['Principled BSDF'];vm.node_tree.links.new(vm.node_tree.nodes[[n.name for n in vm.node_tree.nodes if n.type=='VERTEX_COLOR'][0]].outputs[0],b_.inputs['Emission Color']);b_.inputs['Emission Strength'].default_value=m.get('glow',1.1)
    gridmesh(np.where(NOSWIM>0,m.get('lz',-.5)+LAVAZ,-30)+n2*.12,lc,vm,NOSWIM>-.3).name='lava'
# ---------- light, camera ----------
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;B=w.node_tree.nodes['Background'];B.inputs[0].default_value=(*m.get('amb',(.72,.85,1)),1);B.inputs[1].default_value=m.get('ambs',.6)
s=bpy.data.lights.new('s','SUN');s.energy=m.get('sun',3.4);s.angle=m.get('soft',.06);s.color=m.get('sunc',(1,.93,.8));o=bpy.data.objects.new('s',s);C.objects.link(o);o.rotation_euler=Vector((.85,-.28,-1.05)).to_track_quat('-Z','Y').to_euler()
exec(open('export.py').read())
