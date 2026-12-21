"""Generate the app icons (isometric 3x3 cube) into public/.  Run: python scripts/make-icons.py"""
from PIL import Image, ImageDraw
import math, os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public')
BG = (10, 10, 11)
BODY = (24, 24, 26)
U, F, R = (246, 246, 242), (232, 34, 43), (31, 95, 255)  # white top, red front, blue right
C30 = math.cos(math.radians(30))

def iso(x, y, z):
    return ((x - z) * C30, (x + z) * 0.5 - y)

def faces():
    """Yield (colour, [4 points]) for every visible sticker, cube spans -1.5..1.5."""
    g = 0.44  # sticker half-size (cubie half-size is 0.5)
    for a in range(3):
        for b in range(3):
            ca, cb = a - 1, b - 1
            # U face (y = 1.5): spans x, z
            yield U, [iso(ca + dx * g, 1.5, cb + dz * g) for dx, dz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            # F face (z = 1.5): spans x, y
            yield F, [iso(ca + dx * g, cb + dy * g, 1.5) for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            # R face (x = 1.5): spans z, y
            yield R, [iso(1.5, cb + dy * g, ca + dz * g) for dz, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

def hexagon():
    return [iso(-1.5, 1.5, -1.5), iso(1.5, 1.5, -1.5), iso(1.5, -1.5, -1.5),
            iso(1.5, -1.5, 1.5), iso(-1.5, -1.5, 1.5), iso(-1.5, 1.5, 1.5)]

def draw(size, scale_frac, bg=BG):
    S = size * 4  # supersample
    img = Image.new('RGB', (S, S), bg)
    d = ImageDraw.Draw(img)
    k = S * scale_frac / 6.0           # outline spans 6 units top to bottom
    cx, cy = S / 2, S / 2
    tr = lambda p: (cx + p[0] * k, cy + p[1] * k)
    # body (slightly enlarged hexagon) so stickers sit on dark plastic
    body = [tr((px * 1.03, py * 1.03)) for px, py in hexagon()]
    d.polygon(body, fill=BODY)
    for col, quad in faces():
        d.polygon([tr(p) for p in quad], fill=col)
    return img.resize((size, size), Image.LANCZOS)

def svg():
    """Browser-tab favicon: the 2D 3x3 grid logo from the top bar (top-right square in the accent)."""
    parts = ['<rect width="32" height="32" rx="7" fill="#0a0a0b"/>']
    cell, gap, o = 5.6, 1.6, 6.0
    for r in range(3):
        for c in range(3):
            fill = '#7b8cff' if (r, c) == (0, 2) else '#f4f4f5'
            parts.append(f'<rect x="{o + c * (cell + gap):.1f}" y="{o + r * (cell + gap):.1f}" width="{cell}" height="{cell}" rx="1.4" fill="{fill}"/>')
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' + ''.join(parts) + '</svg>\n'

if __name__ == '__main__':
    draw(180, 0.76).save(os.path.join(OUT, 'apple-touch-icon.png'))
    draw(192, 0.76).save(os.path.join(OUT, 'icon-192.png'))
    draw(512, 0.76).save(os.path.join(OUT, 'icon-512.png'))
    draw(512, 0.6).save(os.path.join(OUT, 'icon-maskable-512.png'))  # extra padding for Android masks
    open(os.path.join(OUT, 'favicon.svg'), 'w').write(svg())
    print('icons written')
