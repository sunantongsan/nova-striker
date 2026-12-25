"""python3 repaint_starter_towers.py DIR   Paint steps 2 and 3 of each sculpt, from its step 1 sheet.
Wooden tiers share the duck's hue, so their kerb stones change colour (honey, then sky) instead of the wood."""
import sys,numpy as np,colorsys
from PIL import Image
D=sys.argv[1]
MAIN={'sling':[None,None,'E2483A','8B55DA','2F6FE0'],'box':['3FA7E0','2FB79A',None,'E2476F','3E63D8'],'carrot':[None,'58B7E8',None,'E2476F','7A52D6']}
def hsv(a):
    mx=a.max(2);mn=a.min(2);d=np.maximum(mx-mn,1e-5);r,g,b=a[...,0],a[...,1],a[...,2]
    return np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6,(mx-mn)/np.maximum(mx,1e-5),mx
def rgb(h,s,v):
    h=h%1;i=np.floor(h*6);f=h*6-i;p=v*(1-s);q=v*(1-f*s);t=v*(1-(1-f)*s);i=i.astype(int)%6
    return np.stack([np.choose(i,[v,q,p,p,t,v]),np.choose(i,[t,v,v,q,p,p]),np.choose(i,[p,p,t,v,v,q])],2)
for k,tiers in MAIN.items():
    for t,main in enumerate(tiers):
        im=Image.open(f'{D}/{k}_{t*3+1:02}.webp').convert('RGBA');src=np.asarray(im).astype('f4')/255
        for step in (1,2):
            a=src.copy();h,s,v=hsv(a[...,:3])
            if main:
                m=colorsys.rgb_to_hsv(*[int(main[i:i+2],16)/255 for i in (0,2,4)])[0];d=np.abs((h-m+.5)%1-.5);w=np.clip((.06-d)/.02,0,1)*np.clip((s-.30)/.2,0,1)
                turn={'3FA7E0':.045,'2FB79A':.05,'58B7E8':.05}.get(main,-.035);new=rgb(h+turn*step*w,np.clip(s*(1+.05*step*w),0,1),v)
            else:
                w=(np.clip((.30-s)/.08,0,1)*np.clip((v-.30)/.12,0,1))[...,None]
                y=np.arange(a.shape[0])%224;w=w*((y>128)[:,None,None]) # the kerb is low in each cell
                cell=np.zeros(a.shape[:2],bool);cell[672:,224:896]=True;w=w*cell[...,None]        # base, ruin and portrait only
                tint=np.array([[1.10,.86,.46],[.56,.88,1.16]][step-1],'f4');new=a[...,:3]*(1-w*.8)+np.clip(a[...,:3]*tint,0,1)*w*.8
            a[...,:3]=new;Image.fromarray((a*255+.5).clip(0,255).astype('u1'),'RGBA').save(f'{D}/{k}_{t*3+step+1:02}.webp',quality=90,method=6)
