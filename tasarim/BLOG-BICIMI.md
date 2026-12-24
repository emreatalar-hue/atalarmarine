# Blog yazısı biçimi
Dosya: `data/blog/<slug>.json`. Site, `tarih` geldiğinde yazıyı kendiliğinden yayına alır. Her gün 3 yazı (09:00, 13:00, 17:00 +03:00), üçü farklı kategoriden; aynı kategori art arda iki gün kullanılmaz.
Alanlar: `slug` (dosya adıyla aynı), `baslik` (≤ 65 karakter), `aciklama` (120–155), `tarih` (ISO, +03:00), `kategori` (kategori slug'ı), `ozet`, `gorsel` ({tip:"urun",sku} ya da {tip:"kategori",slug}), `govde`, `sss` ([{s,c}] 2–4), isteğe bağlı `kaynaklar` ([{ad,url}]), `guncelleme`.
`govde` blokları: p, h2, h3 ({t,x}); ul, ol ({t,x:[...]}); tablo ({t,baslik,sutunlar,satirlar}); urunler ({t,sku:[...]}).
Bağlantı: `[metin](/kategori/…)`, `[metin](/urun/…)`. Ürün ya da kategori adı geçince bağlantı verilir (yazı başına 4–10 iç bağlantı, aynı hedefe en çok iki kez). Dış bağlantı https.
Kurallar: 700–1.100 sözcük, tamamen özgün, somut; fiyat ve stok adedi yazılmaz; doğrulanmayan teknik / yasal bilgi yazılmaz; uzun tire yok; `npm test` (test/blog.test.mjs) geçer. Önce var olan başlıklar okunur, konu tekrarlanmaz.
