import sys,json,numpy as np
from PIL import Image
OUT='/home/claude/nova-striker/features/duck-base/assets/';src=sys.argv[1];names=sys.argv[2:]
try: sky=json.load(open('sky.json'))
except Exception: sky={}
for n in names:
    im=Image.open(f'{src}_{n}.png').convert('RGB')
    if im.size!=(4800,2954): im=im.resize((4800,2954),Image.LANCZOS)
    a=np.asarray(im).astype('f4');h,w=a.shape[:2];b=np.concatenate([a[:40].reshape(-1,3),a[-40:].reshape(-1,3)]);c=np.median(b,0)
    x=np.minimum(np.arange(w),np.arange(w)[::-1])/(w*.045);y=np.minimum(np.arange(h),np.arange(h)[::-1])/(h*.06)   # melt into one colour at the edge
    m=np.minimum(np.clip(x,0,1)[None,:],np.clip(y,0,1)[:,None]);m=(m*m*(3-2*m))[...,None]
    a=np.rint(a*m+c*(1-m)).clip(0,255).astype('u1');im=Image.fromarray(a);sky[n]='#%02x%02x%02x'%tuple(int(round(v)) for v in c)
    im.resize((1456,896),Image.LANCZOS).save(OUT+f'land_{n}.webp',quality=82,method=6);t=0
    for j in range(2):
        for i in range(3):
            p=im.crop((i*1600,j*1477,i*1600+1600,j*1477+1477));f=OUT+f'land_{n}_{j*3+i+1}.webp';p.save(f,quality=88,method=6);import os;t+=os.path.getsize(f)
    print(n,sky[n],round(t/1e6,2),'MB')
json.dump(sky,open('sky.json','w'))
