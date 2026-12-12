"""Pack render_village.py --assembly passes in contact order using the in-game HQ palette."""
import sys
from pathlib import Path
from PIL import Image
from paint_village import palette


def pack(source, destination):
    destination.mkdir(parents=True, exist_ok=True)
    for level in range(1, 16):
        sheet = Image.new('RGBA', (1200, 400))
        for i, group in enumerate(('base', 'body', 'roof')):
            with Image.open(source / f'hq_{level}_{group}.png') as image:
                rgba = image.convert('RGBA')
                color = rgba.convert('RGB').filter(palette('hq'))
                color.putalpha(rgba.getchannel('A'))
                sheet.paste(color, (400*i, 0))
        sheet.save(destination / f'assembly_hq_{level}.webp', quality=88, method=4)


if __name__ == '__main__':
    pack(Path(sys.argv[1]), Path(sys.argv[2]))
