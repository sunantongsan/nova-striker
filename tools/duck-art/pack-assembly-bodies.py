from pathlib import Path
from PIL import Image
import json,math,statistics
import sys
root=Path(sys.argv[1])
server=Path(sys.argv[2])
repo=Path(__file__).resolve().parents[2]
dest=repo/'features/duck-base/native71/assets'
dest.mkdir(exist_ok=True,parents=True)
keys='fork sling giant thief bomber digger balloon chef nurse plane prop pot kite mop pig egret witch fan dog'.split()
base=json.load(open(root/'sling/anchors.json'))
def proj(v,d):
    a=math.pi/2-d*math.pi/4;c=math.cos(a);s=math.sin(a);x=c*v[0]-s*v[1];y=s*v[0]+c*v[1];z=v[2]
    return ((x+y)*.707107*99,((x-y)*.707107*.731-z*.682)*99)
def R(n):return round(n,1)
data={}
for key in keys:
    if key=='dog':
        src=Image.open(server/'web/assets/u_dog.webp').convert('RGBA')
        tiles=[]
        for i in range(168):
            d,c=divmod(i,21);v=src.crop((c*180,d*192,(c+1)*180,(d+1)*192));box=v.getchannel('A').getbbox()
            if box:tiles.append((v.crop(box),box[0]-90,box[1]-134.1))
            else:tiles.append((Image.new('RGBA',(1,1)),0,0))
        anchors=[[[.26,-.10,.65],[0,-.15,.8],[0,0,.40],[0,.30,.55],[0,0,0]]]*21
    else:
        p=root/('bag-new' if key=='balloon' else key);a=json.load(open(p/'frames.json'))['0'];src=Image.open(p/'maker_0.webp').convert('RGBA');anchors=json.load(open(p/'anchors.json'));tiles=[]
        for i in range(168):
            x,y,w,h,dx,dy=a[i*6:i*6+6]
            tiles.append((src.crop((x,y,x+w,y+h)) if w and h else Image.new('RGBA',(1,1)),dx,dy))
    idle=[tiles[i*21] for i in range(8)];med=statistics.median(v.height for v,_,_ in idle)
    scale=min(1.2,116/med);baseY=(10-statistics.median((v.height+y)*scale for v,_,y in idle))
    # One small atlas per species, max 2048. 72% resolution retains detail and limits resident decoded memory.
    # Destination size uses original coordinates, so raster density never changes the attachment point.
    ss=.72
    frames=[];shifts=[];canvas=Image.new('RGBA',(1024,2560));x=y=2;row=0
    for i,(frame,dx,dy) in enumerate(tiles):
        ww,hh=frame.size;density=1.25 if i%21<4 else ss;w=max(1,round(ww*scale*density));h=max(1,round(hh*scale*density))
        if x+w+2>1024:x=2;y+=row+4;row=0
        assert y+h+2<=2560,(key,y,h)
        canvas.paste(frame.resize((w,h),Image.Resampling.LANCZOS),(x,y));frames.extend([x,y,w,h,R(dx*scale),R(dy*scale+baseY),R(ww*scale),R(hh*scale)])
        row=max(row,h);x+=w+4
        direction,pose=divmod(i,21)
        # Align pre-baked interchangeable gear at the original body's actual posed socket.
        for a,b in zip(anchors[pose],base[pose]):
            aa=proj(a,direction);bb=proj(b,direction)
            shifts.extend([R(aa[0]*scale-bb[0]),R(aa[1]*scale+baseY-bb[1])])
    canvas=canvas.crop((0,0,1024,y+row+2));canvas.save(dest/('assembly-body-'+key+'.webp'),quality=88,method=5)
    data[key]={'f':frames,'s':shifts};print(key,canvas.size,round(scale,2),flush=True)
(repo/'tools/duck-art/assembly-body-frames.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
