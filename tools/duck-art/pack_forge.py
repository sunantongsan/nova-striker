"""python3 pack_forge.py RENDERS ASSETS GAME.js   Packs the renders of forge_towers.py into forge_*.webp and writes FORGE_FRAMES."""
import sys,json,re
from PIL import Image
src,dst,game=sys.argv[1:4];U=104;T={}
def pack(name,files,focus,wide=2040,q=90):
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
for g in (1,2,3,4,5,8,19,*range(20,30)):pack(str(g),[f'{src}/{g}_{d:02d}.png' for d in range(16)],.55)
for b in (1,2):pack(f'b{b}',[f'{src}/base{b}_{r}{c}.png' for r in (0,1) for c in range(6)]+[f'{src}/base{b}_ruin.png'],.75)
s=open(game).read();s,n=re.subn(r'var FORGE_FRAMES=\{.*?\};','var FORGE_FRAMES='+json.dumps(T,separators=(',',':'))+';',s,count=1,flags=re.S);assert n==1;open(game,'w').write(s)
