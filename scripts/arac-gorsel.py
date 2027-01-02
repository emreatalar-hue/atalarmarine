#!/usr/bin/env python3
"""Hesaplama aracı küçük görseli: beyaz zeminli ürün fotoğrafını kategori seti zeminine (public/ana/set-*) yerleştirir.
Kullanım: arac-gorsel.py <kaynak> <ad> [en uzun kenar, 640 üzerinden]  →  public/ana/arac-<ad>-320.webp"""
import sys
from PIL import Image, ImageChops
src, ad = sys.argv[1:3]
boy = int(sys.argv[3]) if len(sys.argv) > 3 else 420
kay = int(sys.argv[4]) if len(sys.argv) > 4 else 0  # yatay kaydırma
im = Image.open(src).convert('RGBA')
duz = Image.new('RGBA', im.size, 'white'); duz.alpha_composite(im); im = duz.convert('RGB')
im = im.crop(ImageChops.difference(im, Image.new('RGB', im.size, 'white')).point(lambda v: 255 if v > 14 else 0).getbbox())
o = boy / max(im.size); im = im.resize((round(im.width * o), round(im.height * o)), Image.LANCZOS)
zemin = Image.linear_gradient('L').resize((640, 640))
bg = Image.composite(Image.new('RGB', (640, 640), (214, 229, 241)), Image.new('RGB', (640, 640), (230, 240, 248)), zemin)
k = Image.new('RGB', (640, 640), 'white'); k.paste(im, ((640 - im.width) // 2 + kay, (640 - im.height) // 2))
ImageChops.multiply(bg, k).resize((320, 320), Image.LANCZOS).save(f'public/ana/arac-{ad}-320.webp', quality=86)
