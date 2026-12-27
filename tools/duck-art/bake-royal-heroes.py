"""Bake the royal-heroes.mjs rigs to straight-alpha full, compact and portrait WebPs."""
import argparse
import base64
import io
import mimetypes
from pathlib import Path
from urllib.parse import urlparse
from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
out = root / 'features/duck-base/assets'
parser = argparse.ArgumentParser()
parser.add_argument('--chromium', help='Use a local Chromium installation')
parser.add_argument('--king-mark', action='store_true', help='Only bake the king building attack')
args = parser.parse_args()
entry = """<canvas id="studio"></canvas><script type="module">
import {makeStudio} from '/tools/duck-art/royal-heroes.mjs';
const render = makeStudio(studio);
window.row = (kind,dir,portrait,mark) => {
 const n=mark?8:portrait?1:kind==='colonel'?53:45;
 const w=portrait?320:180, h=portrait?320:192;
 const dst=document.createElement('canvas');dst.width=n*w;dst.height=h;
 const ctx=dst.getContext('2d');ctx.imageSmoothingQuality='high';
 for(let col=0;col<n;col++){const source=render(kind,dir,mark?53+col:col,portrait);
   if(mark && source)window.source=source;ctx.drawImage(studio,col*w,0,w,h);}
 return dst.toDataURL();
};</script>"""
def serve(route):
    path = urlparse(route.request.url).path
    if path == '/':
        return route.fulfill(body=entry, content_type='text/html')
    file = (root / path.lstrip('/')).resolve()
    if file.is_relative_to(root) and file.is_file():
        return route.fulfill(body=file.read_bytes(), content_type=mimetypes.guess_type(path)[0] or 'text/javascript')
    route.abort()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=args.chromium, args=[
        '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = browser.new_page()
    page.on('pageerror',lambda e:print(e,flush=True))
    page.route('**/*',serve)
    page.goto('http://localhost/')
    page.wait_for_function('typeof row === "function"')
    def render(k,d,portrait=False,mark=False):
        data = page.evaluate('a=>row(...a)',[k,d,portrait,mark])
        return Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGBA')
    marks=Image.new('RGBA',(8*160,8*138))
    sources=[]
    for d in range(8):
        row=render('king',d,mark=True)
        sources.append(page.evaluate('window.source'))
        for col in range(8):
            cell=row.crop((180*col,0,180*(col+1),192))
            left,top,right,bottom=cell.getchannel('A').getbbox()
            assert left>=10 and top>=20 and right<=170 and bottom<=158,(d,col,cell.getbbox())
            marks.paste(cell.crop((10,20,170,158)),(160*col,138*d))
    marks.save(out/'king-mark.webp',quality=88,method=5)
    print('Stream origins in atlas cells:',sources,flush=True)
    for k in (() if args.king_mark else ('colonel','king','queen')):
        portrait=render(k,0,True)
        portrait.save(out / f'p_royal_{k}.webp',quality=92,method=5)
        n=53 if k=='colonel' else 45
        # Cover all poses, including the walking cane tip and the queen's primary feathers.
        left,top,right,bottom={'colonel':(4,18,176,166),'king':(10,20,170,158),'queen':(3,29,177,176)}[k]
        width,height=right-left,bottom-top
        columns=21
        rows=(n*8+columns-1)//columns
        sheet=Image.new('RGBA',(width*columns,height*rows))
        compact=Image.new('RGBA',(90*columns,96*rows))
        for d in range(8):
            row=render(k,d)
            for col in range(n):
                frame=row.crop((col*180,0,(col+1)*180,192))
                bounds=frame.getchannel('A').getbbox()
                assert bounds and bounds[0]>left and bounds[1]>top and bounds[2]<right and bounds[3]<bottom,(k,d,col,bounds)
                frame=frame.crop((left,top,right,bottom))
                y,x=divmod(d*n+col,columns)
                sheet.paste(frame,(x*width,y*height))
                compact.paste(frame.resize((90,96),Image.Resampling.LANCZOS),(x*90,y*96))
        for image,prefix in ((compact,'raid_'),(sheet,'')):
            image.save(out / f'{prefix}u_royal_{k}.webp',quality=88,method=4)
        print(k,flush=True)
