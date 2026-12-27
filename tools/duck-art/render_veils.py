"""python3 render_veils.py OUTDIR ASSET.webp   What a tower behind the dressing mirror pretends to be: a round tree, a palm, a boulder, a snowy fir, an autumn tree, an orange (240 px cells, foot at 120,190)."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from household_kit import *
from PIL import Image
out,asset=sys.argv[1:3];os.makedirs(out,exist_ok=True);P=os.path.abspath(out)
bk=M('8A5630',.8,coat=0,var=.15,bump=.3);g1=M('4FA33A',.75,coat=.05,var=.10,bump=.25);g2=M('6DBE48',.75,coat=.05,var=.08,bump=.25);g3=M('3C8A34',.75,coat=.05,var=.1);rk=M('A98F78',.85,coat=0,var=.12,bump=.5,scale=5);rk2=M('8D7765',.85,coat=0,var=.12,bump=.5,scale=5)
def bush(x,y,s):
    merge([ball((x+dx*s,y+dy*s,dz*s),r*s,g3) for dx,dy,dz,r in ((0,0,.3,.42),(.34,.06,.24,.32),(-.32,.1,.24,.32),(.04,-.26,.22,.32))],g1,.03,5)
def tree():
    rod((0,0,0),(.03,.02,1.15),.17,bk,r2=.12);[rod((0,0,.7),(x,y,1.3),.08,bk) for x,y in ((.4,.1),(-.35,.2))]
    merge([ball(p,r,g1) for p,r in (((0,0,1.65),.62),((.48,.05,1.45),.46),((-.46,.1,1.45),.46),((.1,-.42,1.42),.46),((0,.42,1.5),.44),((.12,0,2.1),.44))],g1,.03,6)
    merge([ball(p,r,g2) for p,r in (((-.22,-.3,1.95),.36),((.36,-.28,1.75),.30))],g2,.03,5);bush(.75,-.55,.8);bush(-.7,.4,.7)
def palm():
    pts=[(0,0,0),(.10,.02,.7),(.12,.04,1.4),(.02,.02,2.05)];pipe(pts,.12,bk);[ring((.10*S(z*1.5),.02,z),.125,.02,M('6D4224',.8,coat=0)) for z in (.3,.6,.9,1.2,1.5,1.8)]
    for i in range(9):
        a=tau*i/9;v=[];f=[];n=8
        for k in range(n+1):
            t=k/n;d=1.25*t;z=2.12+.34*S(t*2.2)-.85*t*t;w=.20*S(min(1,t*1.15+.12)*pi)+.015
            for s,dz in ((-1,-.07),(0,.03),(1,-.07)):v.append((C(a)*d-S(a)*w*s,S(a)*d+C(a)*w*s,z+dz))
        for k in range(n):f+=[(k*3,k*3+1,k*3+4,k*3+3),(k*3+1,k*3+2,k*3+5,k*3+4)]
        o=obj('leaf',v,f,g2 if i%2 else g1,180);m=o.modifiers.new('t','SOLIDIFY');m.thickness=.03
    for x,y in ((.12,-.12),(-.12,-.06),(.02,.14)):ball((x+.02,y,2.0),.12,wood)
    bush(.62,-.45,.75);bush(-.5,-.35,.6)
def rock():
    R_=random.Random(5)
    for p,s,m in (((0,.1,.55),(.85,.75,.95),rk),((.55,-.25,.32),(.55,.5,.5),rk2),((-.55,-.2,.28),(.5,.45,.45),rk),((.05,-.5,.16),(.4,.32,.28),rk2)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1,location=p);o=bpy.context.object
        for v in o.data.vertices:v.co*=1+.16*math.sin(v.co.x*3.1+p[0]*7)*math.cos(v.co.y*2.7)+.08*math.sin(v.co.z*5+p[1]*9)
        o.scale=s;o.data.materials.append(m);[setattr(q,'use_smooth',True) for q in o.data.polygons]
    bush(.72,-.72,.55);bush(-.85,.1,.5)
sn=M('FFFFFF',.7,coat=.1,var=.04,bump=.1);fir=M('5B9AA0',.8,coat=0,var=.1,bump=.2);a1=M('E8543A',.75,coat=.05,var=.1,bump=.25);a2=M('F7A23A',.75,coat=.05,var=.1,bump=.25);og=M('FF9A24',.45,coat=.3,var=.06,bump=.25,scale=9)
def cone(r1,r2,h,z,m):
    bpy.ops.mesh.primitive_cone_add(vertices=26,radius1=r1,radius2=r2,depth=h,location=(0,0,z+h/2));o=bpy.context.object;o.data.materials.append(m);[setattr(q,'use_smooth',True) for q in o.data.polygons]
def pine():
    rod((0,0,0),(0,0,.6),.16,bk)
    for r_,z,h in ((.92,.4,1.05),(.74,1.0,.95),(.5,1.55,.85)):cone(r_,.05,h,z,fir);cone(r_*.72+.07,.06,h*.72+.05,z+h*.30,sn)
    merge([ball((x,y,.05),r,sn) for x,y,r in ((.75,-.5,.3),(-.7,-.35,.34),(.1,-.75,.26))],sn,.03,4)
def maple():
    rod((0,0,0),(.03,.02,1.15),.17,bk,r2=.12);[rod((0,0,.7),(x,y,1.3),.08,bk) for x,y in ((.4,.1),(-.35,.2))]
    merge([ball(p,r,a1) for p,r in (((0,0,1.65),.62),((.48,.05,1.45),.46),((-.46,.1,1.45),.46),((.1,-.42,1.42),.46),((0,.42,1.5),.44),((.12,0,2.1),.44))],a1,.03,6)
    merge([ball(p,r,a2) for p,r in (((-.22,-.3,1.95),.36),((.36,-.28,1.75),.30))],a2,.03,5);[ball((x,y,.05),.07,a2) for x,y in ((.7,-.5),(-.6,-.55),(.2,-.8),(-.85,.1))]
def orange():
    ball((0,0,.95),.95,og);rod((0,0,1.85),(.08,0,2.1),.06,bk);merge([ball((.2+.13*i,-.05,2.0+.05*math.sin(i)),.13-.012*abs(i-2)*2,g2) for i in range(5)],g2,.02,4)
S_=Image.new('RGBA',(1440,240))
for i,fn in enumerate((tree,palm,rock,pine,maple,orange)):
    for o in list(bpy.data.objects):bpy.data.objects.remove(o)
    fn();f=f'{P}/v{i}.png';render(f,240,.95,3.7,40);im=Image.open(f).convert('RGBA');px=im.load()
    for y in range(240):                                # drop the shadow catcher's haze and let long shadows fade out before the cell ends
        for x in range(240):
            r,g,b,a=px[x,y];e=min(1,min(x,y,239-x,239-y)/34);px[x,y]=(r,g,b,int(max(0,(a-16)*255/239)*(e if a<200 else 1)))
    S_.paste(im,(i*240,0))
S_.save(asset,quality=90,method=6)
