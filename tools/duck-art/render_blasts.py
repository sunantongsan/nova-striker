"""python3 render_blasts.py OUTDIR ASSET.webp   Three grand explosions as ten sculpted frames each (rows: chilli, steam, dragon fire; 200 px cells)."""
import sys,os,math,random;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from household_kit import *
from PIL import Image
out,asset=sys.argv[1:3];os.makedirs(out,exist_ok=True);N=10;PX=200
def clear():
    for o in list(bpy.data.objects):bpy.data.objects.remove(o)
def stage():
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=20;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=4;s.render.threads_mode='FIXED';s.render.threads=2
    w=bpy.data.worlds.get('w') or bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(.8,.86,1,1);b.inputs[1].default_value=.9
    s.view_settings.view_transform='Standard';s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=PX;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    f=Vector((0,0,.55));d=bpy.data.cameras.new('c');k=link(bpy.data.objects.new('c',d));k.location=f+Vector((5,-5,8.01784));k.rotation_euler=(f-k.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=4.1;s.camera=k
    q=bpy.data.lights.new('sun','SUN');q.energy=3.6;q.angle=.2;q.color=(1,.94,.84);o=link(bpy.data.objects.new('sun',q));o.rotation_euler=(-Vector((-3,-4,8.5))).to_track_quat('-Z','Y').to_euler()
def blob(p,r,m):
    if r>.012:ball(p,r,m,seg=16)
def cloud(k,seed,n,cols,reach,rise,size,start=0,life=1,flat=1):
    q=random.Random(seed);t=(k/N-start)/life
    if t<=0 or t>=1:return
    o=1-(1-t)**2.4;grow=min(1,t*4+.35)*(1-max(0,t-.45)/.55)**.8
    for i in range(n):
        a=q.uniform(0,tau);u=q.uniform(.1,1);z=q.uniform(0,1);d=reach*o*u;r=size*q.uniform(.6,1.15)*grow;m=cols[min(len(cols)-1,int(t*len(cols)+q.uniform(-.35,.35)))] if t>0 else cols[0]
        blob((C(a)*d,S(a)*d,.12+(z*.9*flat+rise*t)*(1.15-u*.6)),r,m)
def chunks(k,seed,n,mats,reach,up,size):
    q=random.Random(seed);t=(k+.6)/N
    for i in range(n):
        a=q.uniform(0,tau);d=reach*q.uniform(.55,1.1)*(1-(1-t)**1.6);z=up*q.uniform(.6,1.1)*math.sin(min(1,t*1.05)*pi)+.05;r=size*q.uniform(.6,1.2)*(1 if t<.7 else (1-t)/.3)
        if r>.015:
            with G((C(a)*d,S(a)*d,z),(t*9+i,t*7,i)):box((0,0,0),(r*2,r*1.3,r*.9),mats[i%len(mats)],r*.25)
def shock(k,R0,m,w):
    t=(k+.5)/N;o=1-(1-t)**2.2
    if t<.75:ring((0,0,.05),max(.1,R0*o),w*(1-t/.75)+.01,m)
W=M('F4F8FC',.8,coat=0,var=.02);W2=M('DCEBF6',.8,coat=0,var=.03);HOT=M('FFEFA0',emit=1.15);YE=M('FFC82E',emit=1.1);OR=M('FF7A1C',emit=1.25);RD=M('E23A12',.7,coat=0,emit=.35);SM=M('8A7468',.9,coat=0,var=.08);SM2=M('BFB1A6',.9,coat=0,var=.06)
CH=M('E8231A',.3,coat=.7);GR=M('3FA63A',.4);ST=M('B9B6B2',.7);CL=M('9A4A1C',.25,coat=.8);GD=M('FFC23A',.25,.4,coat=.7)
def chilli(k):cloud(k,1,16,[HOT,OR,RD,RD],1.05,.5,.40);cloud(k,2,10,[OR,RD,SM2],1.25,1.0,.34,.18,.82);chunks(k,3,22,[CH,CH,GR,ST],1.75,1.7,.085);shock(k,1.7,YE,.07)
def steam(k):cloud(k,4,20,[W,W,W2,W2],1.35,.9,.46);cloud(k,5,9,[W,W2],.5,2.3,.40,.1,.9);chunks(k,6,9,[steel,iron,red,GD],1.6,2.0,.10);shock(k,1.85,W,.09)
def dragon(k):cloud(k,7,18,[HOT,YE,OR,RD],1.15,.8,.52,0,.72);cloud(k,8,14,[OR,SM,SM,SM2],1.35,1.6,.46,.22,.78);cloud(k,9,7,[YE,OR,SM],.35,2.6,.40,.05,.8);chunks(k,10,20,[CL,CL,GD],1.95,2.2,.12);shock(k,2.0,YE,.11)
S_=Image.new('RGBA',(PX*N,PX*3))
for r,fn in enumerate((chilli,steam,dragon)):
    for k in range(N):
        clear();fn(k);stage();f=f'{out}/b{r}_{k}.png';bpy.context.scene.render.filepath=f;bpy.ops.render.render(write_still=True)
        im=Image.open(f).convert('RGBA');im.putalpha(im.getchannel('A').point(lambda v,k=k:int(v*min(1,(N-k)/2.5))));S_.paste(im,(k*PX,r*PX))
S_.save(asset,quality=88,method=6)
