# atalarmarine.com

Türkçe denizcilik mağazası: Next.js 15, PostgreSQL, tek kapsayıcı (site + eşitleme işçisi). Kurallar `CLAUDE.md`'de.

## Easypanel kurulumu
1. **PostgreSQL servisi**: `atalarmarine-db` (veritabanı ve kullanıcı `atalarmarine`). Parolayı panel üretir.
2. **App servisi** `atalarmarine`: kaynak GitHub `emreatalar-hue/atalarmarine`, dal `main`, derleme Dockerfile, bağlantı noktası 3000.
3. **Mount**: Volume `foto` → `/app/storage` (ürün fotoğrafları).
4. **Environment** (`.env.example` açıklamalıdır): `APP_URL`, `DATABASE_URL` zorunlu; `IMAGE_DIR=/app/storage/img`. Şifreleme anahtarları ilk açılışta üretilip kalıcı birime (`/app/storage/anahtar.json`) yazılır; bu dosyayı ayrı bir yerde yedekleyin, kaybolursa müşteri verisi açılamaz. İsterseniz `DATA_KEYS` ve `INDEX_KEY` ortamda da verilebilir (`npm run gen-keys`).
5. **Domains**: `atalarmarine.com` ve `www.atalarmarine.com` → 3000, HTTPS açık.
6. İlk açılışta şema kurulur, hazır başlangıç kataloğu yüklenir (1–2 dakika) ve ürünler görünür; fotoğraflar arka planda iner. Sonraki tam tarama 15.30'dadır (75–120 dakika). Yönetici: `node scripts/create-admin.mjs`.
7. Kartla ödeme: `ODEME_SAGLAYICI` ve firmanın anahtarları yazılıp yeniden dağıtılır. Anahtar yokken yalnız havale / EFT görünür.

## Günlük akış
Her gün 15.30'da Marintek kataloğu (fiyat, stok, yeni ürün) ve sualtiscooter.com listesi okunur; sonuç taramanın sonunda ürünlere yazılır. Yarıda kalan tarama kaldığı yerden sürer. Kayıtlar: Yönetim > Eşitleme.

## Yerel
`npm ci`, `.env`, `npm run migrate`, `npm run dev`; `npm test`; `npm run build`.
