"""python3 pack_house.py TOWER_RENDERS BAKE_DIR kit_house.webp ASSETS GAME.js
Packs the household update: nine tower guns (forge_40..48), what dresses a tower (forge_x1, forge_x2: 50-58 then 60-69),
the duck parts baked by maker_bake.cpp (maker_40..69), and shop pictures. Adds their frame tables to the game."""
import sys,json,re,shutil
from PIL import Image
src,bake,shop,dst,game=sys.argv[1:6];U=104;T={}
WEAR=[*range(50,59)];MOVE=[*range(60,70)]
def pack(name,files,focus,wide=2040,q=90,scale=1):
    box=[];ims=[]
    for f in files:
        im=Image.open(f).convert('RGBA');im.putalpha(im.getchannel('A').point(lambda v:max(0,(v-14)*255//241)));b=im.getchannel('A').getbbox();ims.append(im.crop(b));box.append((b,im.size))
    x=y=2;row=0;pos=[]
    for im in ims:
        if x+im.width+2>wide:x=2;y+=row+3;row=0
        pos.append((x,y));x+=im.width+3;row=max(row,im.height)
    w=max(p[0]+i.width for p,i in zip(pos,ims))+2;h=y+row+2;S=Image.new('RGBA',(w,h));t=[]
    for p,im,(b,size) in zip(pos,ims,box):
        S.paste(im,p);t+=[p[0],p[1],im.width,im.height,round(b[0]-size[0]/2),round(b[1]-size[1]/2-focus*.661*U)]
    S.save(f'{dst}/forge_{name}.webp',quality=q,method=6);T[name]=t;print(name,S.size)
for g in range(40,49):pack(str(g),[f'{src}/{g}_{d:02d}.png' for d in range(16)],.55)
for b in (1,2):pack(f'x{b}',[f'{src}/x{b}_{i}.png' for i in WEAR+MOVE],.95)
# pictures for the workshop, cells of 208 x 176: the duck's parts as rendered, then the tower's
ids=[*range(40,49)]+WEAR+MOVE;A=Image.open(shop).convert('RGBA');S=Image.new('RGBA',(1040,176*12));S.paste(A,(0,0))
for n,i in enumerate(ids):
    im=Image.open(f'{src}/{i}_01.png' if i<50 else f'{src}/x1_{i}.png').convert('RGBA');im=im.crop(im.getbbox());k=min(196/im.width,166/im.height);im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    S.paste(im,(n%5*208+(208-im.width)//2,(6+n//5)*176+(176-im.height)//2))
S.save(f'{dst}/kit_house.webp',quality=88,method=6)
M=json.load(open(f'{bake}/frames.json'));[shutil.copy(f'{bake}/maker_{i}.webp',dst) for i in M]
s=open(game,encoding='utf8').read()
for name,new in (('MAKER_FRAMES',M),('FORGE_FRAMES',T)):
    m=re.search(r'var '+name+r'=(\{.*?\});',s,re.S);t=json.loads(m[1]);t.update({k:v for k,v in new.items() if k!='0'});s=s[:m.start(1)]+json.dumps(t,separators=(',',':'))+s[m.end(1):]
open(game,'w',encoding='utf8').write(s)
