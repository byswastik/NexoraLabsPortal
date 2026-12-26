#!/usr/bin/env python3
"""
Makes the pictures that stand for the site outside it, all in public/assets/logos/:
the app icons (from public/favicon.svg, with clear corners), and og-image.jpg (1200 x 630), which people
see when they share a link: the name, one plain line and a wall of the real game covers.
It also makes public/og/<id>.jpg (1200 x 630), the picture a link to one game shows: its cover and its name.

Usage: python3 scripts/make-brand-images.py    (after scripts/make-covers.py)
Needs Pillow, fonttools with brotli, cairocffi and librsvg.
"""
import importlib.util
import io
import os
import re

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('covers', os.path.join(ROOT, 'scripts', 'make-covers.py'))
covers = importlib.util.module_from_spec(spec)
spec.loader.exec_module(covers)

W, H = 1200, 630
LOGOS = os.path.join(ROOT, 'public', 'assets', 'logos')


def icon(size, full_bleed=False):
    """The logo at one size. Full-bleed icons fill the square, for systems that cut their own shape."""
    with open(os.path.join(ROOT, 'public', 'favicon.svg'), encoding='utf-8') as f:
        art = f.read()
    if full_bleed:
        art = art.replace('rx="24"', 'rx="0"').replace('translate(0, 0) scale(1)', 'translate(11, 11) scale(0.78)')
    return covers.render(art, size, size, 'RGB' if full_bleed else 'RGBA')


def make_icons():
    for name, size, full in (('icon-192', 192, False), ('icon-512', 512, False), ('icon-maskable-192', 192, True),
                             ('icon-maskable-512', 512, True), ('apple-touch-icon', 180, True)):
        icon(size, full).save(os.path.join(LOGOS, f'{name}.png'), optimize=True)
    # The header, footer and menu use the same mark
    icon(128).save(os.path.join(ROOT, 'public', 'assets', 'logo-sm.webp'), quality=92, method=6)
    icon(64).save(os.path.join(ROOT, 'public', 'assets', 'logo.png'), optimize=True)


def font(size, weight):
    woff = TTFont(os.path.join(ROOT, 'public', 'fonts', 'plus-jakarta-sans-latin.woff2'))
    woff.flavor = None
    buf = io.BytesIO()
    woff.save(buf)
    buf.seek(0)
    f = ImageFont.truetype(buf, size)
    f.set_variation_by_axes([weight])
    return f


def tile(game, w=300, h=225, r=26):
    art = Image.open(os.path.join(ROOT, 'public', 'thumbs', f'{game}-lg.webp')).convert('RGB').resize((w, h), Image.LANCZOS)
    mask = Image.new('L', (w * 3, h * 3), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w * 3 - 1, h * 3 - 1), r * 3, fill=255)
    out = art.convert('RGBA')
    out.putalpha(mask.resize((w, h), Image.LANCZOS))
    return out


def titles():
    with open(os.path.join(ROOT, 'portal', 'metadata', 'games-db.js'), encoding='utf-8') as f:
        return dict(re.findall(r'"id": "([a-z0-9-]+)",\s*"title": "([^"]+)"', f.read()))


def link_picture(game, title):
    """One game's link picture: the cover fills the right, the name stands on a dark sweep from the left."""
    art = covers.render(covers.COVERS[game](), 2000, 1500)
    w = 1000
    h = round(w * 0.75)
    page = Image.new('RGB', (W, H), (11, 10, 18))
    # A little to the right, so the subject stands clear of the name
    across = 120 if game == 'word-block' else 60
    page.paste(art.resize((w, h), Image.LANCZOS).crop((0, (h - H) // 2, w, (h - H) // 2 + H)), (W - w + across, 0))
    shade = Image.new('L', (W, 1))
    for x in range(W):
        t = min(1, max(0, 1 - (x - 340) / 420))
        shade.putpixel((x, 0), int(255 * t * t * (3 - 2 * t)))
    page.paste((11, 10, 18), (0, 0), shade.resize((W, H)))
    page = page.convert('RGBA')
    draw = ImageDraw.Draw(page)

    # The name in as many short lines as it has words that do not fit beside each other
    size = 92
    while True:
        name = font(size, 800)
        lines = []
        for word in title.split():
            if lines and draw.textlength(f'{lines[-1]} {word}', font=name) <= 400:
                lines[-1] += f' {word}'
            else:
                lines.append(word)
        if size <= 56 or max(draw.textlength(t, font=name) for t in lines) <= 520:
            break
        size -= 4
    step = round(size * 1.08)
    y = 350 - step * len(lines) // 2
    for line in lines:
        draw.text((66, y), line, font=name, fill='#ffffff')
        y += step
    page.alpha_composite(icon(56), (68, 62))
    brand = font(38, 800)
    draw.text((140, 66), 'Nexora', font=brand, fill='#ffffff')
    draw.text((140 + draw.textlength('Nexora', font=brand), 66), 'Play', font=brand, fill='#9b8dff')
    out = os.path.join(ROOT, 'public', 'og', f'{game}.jpg')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    page.convert('RGB').save(out, 'JPEG', quality=84, optimize=True, progressive=True)
    return os.path.getsize(out)


def main():
    names = titles()
    for game in covers.COVERS:
        print(game, link_picture(game, names[game]))
    make_icons()
    # A tilted wall of covers, then a dark sweep from the left for the words.
    rows = [
        ['neon-knight', 'grid-overload', 'neon-drift-3d', 'word-block'],
        ['synthwave-tennis', 'cyber-rogue', 'glitch-dungeon', 'draw-to-smash'],
        ['quantum-pinball', 'stickman-rope', 'water-sort', 'pixel-gridiron'],
        ['cyber-drifter-2099', 'laser-path', 'retro-blocks', 'neon-chess'],
    ]
    wall = Image.new('RGBA', (1500, 1100), (0, 0, 0, 0))
    for j, row in enumerate(rows):
        for i, game in enumerate(row):
            t = tile(game)
            wall.alpha_composite(t, (60 + i * 322 + (j % 2) * 90, 40 + j * 247))
    wall = wall.rotate(9, resample=Image.BICUBIC, expand=True)
    page = Image.new('RGBA', (W, H), (11, 10, 18, 255))
    page.alpha_composite(wall.crop((190, 250, 190 + 940, 250 + H)), (430, 0))
    shade = Image.new('L', (W, 1))
    for x in range(W):
        shade.putpixel((x, 0), int(255 * min(1, max(0, 1 - (x - 520) / 330))))
    page.paste((11, 10, 18, 255), (0, 0), shade.resize((W, H)))
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((-260, -320, 560, 260), fill=(110, 92, 230, 110))
    page.alpha_composite(glow.filter(ImageFilter.GaussianBlur(110)))

    page.alpha_composite(icon(112), (70, 138))
    draw = ImageDraw.Draw(page)
    name = font(84, 800)
    draw.text((68, 268), 'Nexora', font=name, fill='#ffffff')
    draw.text((68 + draw.textlength('Nexora', font=name), 268), 'Play', font=name, fill='#9b8dff')
    line = font(38, 600)
    draw.text((72, 384), 'Free games, right in', font=line, fill='#e6e2f6')
    draw.text((72, 432), 'your browser', font=line, fill='#e6e2f6')
    out = os.path.join(LOGOS, 'og-image.jpg')
    page.convert('RGB').save(out, 'JPEG', quality=86, subsampling=0, optimize=True, progressive=True)
    print(os.path.getsize(out))


if __name__ == '__main__':
    main()
