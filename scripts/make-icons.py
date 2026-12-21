"""Generate the app icons (the 3x3 grid logo, top-right square in the accent) into public/.
Run: python scripts/make-icons.py"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public')
BG = (10, 10, 11)
CELL = (244, 244, 245)
ACCENT = (123, 140, 255)
# proportions shared with the favicon: 3 cells of 5.6 and 2 gaps of 1.6 in a 32 box
CELL_U, GAP_U, SPAN_U = 5.6, 1.6, 5.6 * 3 + 1.6 * 2

def draw(size, span_frac):
    S = size * 4  # supersample
    img = Image.new('RGB', (S, S), BG)
    d = ImageDraw.Draw(img)
    k = S * span_frac / SPAN_U
    o = (S - SPAN_U * k) / 2
    for r in range(3):
        for c in range(3):
            x, y = o + c * (CELL_U + GAP_U) * k, o + r * (CELL_U + GAP_U) * k
            d.rounded_rectangle([x, y, x + CELL_U * k, y + CELL_U * k], radius=1.4 * k,
                                fill=ACCENT if (r, c) == (0, 2) else CELL)
    return img.resize((size, size), Image.LANCZOS)

def svg():
    """Browser-tab favicon: the same grid on a rounded tile."""
    parts = ['<rect width="32" height="32" rx="7" fill="#0a0a0b"/>']
    o = (32 - SPAN_U) / 2
    for r in range(3):
        for c in range(3):
            fill = '#7b8cff' if (r, c) == (0, 2) else '#f4f4f5'
            parts.append(f'<rect x="{o + c * (CELL_U + GAP_U):.1f}" y="{o + r * (CELL_U + GAP_U):.1f}" width="{CELL_U}" height="{CELL_U}" rx="1.4" fill="{fill}"/>')
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' + ''.join(parts) + '</svg>\n'

if __name__ == '__main__':
    draw(180, 0.58).save(os.path.join(OUT, 'apple-touch-icon.png'))
    draw(192, 0.58).save(os.path.join(OUT, 'icon-192.png'))
    draw(512, 0.58).save(os.path.join(OUT, 'icon-512.png'))
    draw(512, 0.46).save(os.path.join(OUT, 'icon-maskable-512.png'))  # extra padding for Android masks
    open(os.path.join(OUT, 'favicon.svg'), 'w').write(svg())
    print('icons written')
