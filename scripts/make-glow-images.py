#!/usr/bin/env python3
"""Make the tiny, already-blurred glow pictures that light the top of the
home page and each game page (public/glow/<id>.webp).

The browser stretches a 96x54 picture over the whole glow, which keeps it
soft without a CSS blur filter, so slow phones and software rendering
don't have to blur a large area every time the page paints.

Run after the card pictures in public/thumbs change:
    python3 scripts/make-glow-images.py
"""
import pathlib
from PIL import Image, ImageFilter, ImageEnhance

ROOT = pathlib.Path(__file__).resolve().parent.parent
THUMBS = ROOT / 'public' / 'thumbs'
OUT = ROOT / 'public' / 'glow'
OUT.mkdir(parents=True, exist_ok=True)

for src in sorted(THUMBS.glob('*.webp')):
    if src.stem.endswith('-lg'):
        continue
    img = Image.open(src).convert('RGB')
    img = ImageEnhance.Color(img).enhance(1.5)
    img = img.resize((96, 54), Image.LANCZOS)
    img = img.filter(ImageFilter.GaussianBlur(5))
    img.save(OUT / f'{src.stem}.webp', 'WEBP', quality=70, method=6)
    print('glow', src.stem)
