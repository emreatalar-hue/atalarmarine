#!/usr/bin/env python3
"""marintek.store'da fiyatın yanında yazan satış birimini ("/ Metre", "/ Kg") çeşit sayfalarından okur → data/marintek-birim.json.

Çeşitli ürünlerin liste sayfasında birim yazmaz, bu yüzden çeşidin kendi sayfası okunur (istekler arası 1,2 sn).
Kullanım: python3 scripts/marintek-birim.py <liste.txt>   (satır: "<ürün adresi> <KOD,KOD,...>")
Yalnız metre ve kg yazılır; "Adet" olan kod dosyada varsa çıkarılır. Okunamayan kodun eski değeri kalır.
"""
import json, re, subprocess, sys, time
DOSYA = 'data/marintek-birim.json'
# Kaynakta "/ Metre" yazsa da metreyle satıldığı kesin olmayan ürünler (tek parça ya da 20 metrelik rulo): birim yazılmaz.
ATLA = {'4592866', '4436564', '4436514', '4466302', '4466304', '4466306'}
BIRIM = {'Metre': '1 metre', 'Kg': '1 kg'}
try:
    d = json.load(open(DOSYA, encoding='utf-8'))
except FileNotFoundError:
    d = {}
for satir in open(sys.argv[1], encoding='utf-8'):
    slug, kodlar = satir.split()
    for kod in kodlar.split(','):
        time.sleep(1.2)
        url = f"https://marintek.store/tr/urun/{slug}/{kod.lower().replace('/', '-')}/"
        h = subprocess.run(['curl', '-sL', '-m', '40', '-A', 'atalarmarine-sync/1.0 (+https://atalarmarine.com)', url], capture_output=True, text=True).stdout
        m = re.search(r'data-birim-ad[^>]*>\s*/\s*([^<]+?)\s*<', h)
        if not m or f'Ürün kodu: {kod}'.lower() not in re.sub(r'<[^>]+>|\s+', ' ', h).replace('  ', ' ').lower():
            print('okunamadı', slug, kod, flush=True)
        if not m:
            continue
        if kod in ATLA:
            d.pop(kod, None)
        elif m[1] in BIRIM:
            d[kod] = BIRIM[m[1]]
        else:
            d.pop(kod, None)
            if m[1] != 'Adet':
                print('diğer birim', slug, kod, m[1], flush=True)
            else:
                print('adet', slug, kod, flush=True)
        json.dump(dict(sorted(d.items())), open(DOSYA, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('BİTTİ', len(d))
