"""python3 pack_home_colonel.py ASSET_DIR   The colonel's home patrol needs 32 of his 53 poses. Pack just those, trimmed to what is painted."""
import sys
from PIL import Image
d=sys.argv[1];im=Image.open(d+'/u_royal_colonel.webp').convert('RGBA');cw,ch,wrap,frames=172,148,21,53
use=[0,41,1,42,2,43,3,44]+[4,33,5,34,6,35,7,36,8,37,9,38,10,39,11,40]+list(range(45,53))
def cell(r,c):
    n=r*frames+c;x,y=n%wrap*cw,n//wrap*ch;return im.crop((x,y,x+cw,y+ch))
cells=[cell(r,c) for r in range(8) for c in use];box=[999,999,0,0]
for c in cells:
    b=c.getchannel('A').getbbox();box=[min(box[0],b[0]),min(box[1],b[1]),max(box[2],b[2]),max(box[3],b[3])]
w,h=box[2]-box[0]+2,box[3]-box[1]+2;sheet=Image.new('RGBA',(w*16,h*16))
for i,c in enumerate(cells):sheet.paste(c.crop(box),(i%16*w+1,i//16*h+1))
sheet.save(d+'/home_colonel.webp',quality=94,method=6,exact=False);print(sheet.size,'cell',w,h,'from',box[0]-1,box[1]-1,'MB',sheet.size[0]*sheet.size[1]*4/1e6)
