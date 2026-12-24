# atalarmarine.com — site kuralları (Emre'nin kararları, 2026-12-24)

Türkçe denizcilik mağazası. Next.js 15 (App Router) + PostgreSQL. Altyapı pesinkaca.com'dan alınmış ayrı bir kopyadır; veritabanı, anahtar ve marka ayrıdır.
Site adı **Atalar Marine**. "peşin kaça", "pesinkaca", "Zentra", tarım/bilgisayar/otomotiv sözleri hiçbir yerde görünmez.

## Tasarım
- Ana tasarım **Koy Günlüğü** (`tasarim/koy-gunlugu.html`, ekran görüntüsü alınıp izlenir). Tüm sayfalar bu dilden türer.
- Logo `public/marka/logo.svg` (Righteous yazı tipi; "ATALAR" lacivert #0B2545, "MARINE" turuncu #E07A3F, üç nokta). Tüm site logoya ve yazı karakterine uyumlu olur: başlıklar Righteous, gövde okunaklı bir sans; lacivert + turuncu + açık mavi/beyaz.
- Kategori sayfası yapısı agrieuro.com kategori sayfası gibi, ürün sayfası yapısı agrieuro.com ürün sayfası gibi (düzen örnek alınır; metin, görsel ve marka alınmaz).
- 320–1920 px'te taşma, üst üste binme, okunmayan yazı olmaz. Dokunma hedefi ≥ 44 px, metin kontrastı ≥ 4,5. Gövde ≥ 16 px, yardımcı metin ≥ 14 px.

## Fiyat, stok, kaynak
- Yalnız TL gösterilir, KDV dahil. Marintek: döviz fiyatı × 1,20 × TCMB efektif satış; indirim yok. sualtiscooter.com (Sublue, Suex, Asiwo, ePropulsion, Highfield): TL fiyat yukarı yuvarlanır (≥10.000 → …995, altı → …95).
- Dıştan takma motorlar (Honda, Yamaha, Tohatsu, Parsun, Suzuki) fiyatsızdır: "Fiyat teklifi al" + WhatsApp + telefon.
- Fiyat ve stok her gün 15.30'da (İstanbul) denetlenir.
- Kargo kuralı: birim fiyatı 1.500 TL ve üzeri ürünlerde ücretsiz; altında ürün başına 300 TL (lib/shipping.js; metinde sayılar oradan okunur).

## Ödeme
- Kredi kartı (sanal POS firması seçilebilir; anahtarlar yalnız sunucu ortamında) ve havale / EFT. Kart bilgisi sitemize girilmez, saklanmaz.

## İçerik
- Tüm açıklamalar özgündür; tedarikçi metni kopyalanmaz. Kaynakta olmayan ölçü, güç, sertifika, garanti süresi uydurulmaz. Kategori metinlerinde karşılaştırma öne çıkar.
- Uydurma yorum, puan, satış adedi, geri sayım ya da "son 3 ürün" baskısı yoktur.
- Türkçe yazım: binlik nokta, ondalık virgül, sayı ile birim arasında boşluk. Uzun tire (—) kullanılmaz.

## Çalışma
- Her değişiklik bağımsız kontrol ajanından geçer; yayın yalnız onaydan sonra. Yayın dalı `main`; geliştirme dalı `magaza`.
- Ortam: `. ./.env` (yerel). `npm test`, `npm run build`. Bellek toplamı 1024 MB'yi aşmaz.
