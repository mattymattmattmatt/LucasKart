"""Puts Bessica's own number on her Lions jumper.

    python3 tools/art/jumper.py growth.webp out.webp

The sheet was painted with the top of a 12 showing on her last portraits. She
wears 5. The old digits are filled with the cloth around them, then a 5 is
drawn below the collar in the same block lettering.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OLD = [
    [(165, 1206), (254, 1206), (254, 1246), (165, 1246)],                                # the 1 and 2 from the front
    [(543, 1197), (553.6, 1197), (557.6, 1212), (559.4, 1224), (559.6, 1228), (543, 1228)],   # the 1, seen edge on
]
CLOTH = (170, 1190, 200, 1204)      # clean red, for its grain


def fill(px, shape):
    """Smooth colour carried in from the cloth around the shape, plus the cloth's own grain."""
    x0, y0 = (int(min(v)) for v in zip(*shape))
    x1, y1 = (int(max(v)) + 1 for v in zip(*shape))
    pad = 3
    a = px[y0 - pad:y1 + pad, x0 - pad:x1 + pad].astype(float)
    solid = a[..., 3] > 250
    mask = Image.new('1', solid.shape[::-1])
    ImageDraw.Draw(mask).polygon([(x - x0 + pad, y - y0 + pad) for x, y in shape], fill=1)
    hole = np.asarray(mask).copy()
    known = solid & ~hole & (a[..., 0] > 95) & (a[..., 1] < 75)      # red cloth only
    c = np.where(known[..., None], a[..., :3], a[..., :3][known].mean(0))
    free = ~known
    for _ in range(3000):
        p = np.pad(c, ((1, 1), (1, 1), (0, 0)), 'edge')
        c[free] = ((p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4)[free]
    q = px[CLOTH[1]:CLOTH[3], CLOTH[0]:CLOTH[2], :3].astype(float)
    q = q - np.asarray(Image.fromarray(q.astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))).astype(float)
    q = np.block([[[q], [q[:, ::-1]]], [[q[::-1]], [q[::-1, ::-1]]]])
    h, w = c.shape[:2]
    c += np.tile(q, (h // q.shape[0] + 1, w // q.shape[1] + 1, 1))[:h, :w]
    hole &= a[..., 3] > 0
    a[..., :3][hole] = np.clip(c, 0, 255)[hole]
    px[y0 - pad:y1 + pad, x0 - pad:x1 + pad] = a.round().astype(np.uint8)


def five(im, cx, top, w=29, h=37):
    k = 12
    pts = [(0, 0), (27, 0), (27, 10), (10.5, 10), (10.5, 13.5), (23, 13.5), (29, 19), (29, 31), (23, 37), (5.5, 37),
           (0, 31.5), (0, 27), (18.5, 27), (18.5, 23), (0, 23)]
    size = ((w + 12) * k, (h + 12) * k)
    base = Image.new('L', size, 0)
    ImageDraw.Draw(base).polygon([((x + 6) * k, (y + 6) * k) for x, y in pts], fill=255)

    def grow(m, px):
        for _ in range(abs(px) // 4):
            m = m.filter(ImageFilter.MaxFilter(9) if px > 0 else ImageFilter.MinFilter(9))
        return m
    layer = Image.new('RGBA', size, (0, 0, 0, 0))
    for mask, col in ((grow(base, 9), (72, 26, 32)), (base, (207, 128, 48)), (grow(base, -26), (244, 221, 186))):
        layer.paste(Image.new('RGBA', size, col + (255,)), (0, 0), mask)
    layer = layer.resize((w + 12, h + 12), Image.LANCZOS)
    rng = np.random.default_rng(5)
    a = np.asarray(layer).astype(float)
    grain = np.asarray(Image.fromarray((rng.random(a.shape[:2]) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8))).astype(float)
    a[..., :3] += ((grain - grain.mean()) * .13)[..., None]
    a[..., :3] *= np.linspace(1.01, .95, a.shape[0])[:, None, None]
    layer = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    at = (round(cx - w / 2 - 6), round(top - 6))
    whole = Image.new('RGBA', im.size, (0, 0, 0, 0))
    whole.paste(layer, at)
    keep = im.getchannel('A')
    im.alpha_composite(whole)
    im.putalpha(keep)


def main(src, dst):
    im = Image.open(src).convert('RGBA')
    px = np.array(im)
    for shape in OLD:
        fill(px, shape)
    im = Image.fromarray(px, 'RGBA')
    five(im, 209, 1193.5)
    if dst.endswith('.png'):
        im.save(dst)
    else:
        im.save(dst, quality=95, method=6, alpha_quality=100)


if __name__ == '__main__':
    main(*sys.argv[1:3])
