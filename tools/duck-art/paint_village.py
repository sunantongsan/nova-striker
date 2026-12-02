"""Bake village palettes from patch 39 overrides and the matching Android art.

Usage: python paint_village.py PRIOR_OVERRIDE_DIR APK_ASSET_DIR OUTPUT_DIR
Inputs are extracted WebPs. Use a separate output directory to avoid repainting.
"""
import argparse
import colorsys
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageFilter

# Source hue, width of the material range, destination hue (degrees).
# Warm timber and off-white enamel outside these ranges keep their hue.
PALETTES = {
    'hq': [(178, 49, 207), (5, 15, 351)],
    'barracks': [(178, 45, 222), (3, 18, 355)],
    'camp': [(178, 50, 279), (3, 17, 340)],
    'honeypump': [(30, 21, 43), (171, 42, 184)],
    'honeyjar': [(31, 23, 44), (190, 40, 204)],
    'veggieblender': [(99, 46, 114), (13, 15, 19)],
    'veggiejar': [(103, 45, 104), (171, 43, 158)],
    'syrupstove': [(327, 42, 330), (199, 46, 233)],
    'syrupjar': [(311, 48, 326), (273, 24, 259)],
    'lab': [(250, 44, 265), (179, 28, 177)],
    'hero': [(292, 45, 280), (34, 22, 47)],
    'workshop': [(1, 23, 358), (330, 24, 300)],
    'slingshot': [(209, 49, 222), (26, 22, 42)],
    'boxtower': [(302, 56, 324), (179, 43, 181)],
    'watergun': [(183, 43, 198), (30, 19, 42)],
    'chili': [(15, 22, 4), (105, 50, 119)],
    'toaster': [(211, 44, 222), (27, 20, 37)],
    'flameduck': [(179, 46, 178), (7, 19, 355)],
}


def smooth(x):
    t = max(0, min(1, x))
    return t * t * (3 - 2 * t)


@lru_cache(None)
def palette(kind):
    def paint(r, g, b):
        h, s, v = colorsys.rgb_to_hsv(r, g, b)
        hue = h * 360
        shift = strength = 0
        for center, width, target in PALETTES[kind]:
            distance = abs((hue - center + 180) % 360 - 180)
            weight = smooth((width - distance) / (width * .55))
            shift += weight * ((target - center + 180) % 360 - 180)
            strength = max(strength, weight)
        pigment = smooth((s - .04) / .25)
        hue += shift * pigment
        # Raise midtone chroma. Keep white reflections, contact shadows and
        # dark silhouettes so painted surfaces still read as separate planes.
        s += (1 - s) * pigment * (.27 + .41 * strength) * smooth(v / .4)
        v += (1 - v) * (.20 + .22 * strength) * pigment * smooth(v / .55)
        return colorsys.hsv_to_rgb((hue % 360) / 360, s, v)
    return ImageFilter.Color3DLUT.generate(33, paint)


def bake(overrides, bundled, output):
    if output.resolve() in (overrides.resolve(), bundled.resolve()):
        raise ValueError('Output must be separate from the source images')
    output.mkdir(parents=True, exist_ok=True)
    for kind in PALETTES:
        if kind in ('watergun', 'chili'):
            prefix = kind + '_crew'
        elif kind in ('slingshot', 'boxtower'):
            prefix = 't_' + kind
        elif kind in ('toaster', 'flameduck'):
            prefix = kind
        else:
            prefix = 'b_' + kind
        pattern = prefix + '_[0-9]*.webp'
        sources = {p.name: p for root in (bundled, overrides) for p in root.glob(pattern)}
        if not sources:
            raise FileNotFoundError(pattern)
        for name, source in sorted(sources.items()):
            with Image.open(source) as original:
                rgba = original.convert('RGBA')
            color = rgba.convert('RGB').filter(palette(kind))
            color.putalpha(rgba.getchannel('A'))
            color.save(output / name, quality=88, method=4, alpha_quality=100)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for directory in ('overrides', 'bundled', 'output'):
        parser.add_argument(directory, type=Path)
    args = parser.parse_args()
    bake(args.overrides, args.bundled, args.output)
