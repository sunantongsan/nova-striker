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
args = parser.parse_args()
entry = """<canvas id="studio"></canvas><script type="module">
import {makeStudio} from '/tools/duck-art/royal-heroes.mjs';
const render = makeStudio(studio);
window.row = (kind,dir,portrait) => {
 const n=portrait?1:kind==='colonel'?29:25;
 const w=portrait?320:180, h=portrait?320:192;
 const dst=document.createElement('canvas');dst.width=n*w;dst.height=h;
 const ctx=dst.getContext('2d');ctx.imageSmoothingQuality='high';
 for(let col=0;col<n;col++){render(kind,dir,col,portrait);ctx.drawImage(studio,col*w,0,w,h);}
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
    def render(k,d,portrait=False):
        data = page.evaluate('a=>row(...a)',[k,d,portrait])
        return Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGBA')
    for k in ('colonel','king','queen'):
        portrait=render(k,0,True)
        portrait.save(out / f'p_royal_{k}.webp',quality=92,method=5)
        n=29 if k=='colonel' else 25
        sheet=Image.new('RGBA',(180*16,192*16))
        compact=Image.new('RGBA',(90*16,96*16))
        for d in range(8):
            row=render(k,d)
            for col in range(n):
                frame=row.crop((col*180,0,(col+1)*180,192))
                bounds=frame.getchannel('A').getbbox()
                assert bounds and bounds[0]>0 and bounds[1]>0 and bounds[2]<180 and bounds[3]<192,(k,d,col,bounds)
                x,y=col%16,2*d+col//16
                sheet.paste(frame,(x*180,y*192))
                if col<25:
                    compact.paste(frame.resize((90,96),Image.Resampling.LANCZOS),(x*90,y*96))
        for image,prefix in ((compact,'raid_'),(sheet,'')):
            image.save(out / f'{prefix}u_royal_{k}.webp',quality=88,method=4)
        print(k,flush=True)
