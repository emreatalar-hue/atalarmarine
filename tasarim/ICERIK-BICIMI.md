# İçerik dosyaları

## data/kategori/<grup-slug>.json
```json
{
 "h1": "…",
 "title": "≤ 60 karakter, site adı yok",
 "description": "≤ 155 karakter",
 "giris": ["paragraf", "paragraf"],
 "karsilastirma": [{"baslik": "…", "aciklama": "1-2 cümle", "sutunlar": ["Tür", "…"], "satirlar": [["…", "…"]], "not": "isteğe bağlı"}],
 "bloklar": [{"baslik": "…", "paragraflar": ["…"], "liste": ["…"]}],
 "sss": [{"s": "Soru?", "c": "Yanıt."}],
 "altlar": {"<alt-slug>": {"kisa": "1-2 cümle: ne işe yarar, kime uygun", "giris": "1 paragraf (60-110 sözcük): seçim ölçütü ve karşılaştırma"}}
}
```
Metinler düz yazıdır (HTML yok). Tabloda 3-5 sütun, 3-7 satır.

## data/urun-metin/<dosya>.json
```json
{ "<SKU>": {"short": "1-2 cümle, ≤ 300 karakter", "html": "<p>…</p><h2>…</h2><p>…</p><ul><li>…</li></ul>"} }
```
İzinli etiketler: p, h2, h3, ul, li, strong. İlk paragraf giriş, ardından 2-4 adet <h2> bölümü. Ürün sayfası her <h2> bölümünü ayrı blok olarak yanında ürün fotoğrafıyla gösterir.
